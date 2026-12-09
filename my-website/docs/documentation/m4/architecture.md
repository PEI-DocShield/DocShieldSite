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
- **Split Business Logic into two clear views:** Kept a clean high-level layered diagram (`architecture_layered.svg`) paired with a zoomed-in component pipeline (`backend_pipeline.svg`) detailing how **Backend API** (`Ingestion` validation/routing/raw encryption + `Workspaces & Delivery` for opening workspaces, review, reversion, and export) and **Processing Worker** (`Extraction` → `PII Detection` → `Anonymization` → `Save`) collaborate over **RabbitMQ**.
- **Updated technology stack:** Upgraded Python 3.11 → **Python 3.12**, replaced **MinIO** (AGPLv3) with **SeaweedFS S3** (BSD, S3 auth enabled), standardized on **PostgreSQL 17** (`docshield` DB), and added **Docker Secrets (`MASTER_KEK`)** for app-level AES-256-GCM envelope encryption.
- **Replaced M2 static diagrams** with the updated layered architecture diagram (`architecture_layered.svg`).

---

## Current Architecture (Layered Self-Hosted Docker Stack)

DocShield uses a **layered, self-hosted Docker architecture** with a strict split between **Guest Mode** (100% client-side, in-memory) and **Authenticated Mode** (asynchronous backend pipeline with encrypted persistence).

<div style={{ textAlign: 'center', margin: '2rem 0' }}>
  <img src={useBaseUrl('/milestones_imgs/architecture_layered.svg')} alt="DocShield Layered Architecture" style={{ maxWidth: '100%', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.18)' }} />
</div>

### Business Logic Layer Internals

Zooming inside the **Business Logic Layer**, heavy CPU/ML work is isolated in the **Processing Worker**, while synchronous HTTP workflows (initial upload validation/encryption and **opening/reviewing/delivering workspaces**) live inside **Backend API**:

<div style={{ textAlign: 'center', margin: '2rem 0' }}>
  <img src={useBaseUrl('/milestones_imgs/backend_pipeline.svg')} alt="Backend API and Processing Worker Internal Modules" style={{ maxWidth: '100%', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.18)' }} />
</div>

### Architectural Layers & Technology Stack

1. **Presentation Layer**
   - **Frontend SPA**: React, TypeScript, and Tailwind CSS Single-Page Application serving both the Guest Mode UI (simplified redaction view) and Authenticated Mode workspace UI.
   - **Browser Extensions (Planned)**: Chrome and Firefox Manifest V3 extensions reusing the same client-side TypeScript engine.

2. **Serverless Functions (In-Browser Guest Mode)**
   - **In-Browser Engine**: Dedicated client-side TypeScript engine running **100% in browser RAM** via Web Workers (**PDFium** + rules/dictionaries + self-served **ONNX NER** model), performing lightweight anonymisation and local `.dsw` export with zero server transmission or persistence.

3. **Proxy & Web Server (`edge-net`)**
   - **NGINX**: Single public entry point exposing `:80` / `:443`. In `prod`, terminates TLS 1.3, routes traffic to the Web Application, `/api`, and `/auth`, enforces the **25 MB** upload limit, and blocks `/auth/admin`. In `dev`, runs over HTTP alongside the **Vite Dev Server** for Hot Module Replacement (HMR).

4. **Identity & Access Management (IAM)**
   - **Keycloak**: Handles user registration, login, OIDC authentication, JWT issuance, and RBAC for authenticated users.

5. **Business Logic Layer (`backend-service`, Python 3.12 shared image)**
   - **Backend API (`FastAPI`)**:
     - *Ingestion (Upload & Dispatch)*: Validates Keycloak JWTs (JWKS), MIME type, SHA-256 fingerprint, and ≤ 25 MB limit, routes by format, encrypts the original file with the workspace DEK (`MASTER_KEK` via Docker Secret) into SeaweedFS S3, creates the job metadata row in PostgreSQL, and enqueues `job_id` into RabbitMQ.
     - *Workspaces & Delivery*: Handles **opening existing workspaces** (loading workspace metadata, documents, entities, and audit logs from PostgreSQL and decrypting previews from SeaweedFS S3), interactive review overrides, selective token reversion, append-only audit logging, final sanitised delivery, and GDPR deletion (crypto-shredding + Keycloak Admin API).
   - **Message Broker (`RabbitMQ`)**: Decouples ingestion from heavy OCR/NLP processing; messages carry only `job_id` references (never raw document content).
   - **Processing Worker (`Celery`)**: Runs with `--concurrency=1` and `acks_late=True`, executing the four offline stages:
     1. *Ingestion (Extraction)*: Format parsers (`pdfplumber`, `pypdf`, `pdfminer.six`), text extraction + Tesseract OCR, and layout/coordinate extraction.
     2. *PII Detection*: NLP (`Presidio` + `spaCy` NER) and regex/dictionary detectors.
     3. *Anonymization*: Replacement, suppression, hashing, and reversible tokenization.
     4. *Save*: App-level AES-256-GCM envelope encryption, persisting metadata/entities/token vault in PostgreSQL 17 and sanitised files in SeaweedFS S3.

6. **Data Persistence & Security Layer (`internal-net`, `internal: true`)**
   - **PostgreSQL 17 (`docshield` DB)**: Stores workspaces, document metadata, wrapped per-workspace DEKs, encrypted token vaults, and audit logs.
   - **SeaweedFS S3**: Object storage with S3 authentication enabled, storing AES-256-GCM encrypted raw and anonymised documents.
   - **Docker Secrets (`MASTER_KEK`)**: Mounted exclusively into API and Worker containers to wrap/unwrap per-workspace DEKs.

### Authenticated Processing & Workspace Lifecycles

1. **Ingestion — Upload & Dispatch (Backend API)**: Authenticated upload (≤ 25 MB) via NGINX → `Validation` (JWT, MIME, SHA-256), `Format Routing`, and `Encrypt Original` into SeaweedFS S3 + job metadata row in PostgreSQL, then enqueues `job_id` into RabbitMQ.
2. **Ingestion — Extraction (Processing Worker)**: Consumes `job_id` (`acks_late`), decrypts the raw file in memory, and runs `Format Parsers`, `Text Extraction & OCR`, and `Layout & Coordinates` extraction.
3. **PII Detection & Anonymization (Processing Worker)**: Runs `NLP` (Presidio / spaCy) + `Regex & Dictionaries`, then applies `Replacement`, `Suppression`, `Hashing`, or `Tokenization`.
4. **Save (Processing Worker)**: Runs `Envelope Encryption` (workspace DEK wrapped with `MASTER_KEK`), persists metadata, detected entities, and encrypted token vault entries in PostgreSQL 17, and stores the encrypted sanitised output in SeaweedFS S3.
5. **Open Workspace, Review & Delivery (Backend API)**: Synchronously handles opening saved workspaces (loading PostgreSQL state + decrypting SeaweedFS previews), interactive review overrides, selective token reversion, audit logging, and final sanitised delivery without passing through RabbitMQ/Celery.
