# Env Manager

A desktop application to centralize and edit the `.env` files of all your projects from a single place.

[![License: GPL v3](https://img.shields.io/badge/license-GPLv3-blue.svg)](LICENSE)

---

## The problem

If you work on several projects at once, or switch between them often, changing an environment variable usually takes longer than it should:

1. Remember where the project lives on disk.
2. Navigate to its folder.
3. Find the right file (`.env`, `.env.local`, `.env.development`, …).
4. Open it in an editor, look for the variable and change it.

Repeated several times a day across many projects, that time adds up.

## The solution

**Env Manager** registers your projects once and brings their environment variables together in a single interface. Changing a value no longer means hunting for the project or the file: pick the project, edit the variable, and it is saved directly to the original `.env` file.

## How it works

> The interface is currently available in Spanish only.

1. **Register a project.** Click **Nuevo proyecto** (*New project*) and enter the path to its folder (`~` is supported). The app validates the path, detects the environment files it contains and suggests the folder name as the project name.
2. **Browse its environment files.** `.env` and any `.env.*` file (`.env.local`, `.env.production`, …) in the project root are detected automatically. `.env.example` is treated as a template and is never edited.
3. **Edit in place.** From the variables table you can:
   - change the value of a variable,
   - add a new variable,
   - delete a variable.
4. **Edit as plain text.** Each file has a toggle to switch between the variables view (key icon) and a text editor (pencil icon). The editor highlights the syntax, suggests keys from `.env.example` and from the project's other `.env` files, and supports these shortcuts:
   - `Cmd/Ctrl + S`: save.
   - `Cmd/Ctrl + /`: comment or uncomment the selected lines.
   - `Ctrl + Space`: show key suggestions.

### Key details

- **Your files remain the source of truth.** Env Manager does not copy or sync values: it reads and writes each project's `.env` files directly.
- **Existing formatting is preserved.** Comments, blank lines, quotes, line endings and variable order are kept intact. In the variables view, only the line you change is modified; the text editor saves exactly what you write, keeping the file's line endings.
- **Protection against external changes.** If a variable's value, or the file open in the text editor, changed on disk (for example, from your editor) after you opened it in Env Manager, the save is rejected instead of overwriting that change.
- **Duplicate keys.** If a key is defined more than once, its effective value (the last definition) is shown and edited.
- **Everything stays local.** The project list is stored in a SQLite database inside the application's data directory. Your projects and `.env` files are never sent anywhere.
- **Automatic updates.** On startup and every 4 hours, the app checks this repository's GitHub Releases for a newer version. This is the only network request it makes. If there is one, it is downloaded in the background and a **Reiniciar y actualizar** (*Restart and update*) button appears; on Windows and AppImage it is also installed when you quit the app. On `.deb` installs, updating asks for your administrator password.

## Screenshots

**1. Register a project.** Enter the project path; the app detects its environment files and suggests a name.

![Registering a new project](screenshots/sc-001.png)

**2. Browse its environment files.** Each registered project lists the `.env` files found in its root and how many variables each one has.

![Project with its detected environment files](screenshots/sc-002.png)

**3. View the variables of a file.** Expand a file to see its variables and their values.

![Variables of a .env file](screenshots/sc-003.png)

**4. Edit a value in place.** Change the value and confirm; it is saved directly to the original file.

![Editing a variable's value](screenshots/sc-004.png)

## Installation

Every [release](https://github.com/juanda-dac/env-manager/releases) automatically publishes the installers for each platform. Download the one for your system from the latest release:

| System | File | Installation |
|---|---|---|
| Windows (x64) | `env-manager-<version>-win-x64.exe` | Run the installer and follow the wizard (you can choose the installation folder). |
| Linux (x64), Debian/Ubuntu | `env-manager-<version>-linux-amd64.deb` | `sudo apt install ./env-manager-<version>-linux-amd64.deb` |
| Linux (x64), any distro | `env-manager-<version>-linux-x86_64.AppImage` | `chmod +x env-manager-*.AppImage && ./env-manager-*.AppImage` |

> macOS installers are not published yet. You can run the app from source (see below).

## Running from source

Requirements:

- [Node.js](https://nodejs.org/) 22 or later (official builds use Node 24).
- npm.

```bash
git clone https://github.com/juanda-dac/env-manager.git
cd env-manager
npm install

npm start      # build and open the app
npm run dev    # development mode with automatic reload
```

### Available scripts

| Script | Description |
|---|---|
| `npm start` | Builds and opens the app. |
| `npm run dev` | Builds in watch mode and restarts the app when changes are detected. |
| `npm run build` | Compiles the main process, the renderer and the styles into `dist/`. |
| `npm run typecheck` | Type-checks the code without emitting files. |
| `npm run dist` | Builds the installers for the current system into `release/`. |
| `npm run dist:win` | Builds the Windows installer. |
| `npm run dist:linux` | Builds the Linux AppImage and `.deb` package. |

## How releases are published

Releases are published with GitHub Actions (`.github/workflows/release.yml`). When a tag in the `vX.Y.Z` format is pushed:

1. The app is built on Windows and Linux.
2. The installer version is taken from the tag (`v1.2.3` → `1.2.3`).
3. A GitHub release is created with the installers attached and automatically generated release notes.

```bash
git tag v1.2.0
git push origin v1.2.0
```

## Stack

- [Electron](https://www.electronjs.org/) and TypeScript
- [Tailwind CSS](https://tailwindcss.com/) for styling
- SQLite (`node:sqlite`) to store registered projects
- [electron-builder](https://www.electron.build/) to build the installers

## Project structure

```
src/
├── main/       Main process: window, IPC, database, reading and writing .env files
├── preload/    Secure bridge between the main process and the interface
├── renderer/   Interface (HTML, TypeScript and styles)
└── shared/     Shared types and the .env parser used by both processes
```

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening an issue or a pull request. The interface's visual guidelines are in [DESIGN.md](DESIGN.md).

> The repository does not include tests for now: testing is done internally before each release.

## License

Env Manager is free software: you can redistribute it and/or modify it under the terms of the [GNU General Public License v3.0](LICENSE) as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.

It is distributed in the hope that it will be useful, but **without any warranty**. See the [LICENSE](LICENSE) file for details.
