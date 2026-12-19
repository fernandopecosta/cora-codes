<p align="center">
  <a href="https://github.com/fernandopecosta/cora-codes">
    <img src="./assets/prod/t3-black-web-icon-192x192.png" width="80" height="80" alt="Cora Codes logo" />
  </a>
</p>

<h1 align="center">Cora Codes</h1>

<p align="center">The control plane for coding agents.</p>

<p align="center">
  <a href="https://github.com/fernandopecosta/cora-codes/releases"><strong>Releases</strong></a> ·
  <a href="./docs/README.md">Docs</a> ·
  <a href="https://github.com/fernandopecosta/cora-codes/issues">Issues</a>
</p>

> **Fork notice:** Cora Codes is an independent, unofficial fork built on the MIT-licensed source code of [T3 Code](https://github.com/pingdotgg/t3code). Cora Codes is not affiliated with, endorsed by, or sponsored by T3 Tools, Inc.

Cora Codes runs the coding agents on your machine and gives them one fast interface. Start a thread at your desk, then approve the next step from your phone.

It works with Claude Code, Codex, OpenCode, Grok Build, Antigravity, Kiro, Pi, Muse Code, fx, and any [ACP](./docs/user/providers-acp.md) agent. If an agent is set up on your computer, Cora Codes can control it.

## What you get

- **Your subscriptions.** Cora Codes does not resell tokens. It drives the agents you are already signed in to.
- **Every agent in one place.** Change models in the middle of a thread. Let Claude hand a task to Codex.
- **Desktop, web, and phone.** One server, and every client shows the same threads.
- **Remote ready.** Run agents on any machine. Connect over your local network, Tailscale, or [T3 Connect](./docs/user/remote-access.md).
- **Git built in.** Each thread can work in its own worktree. Review the diff, then commit, push, and open a pull request with one button.
- **Canvas & UX modes.** Visual workspace canvas and starter recipes built directly into the Cora Codes experience.
- **Fast.** Performance is a core priority across desktop, web, and mobile.

## Install

### Desktop app

Download builds from [GitHub Releases](https://github.com/fernandopecosta/cora-codes/releases) or build from source using the [development runbook](./docs/operations/00_development.md#first-checkout).

### Sign in to an agent

Cora Codes needs one agent that is installed and signed in. For example, install [Claude Code](https://claude.com/product/claude-code) and run `claude auth login`, or install [Codex CLI](https://developers.openai.com/codex/cli) and run `codex login`.

[Provider setup](./docs/user/install.md#providers) has the steps for each agent.

## Documentation

- [Install and first run](./docs/user/install.md)
- [Remote access from a phone or another machine](./docs/user/remote-access.md)
- [Permission modes](./docs/user/permission-modes.md)
- [Source control](./docs/user/source-control.md)
- [Connect outside agents over MCP](./docs/user/outside-agents.md)
- [FAQ](./docs/user/faq.md)

[All docs](./docs/README.md) has the full list.

## Development

Build and run from source with the [development runbook](./docs/operations/00_development.md#first-checkout). The [architecture overview](./docs/internals/01_architecture.md) explains how the server, desktop, web, and mobile clients work.

## License

The source code in this repository is licensed under the [MIT License](./LICENSE).

Original upstream project copyright and trademark notices are preserved in [LICENSE](./LICENSE) and [TRADEMARK.md](./TRADEMARK.md).
