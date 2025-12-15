<!-- Copilot instructions: concise actionable guidance for AI coding agents -->
# Copilot instructions — quick start

Purpose: give AI coding agents the minimal, repo-specific context and steps to become productive quickly.

Key facts discovered in this workspace
- No project files (README, package.json, pyproject.toml, go.mod, Cargo.toml, Dockerfile, or solution files) were found at the workspace root when this file was generated. If this is incorrect, update the workspace or re-run repository scan.

Immediate agent checklist
1. Inventory repo files to detect language & framework. Run these commands and report results.

```bash
git rev-parse --show-toplevel || true
dir /B /A:-D /S  # Windows; or `ls -la` on *nix
```

2. Look for these files (in order) to determine build/test commands and entrypoints: `package.json`, `pyproject.toml`, `requirements.txt`, `setup.py`, `go.mod`, `Cargo.toml`, `pom.xml`, `*.sln`, `Dockerfile`, `docker-compose.yml`, `README.md`.

How to act when you find a file type (examples)
- Node.js (`package.json`): prefer `npm ci` (or `pnpm/ yarn install` if lockfile indicates). Inspect `scripts.start`, `scripts.build`, `scripts.test` for commands to run. Example: run `npm run test --silent` to execute tests.
- Python (`pyproject.toml` / `requirements.txt`): create/activate venv, install with `pip install -r requirements.txt` or `pip install .` when `pyproject.toml` exists. Run tests via `pytest` if `tests/` exists.
- Go (`go.mod`): use `go build ./...` and `go test ./...`.
- Rust (`Cargo.toml`): use `cargo build` and `cargo test`.
- .NET (`*.sln`): use `dotnet restore` and `dotnet test`.

Architecture & code-reading priorities
- Find the runtime entrypoint(s): files referenced by `package.json -> main` or top-level `src/`, `cmd/`, `app/`, or `server/` folders.
- Find configuration sources: `.env`, `config/*.json`, `config/*.yaml`, `docker-compose.yml`. These explain integration points (databases, queues, external APIs).
- Identify service boundaries: separate folders (e.g., `api/`, `worker/`, `web/`) usually denote independent deployable components.

Patterns and conventions to look for in this repo
- Logging and errors: search for centralized logger initialisation (e.g., `logger.*`, `winston`, `logging.getLogger`) to preserve context in suggested edits.
- Secrets and credentials: prefer reading from environment variables (check `.env.example` or `config/`). Never add secrets to commits.
- Tests: if `tests/` or `__tests__` exist, mimic their fixture patterns and test helpers.

Integration points & external dependencies
- Prioritize `docker-compose.yml`, `Dockerfile`, and cloud provider config (Azure, AWS, GCP) for reproducing local environment.
- If `package.json` lists packages like `discord.js`, `tmi.js`, or `twitch` (common for Twitch bots), treat them as third-party runtime deps and preserve their usage patterns.

If nothing is found
- Prompt the user for the repository root path or grant access to the full project. Suggest they add a short `README.md` with build/test commands.

When making changes
- Edit the smallest files necessary and run local tests. Create a single PR per feature/fix with a clear description and reproduce steps in the PR body.

Questions for the repo owner
- Provide the primary language and the commands you use to build, test, and run locally.
- Point to the main configuration file(s) and any infra (docker, compose, cloud) we should know about.

— End of instructions. Update this file once the repository contains detectable project files so the examples can be concretized.
