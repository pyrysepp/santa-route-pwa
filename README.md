# Santa Route PWA

A mobile-first, installable route planner for a driver and Santa. Add addresses on the phone, keep the first stop fixed as the starting point, optimize the remaining order, and open each driving leg in Apple Maps or Google Maps.

## Features

- Add, edit, delete, and manually reorder addresses; no addresses are hardcoded.
- Attach optional kid profiles to each stop — number of children and names/ages — shown in the stop list and the next-stop card.
- Add optional notes to each stop, e.g. where presents are hidden, shown in the stop list and the next-stop card.
- Save stops, route progress, and the latest route in local browser storage.
- Estimate a better stop order with nearest-neighbor and 2-opt optimization using straight-line distances.
- Build a road route with OSRM, including batched requests for long stop lists and an optional return to the start.
- Show numbered stops and the route on an OpenStreetMap map with Leaflet.
- Start an in-app navigation view with turn-by-turn directions, an auto-following map, and live distance/ETA to each stop.
- Track the next destination and hand off one leg at a time to Apple Maps or Google Maps, avoiding multi-waypoint URL limits.
- Install on an iPhone with an app icon and an offline-capable application shell.

## Run locally

Requires Node.js 22.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For an installable production build:

```sh
npm test
npm run build
npm run preview
```

## Publish with GitHub Pages

The Vite base path and deployment workflow are configured for `https://pyrysepp.github.io/santa-route-pwa/`.

1. In the repository, open **Settings → Pages** and select **GitHub Actions** as the build and deployment source.
2. Merge the app into `main`, or run the **Deploy PWA** workflow if `main` already contains the app.
3. Open the published URL in Safari on the iPhone.
4. Tap **Share → Add to Home Screen**, then launch Santa Route from the home screen.

GitHub Pages availability for a private repository depends on the GitHub account's plan. If Pages is unavailable, publish the generated `dist` directory to another static HTTPS host and adjust `base` in `vite.config.ts` if it is not hosted at `/santa-route-pwa/`.

## Offline and service limits

The application shell, saved stops, and saved route are designed to work offline after installation. Address search, new road routes, and uncached map tiles require internet.

The in-app navigation view additionally requires location permission and an internet connection: each leg is routed fresh from your current GPS position to the next stop, and your position is tracked with the browser Geolocation API. It shows the next maneuver, the remaining distance and estimated time, and lets you mark a stop as reached to continue to the following one. Apple Maps and Google Maps hand-off remains available as an alternative.

- Address search uses the public [Nominatim](https://nominatim.openstreetmap.org/) service and sends the entered address to it. Requests are serialized and throttled.
- Road routing uses the public [OSRM demo server](https://router.project-osrm.org/) and sends stop coordinates to it. The demo service has no production availability guarantee.
- Map tiles come from OpenStreetMap. Only recently viewed tiles are cached.
- Optimization uses straight-line estimates, not live traffic or road distances. Always inspect the calculated road route before driving.

Test the complete workflow with a small set of real addresses before relying on it on Christmas Eve.
