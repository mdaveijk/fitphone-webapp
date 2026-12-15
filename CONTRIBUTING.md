# Contributing to Fitphone

This document describes the development conventions and quality assurance procedures used within the Fitphone web application.

## Development workflow

Fitphone follows GitHub Flow. The `main` branch represents the validated state of the application. Changes are developed in short-lived branches and integrated through pull requests.

1. Identify a requirement, user story, defect or improvement.
2. Create a branch from the latest version of `main`.
3. Implement the changes using meaningful, incremental commits.
4. Perform relevant local validation.
5. Create a pull request.
6. Review the changes and verify the automated quality checks.
7. Merge the pull request once all applicable completion criteria have been satisfied.
8. Synchronise the local repository and remove the merged branch.

## Branch naming conventions

| Prefix | Purpose |
|---|---|
| `feat/` | New functionality |
| `fix/` | Bug fixes |
| `refactor/` | Code restructuring |
| `design/` | Visual and UX improvements |
| `test/` | Automated testing |
| `docs/` | Documentation |
| `ci/` | Continuous integration |
| `chore/` | General maintenance |

Branch names should be descriptive and use lowercase, hyphen-separated words.

Examples:

- `feat/change-progress`
- `fix/calendar-navigation`
- `design/onboarding-layout`

## Commit conventions

Commit messages follow the Conventional Commits format:

`type(scope): description`

The scope is optional. Descriptions should be concise and explain the purpose of the change.

Examples:

- `feat(check): add weekly screen time overview`
- `fix(challenge): preserve selected intervention`
- `refactor(choose): extract goal selection components`
- `test(journal): verify reflection persistence`
- `docs: update development guidelines`

## Local development

The project uses Node.js and npm workspaces. Node.js 24.16.0 is used in the continuous integration environment.

Install dependencies:

```bash
npm ci
```

Start the development server:

```bash
npm run dev
```

## Technical validation

The following commands can be used to validate changes locally.

Production build:

```bash
npm run build --workspace prototype
```

Vitest tests:

```bash
npm run test --workspace prototype
```

Playwright browser installation, when required:

```bash
npx playwright install chromium
```

Playwright end-to-end tests:

```bash
npm run test:e2e --workspace prototype
```

Automated testing should be supplemented by relevant manual functional testing, usability evaluation and verification against acceptance criteria.

## Continuous integration

GitHub Actions automatically performs the following quality checks on pull requests and pushes to `main`:

- Dependency installation.
- TypeScript compilation.
- Vite production build.
- Vitest tests.
- Playwright end-to-end tests using Chromium.

Diagnostic artifacts are retained when Playwright failures occur and relevant artifacts are available.

## Pull requests

Pull requests should follow the repository's pull request template and include:

- A description of the changes and their purpose.
- References to relevant requirements or user stories, where applicable.
- Significant design and technical decisions.
- Validation results.
- Known limitations.

All applicable acceptance criteria and Definition of Done criteria must be satisfied before merging.

## Branch protection

The `main` branch is protected through repository rules intended to:

- Require pull requests before merging.
- Require successful continuous integration checks.
- Prevent force pushes.
- Prevent branch deletion.

Merge commits are used to preserve development history. Remote feature branches are automatically deleted following a successful merge.

## Versioning

Git tags are used to preserve significant historical prototype iterations and development milestones. Historical tags should not be modified or removed without a justified reason.

## Privacy

This repository is public. Confidential stakeholder information, identifiable research participant data, credentials and other sensitive information must not be committed or included in pull requests.