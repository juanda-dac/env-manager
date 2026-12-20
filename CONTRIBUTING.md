# Contributing guide

Thank you for your interest in improving Env Manager. This guide explains how to report problems, propose changes and prepare a pull request.

## Before you start

- Check the [open issues](https://github.com/juanda-dac/env-manager/issues) to avoid duplicating work.
- For large changes (new features, architecture or interface changes), open an issue first and discuss the proposal before writing code.
- By contributing, you agree that your contribution will be distributed under the project's license, the [GPL-3.0-or-later](LICENSE).

## Reporting a bug

Open an issue that includes:

- Env Manager version and operating system.
- Steps to reproduce the problem.
- What you expected to happen and what actually happened.
- If applicable, a **minimal** example of the `.env` file that triggers the bug.

> **Do not share real secrets.** Replace passwords, tokens and API keys with placeholder values before pasting the contents of a `.env` file into an issue.

## Proposing an improvement

Open an issue that describes the problem the improvement solves, not just the solution. This makes it easier to weigh alternatives.

## Development environment

Requirements: Node.js 22 or later and npm.

```bash
git clone https://github.com/<your-username>/env-manager.git
cd env-manager
npm install
npm run dev
```

`npm run dev` builds in watch mode and restarts the app when changes are detected.

## Target branch

All pull requests **must target the `development` branch**. Pull requests opened against `main` will not be merged; `main` only receives changes from `development` when a release is prepared.

## Workflow

1. Fork the repository.
2. Create a branch from `development` with a descriptive name:
   - `feat/<description>` for new features.
   - `fix/<description>` for bug fixes.
   - `docs/<description>` for documentation.
3. Make your changes in small, focused commits.
4. Make sure everything compiles:
   ```bash
   npm run typecheck
   npm run build
   ```
5. Test the change manually with `npm start`, especially if it affects reading or writing `.env` files.
6. Open a pull request against `development`.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: allow renaming projects
fix: preserve single quotes when editing a value
docs: document Linux installation
```

Common types: `feat`, `fix`, `docs`, `refactor`, `style`, `chore`.

## Tests

For now, the repository **does not include tests**. Testing is done internally before each release.

- Do not add test files, testing frameworks or related dependencies in your pull requests.
- Verify your changes manually with `npm start` and make sure `npm run typecheck` and `npm run build` pass.

## Code guidelines

- **Strict TypeScript.** Avoid `any`; types shared between processes go in `src/shared/types.d.ts`.
- **Respect process separation:**
  - `src/main/` is the only place with access to the file system and the database.
  - `src/renderer/` does not access Node directly; it uses the API exposed in `src/preload/`.
  - Every new IPC channel must validate its inputs in the main process.
- **Do not break user files.** Any change to the `.env` parser or editor must preserve comments, blank lines, quotes, line endings and variable order.
- **Security.** Do not disable `contextIsolation` or `sandbox`, do not enable `nodeIntegration`, and do not loosen the Content Security Policy.
- **No unnecessary dependencies.** Justify any new dependency in the pull request.
- **No duplicated functionality.** Before writing a function, check whether something equivalent already exists. If two parts of the code do the same thing, extract a shared abstraction (function, module, type or component) instead of copying and adapting the logic.

## Comments

- **Long AI-generated comments are not allowed.** Pull requests with lengthy, redundant comments, or comments that narrate what the code already says, will be rejected or asked to trim them.
- **Inline comments: short.** To explain a block of code, use a single brief line that explains the *why*, not the *what*.
  ```ts
  // `.env` first, the rest alphabetically.
  ```
- **Long comments: JSDoc only.** They are allowed only to document features, functions, classes or interfaces, using the `/** ... */` format.
  ```ts
  /**
   * Changes the value of an existing variable.
   * If the value on disk no longer matches `expectedValue`, the operation is rejected.
   */
  ```
- Do not leave commented-out code or outdated comments.

## Interface guidelines

The entire interface must follow [DESIGN.md](DESIGN.md): use the centralized design tokens and do not introduce colors, sizes or components outside the system without updating that document first.

## Pull requests

A good pull request:

- Targets the `development` branch.
- Solves a single problem or adds a single feature.
- Links the related issue (`Closes #123`).
- Explains what changes and why.
- Includes screenshots if it modifies the interface.
- Passes `npm run typecheck` and `npm run build` without errors.
- Does not include tests, long comments outside JSDoc or duplicated logic.

A maintainer will review the change and may request adjustments before merging it.

## Security vulnerabilities

If you find a vulnerability, **do not open a public issue**. Report it privately through [GitHub Security Advisories](https://github.com/juanda-dac/env-manager/security/advisories/new).

## Code of conduct

Be respectful and constructive in issues, pull requests and reviews.
