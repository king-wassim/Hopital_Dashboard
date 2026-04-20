# Architecture Overview

## Context

This repository is a monorepo for a hospital management platform with risk prediction capabilities.

- Web client: React + Vite
- API: NestJS + PostgreSQL
- Shared contracts: TypeScript package for cross-app types
- ML inference: Python runtime called by API

## Monorepo Layout

- `apps/web`: frontend application (UI + dashboard)
- `apps/api`: backend service (auth, patients, predictions)
- `packages/shared`: shared contracts and reusable types
- `docs`: architecture and engineering documentation

## Runtime Flow

1. User authenticates from web app.
2. API validates credentials and issues JWT with `hospitalId` scope.
3. Web client calls protected endpoints with bearer token.
4. API enforces tenant isolation via `hospitalId` in business logic.
5. For prediction routes, API invokes Python inference script.

## Multi-Tenant Strategy

Current strategy is logical tenant isolation (`hospitalId`) in domain and query filters.

Tradeoffs:

- Pros: simple operations, low infrastructure cost
- Cons: isolation relies on strict application-level checks

Potential next step:

- Add PostgreSQL row-level security (RLS) for stronger data-layer isolation.

## Quality Gates

Repository-level quality gates:

- `npm run lint`
- `npm run typecheck`
- `npm run build`
- GitHub Actions CI on push and pull request

## Engineering Principles

- Keep API contracts explicit with DTOs
- Fail fast on invalid input
- Separate infrastructure concerns from domain logic
- Keep shared types in `packages/shared`
- Prefer reproducible local setup (`.env.example`, scripts, CI)
