---
id: deployment-diagram
title: "Deployment Diagram"
displayed_sidebar: null
---

## Current Deployment Topology (Self-Hosted Docker)

DocShield is deployed as a **self-hosted Docker Compose stack** supporting separate `dev` and `prod` environments on a single host, segmented into two Docker networks: **`edge-net`** (public entry via NGINX only) and **`internal-net`** (`internal: true`, no external internet or host port exposure).

```mermaid
flowchart TB
    subgraph Browser ["Client Device (Browser)"]
        SPA["React / TypeScript SPA<br/>+ Client-Side Guest Engine (RAM only)"]
    end

    subgraph DockerHost ["Self-Hosted Docker Host"]
        subgraph EdgeNet ["Docker Network: edge-net"]
            NGINX["nginx<br/>Ports: :80, :443 (only exposed ports)<br/>prod: TLS 1.3 + /dist + proxy (≤25 MB)<br/>dev: HTTP + proxy"]
            Vite["vite-dev (dev only)<br/>HMR Dev Server"]
        end

        subgraph Boundary ["Dual-Homed Services (edge-net + internal-net)"]
            Keycloak["keycloak<br/>OIDC / PKCE · RBAC"]
            API["backend-api (FastAPI · Python 3.12)<br/>Auth · Ingestion ≤25 MB · Crypto · Review"]
        end

        subgraph InternalNet ["Docker Network: internal-net (internal: true)"]
            RabbitMQ["rabbitmq<br/>AMQP + Dead-Letter Queue (job_id only)"]
            Worker["backend-worker (Celery · Python 3.12)<br/>--concurrency=1 · acks_late=True<br/>OCR + Presidio/spaCy baked in"]
            Postgres[("postgres:17<br/>db1: keycloak (kc_user)<br/>db2: docshield (app_user)")]
            SeaweedFS[("seaweedfs (S3 API)<br/>S3 Auth Enabled · Encrypted Docs")]
        end

        Secret[("Docker Secret / .env<br/>MASTER_KEK (API & Worker only)")]
    end

    SPA <-->|"HTTPS (TLS 1.3) in prod / HTTP in dev"| NGINX
    NGINX -.->|"dev only"| Vite
    NGINX -->|"/auth (blocks /auth/admin in prod)"| Keycloak
    NGINX -->|"/api"| API

    API <--> Keycloak
    Keycloak <--> Postgres
    API <--> Postgres
    API <--> SeaweedFS
    API -->|"job_id"| RabbitMQ
    RabbitMQ --> Worker
    Worker <--> Postgres
    Worker <--> SeaweedFS

    Secret -.-> API
    Secret -.-> Worker
```

---

## Infrastructure Specifications

### 1. Client Execution & Edge Layer (`edge-net`)
- **Production (`prod`)**: A single **NGINX** container terminates **HTTPS / TLS 1.3** on ports `:80` / `:443`, serves the compiled React `/dist` Single-Page Application (SPA), reverse-proxies `/api` to `backend-api` and `/auth` to `keycloak`, enforces a **25 MB** maximum upload size, and blocks `/auth/admin` from external access.
- **Development (`dev`)**: NGINX runs over HTTP and proxies `/` and HMR WebSockets to a **Vite** dev container.
- **Guest Mode Execution**: For unauthenticated guest users, PII detection and anonymization execute **100% client-side in browser RAM**. Documents never leave the user's device and are never transmitted to or stored on the Docker host.

### 2. Identity & Access Management (`keycloak`)
- **Container**: Keycloak IAM instance attached to `edge-net` and `internal-net`.
- **Protocol**: OAuth 2.0 and OpenID Connect (OIDC) with PKCE.
- **Responsibilities**: User registration, login, RBAC, and JWT session issuance for authenticated users.

### 3. Application & Processing Tier (`backend-service`)
Built from a shared **Python 3.12** container image split into two runtime roles:
- **`backend-api` (FastAPI)** *(attached to `edge-net` + `internal-net`)*: Verifies Keycloak JWTs (JWKS), handles synchronous ingestion (≤ 25 MB, without custom pre-encryption compression), performs app-level AES-256-GCM envelope encryption, enqueues jobs, and serves workspace review, selective reversion, and audit endpoints.
- **`backend-worker` (Celery)** *(attached to `internal-net` only)*: Runs with `--concurrency=1` and `acks_late=True`, consuming `job_id` references from RabbitMQ. OCR (Tesseract), PDF/DOCX extractors (`pdfplumber`, `pypdf`, `pdfminer.six`), and NLP/NER models (Presidio, spaCy) are baked into the image.

### 4. Message Broker (`rabbitmq`)
- **Container**: RabbitMQ on `internal-net` with a configured **Dead-Letter Queue (DLQ)** for failed jobs.
- **Responsibilities**: Asynchronous task queueing between `backend-api` and `backend-worker`; carries only `job_id` metadata (never raw document bytes).

### 5. Relational Database (`postgres:17`)
- **Container**: Single **PostgreSQL 17** container on `internal-net` hosting two logically isolated databases with separate credentials:
  - `keycloak` (`kc_user`): Keycloak realm, users, and sessions.
  - `docshield` (`app_user`): Workspaces, document metadata, wrapped per-workspace DEKs, encrypted token vault entries, and audit logs.

### 6. Object Storage (`seaweedfs`)
- **Container**: **SeaweedFS** S3-compatible object storage on `internal-net` with **S3 authentication enabled**.
- **Responsibilities**: Durable storage of AES-256-GCM encrypted raw uploaded files and processed sanitised outputs for authenticated workspaces.

---

## Security Boundaries & Encryption

- **Transit Encryption & Network Isolation**: Strict **HTTPS (TLS 1.3)** is enforced at the NGINX edge for all external traffic. Because all backend and persistence containers run on a single host inside a Docker network configured with `internal: true`, inter-container traffic is isolated from external networks without requiring internal mTLS overhead.
- **App-Level AES-256-GCM Envelope Encryption**: Each authenticated workspace has its own Data Encryption Key (DEK), wrapped using a **`MASTER_KEK`** provided exclusively to `backend-api` and `backend-worker` via **Docker Secrets** (or `.env` in `dev`). Wrapped DEKs are stored in PostgreSQL; destroying a workspace's DEK cryptographically shreds its stored documents and token vault entries (GDPR Right to Be Forgotten).
- **Zero-Retention Guest Mode**: Guest sessions execute entirely in browser memory (client-side TypeScript engine) with zero server-side processing or retention.

---

## Previous Milestones

### Milestone 2

<details>
<summary>View Milestone 2 Deployment Diagram (superseded by self-hosted Docker topology)</summary>

<div style={{ textAlign: 'center', margin: '2rem 0' }}>
  <img src={require('@site/static/milestones_imgs/deployment.png').default} alt="Deployment Diagram" style={{ maxWidth: '100%', borderRadius: '10px', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
</div>

---

#### Infrastructure Specifications

##### 1. Web Tier (Client Application)
- **Host**: Served via CDN / NGINX reverse proxy with HTTPS/TLS 1.3 enforcement.
- **Client**: Single-Page Application (SPA) executed directly inside the user's web browser.
- **Responsibilities**: Interactive document rendering, client-side preview manipulation, local workspace file generation, and HTTPS communication with the API Gateway.

##### 2. Application Tier (FastAPI Backend)
- **Container**: FastAPI application container running on Apache Cloud Stack
- **Responsibilities**: Request authentication verification, document ingestion parsing, orchestration with the NLP service, tokenization execution, and reversibility handling.

##### 3. Identity and Access Management (Keycloak)
- **Container**: Keycloak IAM instance.
- **Protocol**: OAuth2 and OpenID Connect (OIDC).
- **Responsibilities**: User registration, login, password management, and JSON Web Token (JWT) session issuance.

##### 4. Data Persistence Tier (PostgreSQL)
- **Node**: PostgreSQL 14 relational database instance with volume encryption.
- **Responsibilities**: Storing user workspace records, document metadata, audit logs, and encrypted token vault entries.

##### 5. Object Storage (MinIO)
- **Cluster**: MinIO cluster configured with bucket-level encryption (SSE-S3 / SSE-KMS).
- **Responsibilities**: Secure storage of raw uploaded files and processed sanitized output files.

---

#### Security Boundaries & Encryption

- **Transit Encryption**: Strict HTTPS with TLS 1.3 across all incoming external traffic and encrypted mutual-TLS on inter-container network calls.
- **At-Rest Envelope Encryption**: Workspace Data Encryption Keys (DEKs) are generated per workspace and encrypted with a Master Key residing in a Key Management Service (KMS).
- **Zero-Retention Mode**: When operating in guest mode, all document bytes exist exclusively in ephemeral RAM / tmpfs and are permanently purged upon download or session termination.

</details>
