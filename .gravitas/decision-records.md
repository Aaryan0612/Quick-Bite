# Gravitas decision records

## 2026-11-30 — Start QuickBite implementation

```json
{
  "planning": "compact",
  "context_depth": "dependency",
  "verification_depth": "impact",
  "delegation": "none",
  "reason_codes": ["multiple-files", "new-application", "no-existing-source"]
}
```

Decision:

- Action: create Phase 1 backend and database foundation under `QuickBite_Agent_Pack/backend`, plus local setup configuration.
- Reason: repository inspection found no application source; implementation plan puts a runnable schema/catalog foundation before the user flows.
- Evidence: current project contains only the agent pack, docs, SRS/PRD and a PostgreSQL-only Compose file.
- Risk: medium; this establishes the package structure and runtime baseline for later backend work.
- Allowed by contract: yes; docs/06 Phase 0 and Phase 1.
- Environment constraint: Java 26 and Node 24 are available; Maven and Docker are not installed.

## 2026-11-30 — Backend implementation scope

```json
{
  "planning": "deep",
  "context_depth": "dependency",
  "verification_depth": "impact",
  "delegation": "none",
  "reason_codes": ["security-boundary", "transaction-integrity", "multiple-features", "cross-role-workflow"]
}
```

Decision:

- Action: implement backend auth, RBAC, catalog, checkout, payment attempt processing, order transitions, partner assignment and API tests under `backend/**`.
- Reason: user supplied the backend-owner prompt and fixed API/SRS contract.
- Evidence: `docs/03_DATABASE_AND_DOMAIN.md`, `docs/04_API_CONTRACT.md`, `docs/07_ACCEPTANCE_TESTS.md`, and `QuickBite_SRS_v1.1.docx` requirements.
- Risk: high; security and transaction correctness affect every role and payment/order state.
- Allowed by contract: yes; exact paths and roles are specified.
- Verification constraint: Maven, Docker and Java 17/21/25 are not installed in this environment; static checks and requested build attempts will be reported separately.
