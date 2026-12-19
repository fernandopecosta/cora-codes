# Cora Codes — Guia Operacional do Fork Corporativo

Este runbook documenta as regras de isolamento, atualizações internas, skills da empresa e sincronização seletiva com o upstream (`pingdotgg/t3code`).

## 1. Isolamento Local

- **Diretório padrão de estado:** `~/.cora-codes` (em vez de `~/.t3`), podendo ser sobrescrito com `T3CODE_HOME`.
- **Bundle / App ID Desktop:** `com.coracodes.desktop` (`com.coracodes.desktop.dev` em dev).
- **Serviço de background (macOS launchd):** `com.coracodes.desktop.service`.

Isso garante que o Cora Codes pode conviver na mesma máquina com uma instalação oficial do T3 Code sem colisão de banco SQLite, locks ou registro de SO.

## 2. Política de Atualizações e Privacidade

- **Auto-updates desligados por padrão:** nenhuma instalação consulta `pingdotgg/t3code`, `t3.codes` ou o pacote público `t3` no `registry.npmjs.org` (validado em `packages/shared/src/forkUpdateGuard.ts`).
- **Feed interno opcional:** para habilitar atualizações automáticas internas no futuro, configure `CORA_UPDATE_FEED_URL=https://seu-feed-interno/...` (servidor HTTPS estático / S3 / R2 com os manifestos gerados pelo `scripts/build-desktop-artifact.ts`).
- **Telemetria desligada por padrão:** a chave PostHog da T3 e `ingest.t3.codes` foram removidos de `AnalyticsService.ts`. Eventos só são enviados se a empresa definir explicitamente `T3CODE_TELEMETRY_HOST` e `T3CODE_TELEMETRY_KEY` próprios.
- **Agent Feedback:** desabilitado em `ServerEnvironment.ts` (`agentFeedback: false`).

## 3. Skills e Ferramentas da Empresa (Modelo Híbrido)

1. **Skills embutidas:** adicione subpastas com `SKILL.md` em `cora/skills/` (empacotadas automaticamente no app desktop via `extraResources`).
2. **Repositório sincronizado sem rebuild:** defina `CORA_SKILLS_REPO_URL=https://github.com/<org>/<repo-skills>.git` para o servidor sincronizar skills da empresa automaticamente em `<home>/cora-skills/` (e atualizar sob demanda pelo botão **Sync** na aba **Company Skills**).
3. **Override local de desenvolvimento:** defina `CORA_SKILLS_DIR=/caminho/local` para testar novas skills localmente.
4. **MCP Presets:** adicione servidores MCP internos em `cora/mcp-presets.json` (ou `mcp-presets.json` na raiz do repositório sincronizado de skills). Eles aparecem em **Settings → Tools → Company tool presets** com adição em 1 clique.

## 4. Trazendo Correções do Upstream com Segurança

Mantenha toda customização nova isolada em `cora/`, `apps/server/src/cora/` e `apps/web/src/components/cora/`.

Para trazer correções pontuais do upstream:

```bash
git fetch upstream main
git cherry-pick <commit-sha>
vp test run packages/shared/src/forkUpdateGuard.test.ts \
  packages/shared/src/coraSkills.test.ts \
  apps/server/src/telemetry/AnalyticsService.test.ts \
  apps/desktop/src/updates/DesktopUpdates.test.ts
vp run i18n:check
vp run check:changed
```
