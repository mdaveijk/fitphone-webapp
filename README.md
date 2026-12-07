# fitphone-webapp
A mobile-first web application for Fitphone, a research initiative promoting healthy and conscious smartphone use.

The [Fitphone prototype](prototype/README.md) uses React, TypeScript and Vite. Its circular welcome screen leads to Home, Stappen, Dagboek and Kennis.

From the repository root, with Node.js 22.12 or newer:

```sh
npm ci
npm run dev
```

In Windows PowerShell, use `npm.cmd ci` and `npm.cmd run dev` if execution policy blocks `npm.ps1`.

Open the **Local** URL printed by Vite. It shows the welcome screen on a first visit and Home after onboarding. Use `/welkom` to revisit onboarding or `/stappen` to open the four Fitphone steps directly.
