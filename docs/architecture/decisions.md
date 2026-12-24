# Architecture decisions

This document records decisions that shape Parseon's public architecture.

## Confirmed

### TypeScript and Node.js

Parseon will be implemented in TypeScript and run on Node.js.

### ECMAScript Modules

The package will use ESM as its module format.

### Framework and provider independence

The core should not require LangChain, LlamaIndex, a particular embedding provider, or a particular vector database.

## Provisional foundation choices

The initial scaffold currently targets Node.js 22 or later and uses the TypeScript compiler and Vitest. These choices can be revised before the first stable release.

## Still to decide

- Minimum supported Node.js versions and support policy.
- npm versus pnpm.
- Single package versus independently publishable workspace packages.
- Core document and chunk data contracts.
- Loader and extractor extension interfaces.
- Synchronous, asynchronous, and streaming processing contracts.
- OCR integration strategy.
- Build, release, and package publishing workflow.
