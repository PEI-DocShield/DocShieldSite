---
id: deployment-diagram
title: "Deployment Diagram"
displayed_sidebar: null
---

import DeploymentDiagram from '@site/src/components/DeploymentDiagram';

:::info[Milestone 4 — Current Version]
This document updates the **[Milestone 2 Deployment Diagram](/docs/documentation/m2/deployment-diagram)** for the Transition phase.
:::

> **Scope:** The **MS4 MVP** runs the **Guest Mode** path (client-side browser + NGINX/Docker frontend container — selectable via the **`Guest Mode`** filter below). The **Authenticated Flow** containers (`keycloak`, `fastAPI`, `rabbitMQ`, `python + celery`, `postgreSQL 17`, `seaweedFS`, `Docker Secrets`) represent the **MS4+ target deployment**.

## Changelog from Milestone 2

- **Moved to self-hosted Docker Compose on the VM** (`dev` and `prod` profiles), replacing Apache Cloud Stack and the separate API Gateway.
- **Segmented Docker networking:** Introduced `edge-net` (only NGINX exposes `:80` / `:443`) and `internal-net` (`internal: true`, no public ports or outbound internet), removing unnecessary internal mTLS overhead on a single host.
- **Updated container stack:** Upgraded PostgreSQL 14 → **PostgreSQL 17** (`docshield` DB), replaced **MinIO** with **SeaweedFS S3** (S3 auth enabled), added **RabbitMQ** and **Celery** (`backend-worker`), and moved key management to **Docker Secrets (`MASTER_KEK`)**.
- **Client-side Guest Mode:** Replaced server-side `tmpfs` guest execution with 100% in-browser execution.
- **Added interactive SVG topology diagram** with flow filtering (`Full Stack`, `Guest Mode`, `Authenticated Flow`), hover arrow tracing, and fullscreen view.

---

## Current Deployment Topology (Self-Hosted Docker)

DocShield is deployed as a **self-hosted Docker Compose stack** supporting separate `dev` and `prod` environments on a single host, segmented into two Docker networks: **`edge-net`** (public entry via NGINX only) and **`internal-net`** (`internal: true`, no external internet or host port exposure).

<DeploymentDiagram />

---

## Infrastructure Specifications

### 1. Client Execution & Edge Layer (`edge-net`)
- **Production (`prod`)**: A single **NGINX** container terminates **HTTPS / TLS 1.3** on ports `:80` / `:443`, serves the compiled React `/dist` Single-Page Application (SPA), reverse-proxies `/api` to `backend-api` and `/auth` to `keycloak`, enforces a **configurable max file size**, and blocks `/auth/admin` from external access.
- **Development (`dev`)**: NGINX runs over HTTP and proxies `/` and HMR WebSockets to a **Vite** dev container.
- **Guest Mode Execution**: For unauthenticated guest users, PII detection and anonymization execute **100% client-side in browser RAM**. Documents never leave the user's device and are never transmitted to or stored on the Docker host.

### 2. Identity & Access Management (`keycloak`)
- **Container**: Keycloak IAM instance attached to `edge-net` and `internal-net`.
- **Protocol**: OAuth 2.0 and OpenID Connect (OIDC).
- **Responsibilities**: User registration, login, RBAC, and JWT session issuance for authenticated users.

### 3. Application & Processing Tier (`backend-service`)
Built from a shared **Python 3.12** container image split into two runtime roles:
- **`backend-api` (FastAPI)** *(attached to `edge-net` + `internal-net`)*: Verifies Keycloak JWTs (JWKS), handles upload ingestion (**Validation**, **Format Routing**, and **Encrypt Original** into SeaweedFS S3, within the configurable max file size), dispatches `job_id` to RabbitMQ, and serves **Workspaces & Delivery** (opening workspaces, interactive review, selective token reversion, audit logs, and sanitised downloads).
- **`backend-worker` (Celery)** *(attached to `internal-net` only)*: Runs with `--concurrency=1` and `acks_late=True`, consuming `job_id` references from RabbitMQ through the 4-stage offline pipeline (**1. Ingestion Extraction** with format parsers/OCR/layout → **2. PII Detection** with Presidio/spaCy/regex → **3. Anonymization** → **4. Save** encrypted output & metadata).

### 4. Message Broker (`rabbitmq`)
- **Container**: RabbitMQ on `internal-net`.
- **Responsibilities**: Asynchronous task queueing between `backend-api` and `backend-worker`; carries only `job_id` metadata (never raw document bytes).

### 5. Relational Database (`postgres:17`)
- **Container**: **PostgreSQL 17** container on `internal-net` hosting `docshield` (`app_user`) for workspaces, document metadata, wrapped per-workspace DEKs, encrypted token vault entries, and audit logs.

### 6. Object Storage (`seaweedfs`)
- **Container**: **SeaweedFS** S3-compatible object storage on `internal-net` with **S3 authentication enabled**.
- **Responsibilities**: Durable storage of AES-256-GCM encrypted raw uploaded files and processed sanitised outputs for authenticated workspaces.

---

## Security Boundaries & Encryption

- **Transit Encryption & Network Isolation**: Strict **HTTPS (TLS 1.3)** is enforced at the NGINX edge for all external traffic. Because all backend and persistence containers run on a single host inside a Docker network configured with `internal: true`, inter-container traffic is isolated from external networks without requiring internal mTLS overhead.
- **App-Level AES-256-GCM Envelope Encryption**: Each authenticated workspace has its own Data Encryption Key (DEK), wrapped using a **`MASTER_KEK`** provided exclusively to `backend-api` and `backend-worker` via **Docker Secrets** (or `.env` in `dev`). Wrapped DEKs are stored in PostgreSQL; destroying a workspace's DEK cryptographically shreds its stored documents and token vault entries (GDPR Right to Be Forgotten).
- **Zero-Retention Guest Mode**: Guest sessions execute entirely in browser memory (client-side TypeScript engine) with zero server-side processing or retention.
