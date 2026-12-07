---
id: architecture
title: "Architecture"
displayed_sidebar: null
---

import useBaseUrl from '@docusaurus/useBaseUrl';

:::info[Milestone 4 — Current Version]
This document updates the **[Milestone 2 Architecture](/docs/documentation/m2/architecture)** for the Transition phase.
:::

## Changelog from Milestone 2

- **Consolidated into a layered, self-hosted Docker architecture** (Proxy & Web Server → Presentation → Business Logic → Data Persistence + IAM + Security & Key Management), replacing the M2 API Gateway / microservices layout.
- **Introduced Guest vs. Authenticated split:** Guest Mode executes 100% client-side in browser memory (TypeScript engine, zero server persistence); Authenticated Mode uses an asynchronous backend pipeline (`FastAPI` → `RabbitMQ` + DLQ → `Celery` worker).
- **Updated technology stack:** Upgraded Python 3.11 → **Python 3.12**, replaced **MinIO** (AGPLv3) with **SeaweedFS S3** (BSD, S3 auth enabled), standardized on **PostgreSQL 17** (single container, 2 isolated DBs), and added **Docker Secrets (`MASTER_KEK`)** for app-level AES-256-GCM envelope encryption.
- **Replaced M2 static diagrams** with the updated layered architecture diagram (`architecture_layered.svg`).

---

## Current Architecture (Layered Self-Hosted Docker Stack)

DocShield uses a **layered, self-hosted Docker architecture** with a strict split between **Guest Mode** (100% client-side, in-memory) and **Authenticated Mode** (asynchronous backend pipeline with encrypted persistence).

<div style={{ textAlign: 'center', margin: '2rem 0' }}>
  <img src={useBaseUrl('/milestones_imgs/architecture_layered.svg')} alt="DocShield Layered Architecture" style={{ maxWidth: '100%', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.18)' }} />
</div>

### Architectural Layers & Technology Stack

1. **Client Side (Browser — Untrusted Network)**
   - **Web App**: React, TypeScript, and Tailwind CSS Single-Page Application (SPA).
   - **Guest Mode Engine**: Lightweight TypeScript PII detection and anonymization running **100% client-side in browser memory** with zero server persistence and a simplified UI (no full editing toolbox; users can add additional redactions and export locally).
   - **Browser Extensions (Planned)**: Chrome and Firefox Manifest V3 extensions reusing the same client-side TypeScript engine.

2. **Edge / Reverse Proxy Layer (`edge-net`)**
   - **NGINX**: Single entry point exposing `:80` / `:443`. In `prod`, terminates TLS 1.3, serves the compiled React `/dist` bundle, proxies `/api` and `/auth`, enforces the **25 MB** upload limit, and blocks `/auth/admin`. In `dev`, runs over HTTP alongside the **Vite Dev Server** for Hot Module Replacement (HMR).

3. **Identity & Access Management (Boundary Service)**
   - **Keycloak**: Handles user registration, login, OIDC / PKCE flows, JWT issuance, and RBAC for authenticated users. Bridges `edge-net` and `internal-net`.

4. **Business Logic Layer (`backend-service`, Python 3.12 shared image)**
   - **`backend-api` (FastAPI)**: Validates Keycloak JWTs (JWKS), handles synchronous document ingestion (≤ 25 MB, no custom pre-encryption compression), performs app-level AES-256-GCM envelope encryption (`MASTER_KEK` via Docker Secret), manages workspaces, interactive review, selective token reversion, and audit logs.
   - **`backend-worker` (Celery)**: Runs with `--concurrency=1` and `acks_late=True`, consuming `job_id` messages from RabbitMQ. Bundles OCR (Tesseract), document parsers (`pdfplumber`, `pypdf`, `pdfminer.six`), and NLP/NER models (Presidio, spaCy, regex rules) directly in the image for offline, self-hosted execution.

5. **Data Persistence & Messaging Layer (`internal-net`, `internal: true`)**
   - **RabbitMQ (+ Dead-Letter Queue)**: Decouples ingestion from heavy OCR/NLP processing; messages carry only `job_id` references (never raw document content).
   - **PostgreSQL 17**: Single container hosting two isolated databases — `keycloak` (`kc_user`) for IAM state and `docshield` (`app_user`) for workspaces, document metadata, wrapped per-workspace DEKs, encrypted token vaults, and audit logs.
   - **SeaweedFS S3**: Object storage with S3 authentication enabled, storing AES-256-GCM encrypted raw and anonymised documents.

### Authenticated Processing Lifecycle

1. **Ingestion & Validation**: Authenticated file upload (≤ 25 MB) via NGINX to `backend-api`, MIME type verification, SHA-256 fingerprinting, and encryption into SeaweedFS S3.
2. **Async Dispatch**: `backend-api` enqueues a `job_id` into RabbitMQ.
3. **Extraction & Semantic Detection**: `backend-worker` (Celery) decrypts the document, extracts text/layout (PDF, DOCX, TXT, plus OCR when needed), and runs Presidio, spaCy, and regex detectors.
4. **Anonymization & Vault Mapping**: Replaces detected entities and stores AES-256-GCM encrypted original values in PostgreSQL (wrapped with the workspace DEK) for reversible pseudonymization.
5. **Interactive Review**: Authenticated users inspect, edit, and selectively revert tokens through the web UI.
6. **Export**: Generates sanitised documents ready for sharing or downstream LLM analysis.
