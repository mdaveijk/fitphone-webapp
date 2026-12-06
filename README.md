# fitphone-webapp
A mobile-first web application for Fitphone, a research initiative promoting healthy and conscious smartphone use.

The [Fitphone prototype](prototype/README.md) uses React, TypeScript and Vite. Its circular welcome screen leads to simple pages for Check, Choose, Challenge and Change.

From the repository root, with Node.js 22.12 or newer:

```sh
npm ci
npm run dev
```

In Windows PowerShell, use `npm.cmd ci` and `npm.cmd run dev` if execution policy blocks `npm.ps1`.

Open the **Local** URL printed by Vite for the welcome screen. Add `/check` to go directly to Check. The prototype README covers animation settings, tests and limitations.
