---
id: architecture
title: "Architecture"
displayed_sidebar: null
---

## Current Architecture (Layered Self-Hosted Docker Stack)

DocShield uses a **layered, self-hosted Docker architecture** with a strict split between **Guest Mode** (100% client-side, in-memory) and **Authenticated Mode** (asynchronous backend pipeline with encrypted persistence).

```mermaid
flowchart TB
    subgraph Client ["Client Machine (Browser — Untrusted Network)"]
        direction LR
        EXT["Browser Extension (Future)<br/>Manifest V3 Popup"] --> SPA["Web App (React / TS)<br/>+ Lightweight Guest Engine<br/>(in-memory · no server persistence)"]
    end

    subgraph Host ["Self-Hosted Docker Host"]
        subgraph EdgeNet ["edge-net (Only NGINX exposes :80 / :443)"]
            direction LR
            RP["NGINX Reverse Proxy<br/>prod: TLS 1.3 + /dist + proxy<br/>dev: HTTP · ≤25 MB · blocks /auth/admin"]
            Vite["Vite Dev Server<br/>(dev only · HMR)"]
        end

        subgraph Bridge ["Boundary Services (edge-net + internal-net)"]
            direction LR
            IDP["Keycloak (IdP)<br/>OIDC / PKCE · RBAC"]
            API["backend-api (FastAPI)<br/>Auth · Ingestion ≤25 MB<br/>Envelope Crypto · Review · Audit"]
        end

        subgraph InternalNet ["internal-net (internal: true — No Public Access)"]
            direction TB
            MQ["RabbitMQ + DLQ<br/>(job_id only)"]
            Worker["backend-worker (Celery)<br/>--concurrency=1 · acks_late<br/>OCR · Presidio / spaCy"]
            PG[("PostgreSQL 17 (1 container)<br/>db1: keycloak · db2: docshield")]
            S3[("SeaweedFS S3<br/>(auth enabled)<br/>Encrypted Docs")]
        end

        Secrets[("Docker Secrets / .env<br/>MASTER_KEK → API & Worker only")]
    end

    Client <-->|"HTTPS (prod) / HTTP (dev)"| RP
    RP -.->|"dev: / + HMR"| Vite
    RP -->|"/auth"| IDP
    RP -->|"/api"| API

    API <-->|"JWKS / Admin"| IDP
    IDP <--> PG
    API <--> PG
    API <--> S3
    API -->|"enqueue job_id"| MQ
    MQ -->|"consume"| Worker
    Worker <--> PG
    Worker <--> S3

    Secrets -.-> API
    Secrets -.-> Worker
```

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

---

## Previous Milestones

### Milestone 2

<details>
<summary>View Milestone 2 Architecture (superseded by Iteration 4 layered Docker architecture)</summary>

#### High Level Architecture

<div style={{ textAlign: 'center', margin: '2rem 0' }}>
  <img src={require('@site/static/milestones_imgs/high_level_architecture.png').default} alt="High Level Architecture" style={{ maxWidth: '100%', borderRadius: '10px', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
</div>

Visualizes the end-to-end data processing flowchart mapping ingestion, tokenization, user review, and export life cycle:
1. **Ingestion & Validation**: File upload, MIME type verification, SHA-256 fingerprinting.
2. **Text & Coordinate Extraction**: Parsing document layout for PDF, DOCX, and TXT.
3. **Semantic Entity Detection**: Discovering PII (names, dates, tax IDs, contact details).
4. **Anonymization & Vault Mapping**: Replacing sensitive items with tokens and storing encrypted payloads.
5. **Interactive Review**: Real-time user verification, manual overrides, and selective reversion.
6. **Certified Export**: Generating sanitised documents ready for public distribution or LLM analysis.

---

#### System Architecture

<div style={{ textAlign: 'center', margin: '2rem 0' }}>
  <img src={require('@site/static/milestones_imgs/architecture.png').default} alt="System Architecture" style={{ maxWidth: '100%', borderRadius: '10px', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
</div>

The DocShield Conceptual Architecture illustrates the boundary between client-side rendering and isolated backend processing. Documents enter through the Web Client, are routed via an API Gateway, and are split between an ephemeral NLP Detection Engine and a durable encrypted vault.

---

#### State of the Art

<div style={{ textAlign: 'center', margin: '2rem 0' }}>
  <img src={require('@site/static/milestones_imgs/state_of_art.png').default} alt="State of the Art" style={{ maxWidth: '100%', borderRadius: '10px', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
</div>

---

#### Architecture (with technologies)

<div style={{ textAlign: 'center', margin: '2rem 0' }}>
  <img src={require('@site/static/milestones_imgs/architecture_tec.png').default} alt="Architecture with technologies" style={{ maxWidth: '100%', borderRadius: '10px', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
</div>

The technological architecture details the production stack:
- **Frontend**: React, TypeScript, Tailwind CSS
- **Backend**: FastAPI (Python 3.11) with asynchronous workers for request routing and orchestration.
- **NLP Detection Engine**: Spacy / Presidio ensemble for named entity recognition (NER), regex rules, and coordinate mapping.
- **Identity Provider**: Keycloak for authentication.
- **Object Storage**: MinIO for encrypted document storage.
- **Relational Database**: PostgreSQL for workspace metadata, token vaults, and audit logs.

</details>
