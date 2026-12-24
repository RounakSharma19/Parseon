# Contributing to Parseon

Thank you for your interest in contributing to Parseon.

## Development prerequisites

- Node.js 22 or later
- npm (the package manager can be changed after the tooling decision is finalized)

## Getting started

```bash
npm install
npm run typecheck
npm test
npm run build
```

## Contribution guidelines

- Keep the core independent of specific LLM providers and vector databases.
- Preserve source references and document metadata through transformations.
- Add tests for new behavior and regression fixes.
- Prefer small, focused changes with clear TypeScript types.
- Do not add a runtime dependency without explaining why it is needed.

## Pull requests

Describe the problem, the proposed change, relevant tests, and any compatibility impact.
