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

- **Consolidated into a layered, self-hosted Docker architecture** (Proxy & Web Server → Presentation → Serverless Functions → Business Logic → Data Persistence + IAM + Security & Key Management), replacing the M2 API Gateway / microservices layout.
- **Separated Serverless Functions (In-Browser Guest Mode):** Extracted the client-side browser anonymisation engine (TypeScript, PDFium, self-served ONNX NER in Web Workers, zero server persistence) into its own dedicated **Serverless Functions** layer.
- **Split Business Logic into two backend workflows:** Separated the asynchronous **Anonymisation API** (`FastAPI` → `RabbitMQ` → `Celery` worker) from the **Workspace Service** workflow (workspace CRUD, review, selective token reversion, audit log, and GDPR deletion).
- **Updated technology stack:** Upgraded Python 3.11 → **Python 3.12**, replaced **MinIO** (AGPLv3) with **SeaweedFS S3** (BSD, S3 auth enabled), standardized on **PostgreSQL 17** (`docshield` DB), and added **Docker Secrets (`MASTER_KEK`)** for app-level AES-256-GCM envelope encryption.
- **Replaced M2 static diagrams** with the updated layered architecture diagram (`architecture_layered.svg`).

---

## Current Architecture (Layered Self-Hosted Docker Stack)

DocShield uses a **layered, self-hosted Docker architecture** with a strict split between **Guest Mode** (100% client-side, in-memory) and **Authenticated Mode** (asynchronous backend pipeline with encrypted persistence).

<div style={{ textAlign: 'center', margin: '2rem 0' }}>
  <img src={useBaseUrl('/milestones_imgs/architecture_layered.svg')} alt="DocShield Layered Architecture" style={{ maxWidth: '100%', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.18)' }} />
</div>

### Architectural Layers & Technology Stack

1. **Presentation Layer**
   - **Frontend SPA**: React, TypeScript, and Tailwind CSS Single-Page Application serving both the Guest Mode UI (simplified redaction view) and Authenticated Mode workspace UI.
   - **Browser Extensions (Planned)**: Chrome and Firefox Manifest V3 extensions reusing the same client-side TypeScript engine.

2. **Serverless Functions (In-Browser Guest Mode)**
   - **In-Browser Engine**: Dedicated client-side TypeScript engine running **100% in browser RAM** via Web Workers (**PDFium** + rules/dictionaries + self-served **ONNX NER** model), performing lightweight anonymisation and local `.dsw` export with zero server transmission or persistence.

3. **Proxy & Web Server (`edge-net`)**
   - **NGINX**: Single entry point exposing `:80` / `:443`. In `prod`, terminates TLS 1.3, serves the compiled React `/dist` bundle, proxies `/api` and `/auth`, enforces the **25 MB** upload limit, and blocks `/auth/admin`. In `dev`, runs over HTTP alongside the **Vite Dev Server** for Hot Module Replacement (HMR).

4. **Identity & Access Management (IAM)**
   - **Keycloak**: Handles user registration, login, OIDC authentication, JWT issuance, and RBAC for authenticated users.

5. **Business Logic Layer (`backend-service`, Python 3.12 shared image)**
   - **Anonymisation API (`FastAPI`)**: Validates Keycloak JWTs (JWKS), handles synchronous document ingestion (≤ 25 MB, no custom pre-encryption compression), performs app-level AES-256-GCM envelope encryption (`MASTER_KEK` via Docker Secret), and dispatches jobs to RabbitMQ.
   - **Workspace Service (`FastAPI`)**: Handles the authenticated workspace workflow — workspace CRUD, interactive review, selective token reversion, append-only audit logging, and GDPR deletion (crypto-shredding).
   - **Message Broker (`RabbitMQ`)**: Decouples ingestion from heavy OCR/NLP processing; messages carry only `job_id` references (never raw document content).
   - **Celery Worker (`backend-worker`)**: Runs with `--concurrency=1` and `acks_late=True`, consuming `job_id` messages from RabbitMQ. Bundles OCR (Tesseract), document parsers (`pdfplumber`, `pypdf`, `pdfminer.six`), and NLP/NER models (Presidio, spaCy, regex rules) directly in the image for offline, self-hosted execution.

6. **Data Persistence & Security Layer (`internal-net`, `internal: true`)**
   - **PostgreSQL 17 (`docshield` DB)**: Stores workspaces, document metadata, wrapped per-workspace DEKs, encrypted token vaults, and audit logs.
   - **SeaweedFS S3**: Object storage with S3 authentication enabled, storing AES-256-GCM encrypted raw and anonymised documents.
   - **Docker Secrets (`MASTER_KEK`)**: Mounted exclusively into API and Worker containers to wrap/unwrap per-workspace DEKs.

### Authenticated Processing Lifecycle

1. **Ingestion & Validation**: Authenticated file upload (≤ 25 MB) via NGINX to `backend-api`, MIME type verification, SHA-256 fingerprinting, and encryption into SeaweedFS S3.
2. **Async Dispatch**: `backend-api` enqueues a `job_id` into RabbitMQ.
3. **Extraction & Semantic Detection**: `backend-worker` (Celery) decrypts the document, extracts text/layout (PDF, DOCX, TXT, plus OCR when needed), and runs Presidio, spaCy, and regex detectors.
4. **Anonymization & Vault Mapping**: Replaces detected entities and stores AES-256-GCM encrypted original values in PostgreSQL (wrapped with the workspace DEK) for reversible pseudonymization.
5. **Interactive Review**: Authenticated users inspect, edit, and selectively revert tokens through the web UI.
6. **Export**: Generates sanitised documents ready for sharing or downstream LLM analysis.
