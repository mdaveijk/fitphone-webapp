# Fitphone

[![Fitphone CI](https://github.com/mdaveijk/fitphone-webapp/actions/workflows/ci.yml/badge.svg)](https://github.com/mdaveijk/fitphone-webapp/actions/workflows/ci.yml) <br>
[![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![NodeJS](https://img.shields.io/badge/node.js-6DA55F?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![NPM](https://img.shields.io/badge/NPM-%23000000.svg?style=for-the-badge&logo=npm&logoColor=white)](https://www.npmjs.com/)
[![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)](https://react.dev/)
[![Vite](https://img.shields.io/badge/vite-%23646CFF.svg?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Vitest](https://img.shields.io/badge/vitest-%236E9F18.svg?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)
[![Playwright](https://img.shields.io/badge/playwright-%232EAD33.svg?style=for-the-badge&logo=playwright&logoColor=white)](https://playwright.dev/)

Fitphone is a mobile-first web application designed to help users become more conscious of their smartphone use and develop healthier digital habits. Rather than focusing solely on reducing screen time, Fitphone encourages users to regain control over their smartphone use and focus on what is personally meaningful to them.

The application supports the four steps of the Fitphone methodology: Check, Choose, Challenge and Change.

This repository contains the source code of the Fitphone web application, developed as part of a graduation project.

## Table of Contents

- [Running the Fitphone Web Application](#running-the-fitphone-web-application)
  - [Prerequisites](#prerequisites)
  - [Installing Dependencies](#installing-dependencies)
  - [Starting the Application](#starting-the-application)
  - [Accessing the Application on a Smartphone](#accessing-the-application-on-a-smartphone)
  - [Shutting Down the Application](#shutting-down-the-application)
- [Testing](#testing)
  - [Unit Testing](#unit-testing)
  - [End-to-End Testing](#end-to-end-testing)
  - [Continuous Integration](#continuous-integration)
- [Building the Application](#building-the-application)
- [Technical Documentation](#technical-documentation)

## Running the Fitphone Web Application

### Prerequisites

To run the Fitphone web application, make sure you have the following software installed on your system:

- [Node.js](https://nodejs.org/) 22.12 or newer
- [Node Package Manager (NPM)](https://www.npmjs.com/)
- [Git](https://git-scm.com/)

### Installing Dependencies

Clone the repository and navigate to the project directory in your terminal:

```bash
git clone https://github.com/mdaveijk/fitphone-webapp.git
cd fitphone-webapp
```

Run the following command to install the required dependencies:

```bash
npm ci
```

NPM will download and install the dependencies based on the project's lock file.

### Starting the Application

Navigate to the root directory of the project in your terminal and run the following command:

```bash
npm run dev
```

Vite will start the development server. Open the local URL displayed in your terminal to access the application.

The default URL is `http://localhost:5173`.

If Windows PowerShell blocks the execution of NPM scripts, use `npm.cmd ci` and `npm.cmd run dev` instead.

### Accessing the Application on a Smartphone

Since Fitphone is designed as a mobile-first web application, it can also be accessed directly from a smartphone during development.

1. Connect your smartphone to the same network as your computer.
2. Start the development server as described above.
3. Open the network URL displayed by Vite in your smartphone's web browser.

Depending on your system configuration, you may need to allow access through your firewall.

### Shutting Down the Application

To shut down the application, terminate the development server running in your terminal by pressing `Ctrl + C`.

## Testing

The project uses automated unit tests and end-to-end tests to verify the functionality and quality of the application.

### Unit Testing

The project uses Vitest for unit testing.

Run the following command from the root directory of the project:

```bash
npm run test --workspace prototype
```

### End-to-End Testing

The project uses Playwright for automated browser testing.

Navigate to the `prototype` directory and install the required browser:

```bash
cd prototype
npx playwright install chromium
```

Run the following command to execute the end-to-end tests:

```bash
npm run test:e2e
```

### Continuous Integration

The project uses GitHub Actions to automatically verify changes through a continuous integration (CI) pipeline.

The pipeline performs the following quality checks:

- Production build
- Unit tests using Vitest
- End-to-end tests using Playwright

The pipeline runs when changes are pushed to the main branch or when a pull request targeting the main branch is created or updated.

The current status and previous workflow runs can be found under [GitHub Actions](https://github.com/mdaveijk/fitphone-webapp/actions/workflows/ci.yml).

## Building the Application

To create a production build of the application, run the following command from the root directory of the project:

```bash
npm run build --workspace prototype
```

The production files will be generated in the `prototype/dist` directory.

To preview the production build locally, run:

```bash
npm run preview --workspace prototype
```

## Technical Documentation

Additional information regarding the implementation, components and testing of the application can be found in the [technical README](prototype/README.md).
