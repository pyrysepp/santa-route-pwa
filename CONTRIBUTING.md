# Contributing

## Set up

Install Node.js 22, then run:

```sh
npm ci
npm run dev
```

## Make a change

Create a focused branch from `main` and read `AGENTS.md`. Follow the existing style, update tests for behavior changes, and never commit real personal data or generated files.

## Verify

```sh
npm test
npm run build
```

For UI changes, also check the app in Safari on iPhone when possible.

## Pull requests

Fill in the pull-request template and describe the change and its verification. Do not merge or deploy without the repository owner's approval.

Merging to `main` deploys the app to GitHub Pages automatically.

## Report a problem

Include the device, reproduction steps, expected behavior, and actual behavior. Remove personal data from logs and screenshots.
