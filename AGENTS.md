# AGENTS.md

## Project overview

Santa Route is a mobile-first, installable progressive web app for planning multi-stop Christmas Eve driving routes. It targets iPhone Safari and the iPhone home screen, and deploys to GitHub Pages.

The app has no backend or user accounts. Stops, optional kid profiles, route progress, and the latest route are stored in the browser's local storage.

## Commands

Use Node.js 22.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

- `npm run dev` starts the Vite development server.
- `npm test` runs the Vitest unit tests.
- `npm run build` runs strict TypeScript checking and creates the production PWA in `dist/`.
- `npm run preview` serves the production build locally.

Run `npm test` and `npm run build` before delivering changes. For UI, storage, offline, or navigation changes, also perform a manual iPhone Safari or installed-PWA check when possible.

## Development guidelines

- Keep changes focused and follow the existing TypeScript and CSS patterns.
- Preserve strict TypeScript checking and mobile-first, accessible controls with touch-sized targets.
- Add or update regression tests for logic changes, especially routing, storage, optimization, and navigation URLs.
- Do not add dependencies unless they are necessary for the requested change.
- Do not commit `node_modules/`, `dist/`, coverage output, logs, or local environment files.
- Preserve the installable manifest, service-worker precaching, and offline behavior when changing the build.
- Treat local-storage schema changes as migrations: validate old data and avoid silently discarding saved stops.
- Address search and new road routes require internet. Do not assume the public services are available or suitable for production workloads.

## Browser and Actions compatibility

- Safari requires browser `fetch` to retain the correct receiver. Keep default fetch implementations bound to `globalThis`; retain the regression tests for this behavior.
- This repository uses the SHA-256 Git object format. Preserve the `init.defaultObjectFormat=sha256` environment in both Actions checkout steps and the explicit branch refs. Removing them breaks checkout before the app build starts.
- The Vite base path is `/santa-route-pwa/`. Update `vite.config.ts`, the manifest scope, and deployment documentation together if the hosting path changes.

## Privacy and sensitive data

- Never commit real children's names, ages, addresses, present locations, screenshots containing them, or other family data. Use clearly fictional test data.
- Stop addresses and optional kid-profile fields are personal data even when the repository is private.
- Address search sends the entered address to Nominatim. Road routing sends stop coordinates to OSRM. Document any new external data flow before implementing it.
- Do not add analytics, accounts, cloud synchronization, or a backend without an explicit privacy and data-retention review.
- Do not print or commit stored browser data while debugging.

## Delivery

- Work on a task branch and open a pull request using the repository template.
- Do not push directly to `main`, merge a pull request, or trigger a deployment without explicit user approval.
- Stage only intended files by path and review the staged diff for secrets and personal data before committing.
- Merging to `main` triggers the GitHub Pages deployment workflow.
