# AGENTS.md

Santa Route is an installable PWA for planning multi-stop driving routes.

## Commands

Use Node.js 22.

```sh
npm ci
npm run dev
npm test
npm run build
```

Run the tests and build before opening a pull request.

## Guidelines

- Keep changes focused and follow the existing style.
- Add or update tests for behavior changes.
- The app should work in Safari on iPhone.
- Displayed UI text should be in Finnish.
- Check saved data and offline behavior when changing storage or PWA setup.
- Do not commit generated files or real personal data, including names, ages, addresses, or present locations. Use fictional test data.
- Work on a task branch and open a pull request. Do not merge or deploy without explicit approval.
