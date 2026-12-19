import { AuthOrchestrationReadScope, AuthSettingsWriteScope } from "@t3tools/contracts";
import {
  CORA_SKILLS_REPO_URL_ENV,
  discoverCoraMcpPresetsSync,
  discoverCoraSkillsFromRootsSync,
  resolveCoraSkillRootsSync,
  resolveCoraSyncedRepoDir,
  type CoraCatalogResponse,
  type CoraMcpPreset,
  type CoraSkillEntry,
} from "@t3tools/shared/coraSkills";
import * as HostProcess from "@t3tools/shared/HostProcess";
import * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Ref from "effect/Ref";
import * as Result from "effect/Result";
import * as Semaphore from "effect/Semaphore";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";

import * as EnvironmentAuth from "../auth/EnvironmentAuth.ts";
import * as ServerConfig from "../config.ts";
import * as ProcessRunner from "../processRunner.ts";

export const CORA_CATALOG_ROUTE = "/api/cora/catalog";
export const CORA_SKILLS_SYNC_ROUTE = "/api/cora/skills/sync";

interface SyncStatus {
  readonly lastSyncedAt: string | null;
  readonly lastSyncError: string | null;
}

export class CoraSkillsService extends Context.Service<
  CoraSkillsService,
  {
    readonly listSkills: Effect.Effect<ReadonlyArray<CoraSkillEntry>>;
    readonly listMcpPresets: Effect.Effect<ReadonlyArray<CoraMcpPreset>>;
    readonly getCatalog: Effect.Effect<CoraCatalogResponse>;
    readonly syncRemoteRepo: Effect.Effect<CoraCatalogResponse>;
  }
>()("t3/cora/CoraSkillsService") {}

const make = Effect.fn("CoraSkillsService.make")(function* () {
  const serverConfig = yield* ServerConfig.ServerConfig;
  const environment = yield* HostProcess.Environment;
  const homeDirectory = yield* HostProcess.HomeDirectory;
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const runner = yield* ProcessRunner.ProcessRunner;

  const repoUrl = environment[CORA_SKILLS_REPO_URL_ENV]?.trim() || undefined;
  const syncedRepoDir = resolveCoraSyncedRepoDir(serverConfig.baseDir);
  const syncStatusRef = yield* Ref.make<SyncStatus>({
    lastSyncedAt: null,
    lastSyncError: null,
  });
  const syncLock = yield* Semaphore.make(1);

  const listSkills = Effect.sync(() => {
    const roots = resolveCoraSkillRootsSync(environment, {
      baseDir: serverConfig.baseDir,
      homeDirectory,
    });
    return discoverCoraSkillsFromRootsSync(roots);
  });

  const listMcpPresets = Effect.sync(() =>
    discoverCoraMcpPresetsSync({
      baseDir: serverConfig.baseDir,
      env: environment,
    }),
  );

  const getCatalog = Effect.fn("CoraSkillsService.getCatalog")(function* () {
    const [skills, mcpPresets, syncStatus] = yield* Effect.all([
      listSkills,
      listMcpPresets,
      Ref.get(syncStatusRef),
    ]);
    return {
      skills,
      mcpPresets,
      syncConfigured: repoUrl !== undefined,
      lastSyncedAt: syncStatus.lastSyncedAt,
      lastSyncError: syncStatus.lastSyncError,
    } satisfies CoraCatalogResponse;
  });

  const syncRemoteRepo = Effect.fn("CoraSkillsService.syncRemoteRepo")(function* () {
    if (!repoUrl) {
      return yield* getCatalog();
    }

    yield* syncLock.withPermits(1)(
      Effect.gen(function* () {
        const gitDirExists = yield* fs
          .exists(path.join(syncedRepoDir, ".git"))
          .pipe(Effect.orElseSucceed(() => false));
        yield* fs
          .makeDirectory(path.dirname(syncedRepoDir), { recursive: true })
          .pipe(Effect.ignore);

        const command = gitDirExists
          ? {
              command: "git",
              args: ["-C", syncedRepoDir, "pull", "--ff-only"],
            }
          : {
              command: "git",
              args: ["clone", "--depth=1", repoUrl, syncedRepoDir],
            };

        const result = yield* runner
          .run({
            ...command,
            timeout: Duration.seconds(30),
            maxOutputBytes: 64 * 1024,
          })
          .pipe(Effect.result);

        if (Result.isFailure(result)) {
          yield* Ref.set(syncStatusRef, {
            lastSyncedAt: (yield* Ref.get(syncStatusRef)).lastSyncedAt,
            lastSyncError: "Could not execute git to sync company skills.",
          });
          return;
        }

        if (result.success.code !== 0 || result.success.timedOut) {
          const detail = result.success.stderr.trim() || result.success.stdout.trim();
          yield* Ref.set(syncStatusRef, {
            lastSyncedAt: (yield* Ref.get(syncStatusRef)).lastSyncedAt,
            lastSyncError:
              detail.slice(0, 240) || `git exited with code ${String(result.success.code)}.`,
          });
          return;
        }

        const now = yield* DateTime.now;
        yield* Ref.set(syncStatusRef, {
          lastSyncedAt: DateTime.formatIso(now),
          lastSyncError: null,
        });
      }),
    );

    return yield* getCatalog();
  });

  if (repoUrl) {
    yield* Effect.forkScoped(syncRemoteRepo());
  }

  return CoraSkillsService.of({
    listSkills,
    listMcpPresets,
    getCatalog: getCatalog(),
    syncRemoteRepo: syncRemoteRepo(),
  });
});

export const layer = Layer.effect(CoraSkillsService, make()).pipe(
  Layer.provide(ProcessRunner.layer),
);

const authenticateCoraRoute = Effect.fnUntraced(function* (
  scope: typeof AuthOrchestrationReadScope | typeof AuthSettingsWriteScope,
) {
  const request = yield* HttpServerRequest.HttpServerRequest;
  const serverAuth = yield* EnvironmentAuth.EnvironmentAuth;
  const session = yield* serverAuth
    .authenticateHttpRequest(request)
    .pipe(Effect.mapError(() => HttpServerResponse.text("Unauthorized", { status: 401 })));
  if (!session.scopes.includes(scope)) {
    return yield* Effect.fail(HttpServerResponse.text("Forbidden", { status: 403 }));
  }
});

export const routeLayer = Layer.unwrap(
  Effect.gen(function* () {
    const service = yield* CoraSkillsService;
    return Layer.mergeAll(
      HttpRouter.add(
        "GET",
        CORA_CATALOG_ROUTE,
        Effect.gen(function* () {
          yield* authenticateCoraRoute(AuthOrchestrationReadScope);
          const catalog = yield* service.getCatalog;
          return yield* HttpServerResponse.json(catalog, {
            headers: { "Cache-Control": "no-store" },
          });
        }).pipe(
          Effect.catch((responseOrError) =>
            HttpServerResponse.isHttpServerResponse(responseOrError)
              ? Effect.succeed(responseOrError)
              : Effect.succeed(HttpServerResponse.text("Internal Server Error", { status: 500 })),
          ),
        ),
      ),
      HttpRouter.add(
        "POST",
        CORA_SKILLS_SYNC_ROUTE,
        Effect.gen(function* () {
          yield* authenticateCoraRoute(AuthSettingsWriteScope);
          const catalog = yield* service.syncRemoteRepo;
          return yield* HttpServerResponse.json(catalog, {
            headers: { "Cache-Control": "no-store" },
          });
        }).pipe(
          Effect.catch((responseOrError) =>
            HttpServerResponse.isHttpServerResponse(responseOrError)
              ? Effect.succeed(responseOrError)
              : Effect.succeed(HttpServerResponse.text("Internal Server Error", { status: 500 })),
          ),
        ),
      ),
    );
  }),
).pipe(Layer.provide(layer));
