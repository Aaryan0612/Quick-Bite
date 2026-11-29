# QuickBite — Agent Implementation Pack

**Purpose:** Build and demo the QuickBite academic MVP using Angular, Spring Boot and PostgreSQL.

**Baseline:** Approved `QuickBite_SRS_v1.1.docx` (included in this pack). This pack translates that SRS into an executable product and engineering brief for coding agents.

## Read these files in order

1. `AGENTS.md` — rules every coding agent must obey.
2. `docs/01_PRODUCT_REQUIREMENTS.md` — what must be built and what must not be built.
3. `docs/02_ARCHITECTURE.md` — application boundaries and project structure.
4. `docs/03_DATABASE_AND_DOMAIN.md` — PostgreSQL tables, enums and invariants.
5. `docs/04_API_CONTRACT.md` — agreed REST endpoints and JSON contracts.
6. `docs/05_FRONTEND_UX.md` — Angular pages, navigation and UI requirements.
7. `docs/06_IMPLEMENTATION_PLAN.md` — fastest safe build order and agent ownership.
8. `docs/07_ACCEPTANCE_TESTS.md` — definition of done and demo checks.
9. `docs/08_AGENT_PROMPTS.md` — copy-ready prompts for Codex, Antigravity and DeepSeek.
10. `docs/09_RUNBOOK.md` — environment variables, start-up and demo instructions.
11. `docs/10_DECISIONS_AND_RISKS.md` — fixed decisions and deferred scope.

## Source-of-truth hierarchy

1. **SRS v1.1** controls product scope, business rules and user-visible requirements.
2. **This PRD and technical documents** translate those requirements into an implementation plan.
3. **API contract** controls frontend/backend integration details.
4. **Agent prompts** assign work; they do not override the documents above.

If an agent finds a contradiction, it must stop, report the exact conflict and propose the smallest resolution. It must not silently invent a new feature or change a state/role/table name.

## Recommended tool split for speed

- **Codex — technical lead + backend owner:** inspect repo, establish API contract, build Spring Boot/PostgreSQL backend, integrate and run tests.
- **Antigravity — frontend owner:** build Angular UI in `/frontend` against the agreed API contract. Do not create a second backend or change endpoint names.
- **DeepSeek — reviewer/test assistant:** review diffs, generate/execute test cases and report defects. Do not independently rewrite core files or change architecture.

Use separate branches or worktrees if the tools edit the same repository. Merge only after the API contract is agreed. Avoid having multiple agents edit the same files.

## Non-negotiable delivery priority

1. App starts reliably.
2. Database migrations and demo seed data work.
3. Authentication and role guards work.
4. Public menu and cart work.
5. Checkout + mock payment success/failure work.
6. Customer order history and cancellation work.
7. Admin order processing and delivery assignment work.
8. Delivery Partner status updates work.
9. Responsive styling and README are polished.

A smaller working feature is better than a broad but broken feature. Do not add unrequested functionality to make the app look more impressive.

## Repository target structure

```text
quickbite/
├── AGENTS.md
├── README.md
├── docker-compose.yml
├── .env.example
├── backend/                 # Spring Boot, Maven, Java 17+
│   ├── pom.xml
│   └── src/main/java/...
│   └── src/main/resources/db/migration/...
├── frontend/                # Angular SPA
│   ├── package.json
│   └── src/app/...
├── docs/                    # these project specifications
└── scripts/                 # optional local helper scripts
```

## First instruction to the lead agent

Before writing code, inspect the existing repository and report:
- current files and framework versions;
- what already works;
- what is missing;
- any conflict with this pack.

Preserve working code. Do not overwrite an existing app just to create a preferred folder structure. Then freeze the API contract and implement in the order in `docs/06_IMPLEMENTATION_PLAN.md`.
