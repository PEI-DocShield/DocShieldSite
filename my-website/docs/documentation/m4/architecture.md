---
id: architecture
title: "Architecture"
displayed_sidebar: null
---

import useBaseUrl from '@docusaurus/useBaseUrl';

:::info[Milestone 4 — Current Version]
This document updates the **[Milestone 2 Architecture](/docs/documentation/m2/architecture)** for the Transition phase.
:::

> **Scope:** DocShield follows a two-stage delivery model aligned with our **[Project Calendar](/calendar)**:
> - **MS4 MVP (Current Release):** Runs **100% client-side** in the user's browser (zero server document storage, PDF/TXT support, local `.dsw` encrypted workspaces, and Firefox extension).
> - **MS4+ (Full Target Architecture):** Adds the **self-hosted Docker backend** (`Keycloak`, `Backend API`, `RabbitMQ`, `Processing Worker`, `PostgreSQL 17`, `SeaweedFS S3`, and `Docker Secrets`) for authenticated multi-file workspaces, heavy OCR/NER, and reversible pseudonymisation.

## Changelog from Milestone 2

- **Added MS4 Client-Side MVP Architecture (`mvp_architecture.png`):** Documented the live browser-only MVP (`React` + `Tailwind CSS`, `PDF-LIB` / `PDFium`, `STDNUM`, self-served Hugging Face ONNX NER, Browser Storage, encrypted `.dsw` local workspace, and Firefox Web Extension).
- **Consolidated MS4+ target into a layered, self-hosted Docker architecture (`architecture_layered.svg` + `backend_pipeline.svg`):** Replaced the M2 API Gateway / microservices layout with clear layer separation (Proxy & Web Server → Presentation → Serverless Functions → Business Logic → Data Persistence + IAM + Security & Key Management) and a zoomed-in **Business Logic Layer Internals** pipeline detailing split ingestion (`Backend API` validation/routing/raw encryption vs. `Processing Worker` extraction), PII Detection, Anonymization, Save, and synchronous `Workspaces & Delivery` (`Open Workspace`).
- **Updated technology stack (`state_of_art_v2.png`):** Upgraded Python 3.11 → **Python 3.12**, replaced **MinIO** (AGPLv3) with **SeaweedFS S3** (BSD, S3 auth enabled), standardized on **PostgreSQL 17** (`docshield` DB), and added **Docker Secrets (`MASTER_KEK`)** for app-level AES-256-GCM envelope encryption.

---

## MVP Architecture (MS4 — Current Client-Side Release)

The **MS4 MVP** runs entirely on the client side, so documents never leave the user's device:

<div style={{ textAlign: 'center', margin: '2rem 0' }}>
  <img src={require('@site/static/milestones_imgs/mvp_architecture.png').default} alt="MVP Architecture" style={{ maxWidth: '100%', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.18)' }} />
</div>

- **Web Application** *(React, Tailwind CSS, Docker)*: Upload/Download Document, Process Monitor, Tool Bar, Document History, Review Console (Side-by-Side), Import/Download Workspace.
- **Serverless / Client-Side Logic**:
  - **Ingestion** *(PDF-LIB, PDFium)*: Format Parsers, Text Extraction, Layout & Coordinates Extractor.
  - **PII Detection** *(Hugging Face ONNX NER, STDNUM)*: NLP (NER model), Regex & Dictionaries.
  - **Anonymization**: Replacement, Hashing, Suppression.
  - **Workspace**: Import, Export, Encryption/Decryption.
- **Browser Storage**: Session storage and Model Cache.
- **User Device**: Encrypted portable workspace file (`.dsw`).
- **Web Extension**: Firefox browser extension.

---

## Full Target Architecture (MS4+ — Layered Self-Hosted Docker Stack)

Planned for **MS4+**, DocShield extends the client-side MVP with a **layered, self-hosted Docker architecture** that keeps **Guest Mode** 100% in-browser while adding **Authenticated Mode** (asynchronous backend pipeline with encrypted persistence and reversible pseudonymisation).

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
   - **Web Application**: React, TypeScript, and Tailwind CSS Single-Page Application serving both the Guest Mode UI and Authenticated Mode workspace UI.
   - **Web Extension**: Firefox extension reusing the client-side engine.

2. **Serverless Functions (In-Browser Guest Mode — Live in MS4 MVP)**
   - **In-Browser Anonymiser**: Dedicated client-side TypeScript engine running **100% in browser RAM** via Web Workers (**PDF-LIB**, **PDFium**, **STDNUM** rules/dictionaries, and self-served **Hugging Face ONNX NER** model), performing lightweight anonymisation and local `.dsw` export with zero server transmission or persistence.

3. **Proxy & Web Server (`edge-net`)**
   - **Reverse Proxy (`NGINX`)**: Single public entry point exposing `:80` / `:443`. In `prod`, terminates TLS 1.3, routes traffic to the Web Application, `/api`, and `/auth`, enforces a **configurable max file size** upload limit, and blocks `/auth/admin`. In `dev`, runs over HTTP alongside the **Vite Dev Server** for Hot Module Replacement (HMR).

4. **Identity & Access Management (IAM — MS4+)**
   - **Identity Provider (`Keycloak`)**: Handles user registration, login, OIDC authentication, JWT issuance, and RBAC for authenticated users.

5. **Business Logic Layer (`backend-service`, Python 3.12 shared image — MS4+)**
   - **Backend API (`FastAPI`)**:
     - *Ingestion (Upload & Dispatch)*: Validates Keycloak JWTs (JWKS), MIME type, SHA-256 fingerprint, and configurable max file size, routes by format, encrypts the original file with the workspace DEK (`MASTER_KEK` via Docker Secret) into SeaweedFS S3, creates the job metadata row in PostgreSQL, and enqueues `job_id` into RabbitMQ.
     - *Workspaces & Delivery*: Handles **opening existing workspaces** (loading workspace metadata, documents, entities, and audit logs from PostgreSQL and decrypting previews from SeaweedFS S3), interactive review overrides, selective token reversion, append-only audit logging, final sanitised delivery, and GDPR deletion (crypto-shredding + Keycloak Admin API).
   - **Message Broker (`RabbitMQ`)**: Decouples ingestion from heavy OCR/NLP processing; messages carry only `job_id` references (never raw document content).
   - **Processing Worker (`Celery`)**: Runs with `--concurrency=1` and `acks_late=True`, executing the four offline stages:
     1. *Ingestion (Extraction)*: Format parsers (`pdfplumber`, `pypdf`, `pdfminer.six`), text extraction + Tesseract OCR, and layout/coordinate extraction.
     2. *PII Detection*: NLP (`Presidio` + `spaCy` NER) and regex/dictionary detectors.
     3. *Anonymization*: Replacement, suppression, hashing, and reversible tokenization.
     4. *Save*: App-level AES-256-GCM envelope encryption, persisting metadata/entities/token vault in PostgreSQL 17 and sanitised files in SeaweedFS S3.

6. **Data Persistence & Security Layer (`internal-net`, `internal: true` — MS4+)**
   - **Relational Database (`PostgreSQL 17`)**: Stores workspaces, document metadata, wrapped per-workspace DEKs, encrypted token vaults, and audit logs (`docshield` DB).
   - **Object Storage (`SeaweedFS S3`)**: Object storage with S3 authentication enabled, storing AES-256-GCM encrypted raw and anonymised documents.
   - **Key Management (`Docker Secrets — MASTER_KEK`)**: Mounted exclusively into API and Worker containers to wrap/unwrap per-workspace DEKs.

### Authenticated Processing & Workspace Lifecycles (MS4+)

1. **Ingestion — Upload & Dispatch (Backend API)**: Authenticated upload (within the configurable max file size) via NGINX → `Validation` (JWT, MIME, SHA-256), `Format Routing`, and `Encrypt Original` into SeaweedFS S3 + job metadata row in PostgreSQL, then enqueues `job_id` into RabbitMQ.
2. **Ingestion — Extraction (Processing Worker)**: Consumes `job_id` (`acks_late`), decrypts the raw file in memory, and runs `Format Parsers`, `Text Extraction & OCR`, and `Layout & Coordinates` extraction.
3. **PII Detection & Anonymization (Processing Worker)**: Runs `NLP` (Presidio / spaCy) + `Regex & Dictionaries`, then applies `Replacement`, `Suppression`, `Hashing`, or `Tokenization`.
4. **Save (Processing Worker)**: Runs `Envelope Encryption` (workspace DEK wrapped with `MASTER_KEK`), persists metadata, detected entities, and encrypted token vault entries in PostgreSQL 17, and stores the encrypted sanitised output in SeaweedFS S3.
5. **Open Workspace, Review & Delivery (Backend API)**: Synchronously handles opening saved workspaces (loading PostgreSQL state + decrypting SeaweedFS previews), interactive review overrides, selective token reversion, audit logging, and final sanitised delivery without passing through RabbitMQ/Celery.

---

## Technology Stack Overview

<div style={{ textAlign: 'center', margin: '2rem 0' }}>
  <img src={require('@site/static/milestones_imgs/state_of_art_v2.png').default} alt="Technology Stack Overview" style={{ maxWidth: '100%', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.18)' }} />
</div>
