# Contributing

This is a private, personal PWA project. These guidelines are for maintainers and coding agents working on it.

## Set up locally

Install Node.js 22, then run:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Read `AGENTS.md` before changing code; it contains the commands, compatibility requirements, and privacy rules.

## Make a change

1. Create a focused task branch from `main`.
2. Keep the change as small as practical and follow the existing code style.
3. Add or update tests for behavior changes.
4. Never commit real family data, real stop lists, screenshots containing personal details, generated builds, or dependency directories.

## Verify

Run:

```sh
npm test
npm run build
```

For UI, navigation, storage, offline, or PWA changes, also test in iPhone Safari or the installed home-screen app when possible. Check the next-stop flow, route rebuilding, saved-data reload, and offline behavior as applicable. Use fictional addresses and profiles during testing.

## Open a pull request

- Fill in every section of `.github/PULL_REQUEST_TEMPLATE.md`.
- Describe the user-visible change and its verification.
- Call out storage migrations, offline behavior, external-service changes, and deployment impact.
- Keep generated files and unrelated changes out of the branch.
- Do not merge or deploy without the repository owner's explicit approval.

## Deployment

Pushes to `main` run `.github/workflows/deploy.yml`, which tests and builds the app before deploying to GitHub Pages. Pages must use **GitHub Actions** as its source.

The published app is configured for `https://pyrysepp.github.io/santa-route-pwa/`. GitHub Pages availability for a private repository depends on the account's plan.

## Report a problem

Include the device, iOS version, whether the app was running in Safari or from the home screen, reproduction steps, expected behavior, and actual behavior. Redact addresses, names, and other personal information from logs and screenshots.
