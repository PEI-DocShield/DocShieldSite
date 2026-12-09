---
id: requirements
title: "Functional & Non-Functional Requirements"
displayed_sidebar: null
---

:::info[Milestone 4 — Current Version]
This document updates the **[Milestone 2 Requirements](/docs/documentation/m2/requirements)** for the Transition phase.
:::

> **Scope:** **Guest Mode** requirements (client-side PDF/TXT processing, local encrypted `.dsw` workspace export/import, zero server retention) are delivered in the **MS4 MVP**. **Authenticated Mode** requirements (Keycloak login, server-side multi-file workspaces, DOCX/OCR processing, selective token reversion, and server audit logs) are targeted for **MS4+**.

## Changelog from Milestone 2

- **Dropped cloud FaaS mandates:** Removed M2 `NFR03` / `NFR04` (AWS Lambda / Azure Functions) and replaced them with self-hosted Docker Compose deployment (`NFR03`) and asynchronous RabbitMQ + Celery worker isolation (`NFR04`).
- **Distinguished Guest Mode vs. Authenticated Mode** across `FR01–FR09` and `NFR07`: Guest Mode runs 100% client-side in browser RAM (PDF & TXT only) with a simplified review UI (manual review tools locked behind login) and no server-side vault; Authenticated Mode uses the backend async pipeline (configurable max file size, PDF/DOCX/TXT + OCR), manual mode bypass, full editing toolbox, multi-file workspaces, and reversible pseudonymization.
- **Updated security & workspace requirements:** Specified app-level AES-256-GCM envelope encryption via `MASTER_KEK` Docker Secrets (`NFR05`), single-host `internal-net` isolation (`NFR06`), optional local workspace password encryption (`FR13`), and worker retry/failure handling (`NFR08`).

---

## Functional Requirements

DocShield separates **Guest Mode** (100% client-side, lightweight, in-memory) from **Authenticated Mode** (self-hosted backend asynchronous pipeline with encrypted multi-file workspaces and reversible pseudonymization).

### 1. Document Ingestion and Processing Modes

- **FR01 (File Upload and Format Support)**: The system must allow users to load valid document formats through the web interface: **PDF and TXT** in Guest Mode (MS4 MVP; password-protected, damaged, and scanned PDFs are refused locally), and **PDF, DOCX, and TXT** (including scanned PDFs via OCR) in Authenticated Mode (MS4+). Authenticated backend uploads are subject to a **configurable max file size** per file and validated synchronously by `backend-api` (MIME type and SHA-256 fingerprint).
- **FR02 (Guest Mode — Client-Side In-Memory Processing)**: For unauthenticated guest users, lightweight PII detection and anonymization must execute **100% client-side in browser memory** (TypeScript engine) with zero server persistence. Documents are never transmitted to DocShield servers.
- **FR03 (Authenticated Mode — Automated Backend Pipeline)**: For authenticated users, **Backend API** must handle upload ingestion (validation, format routing, AES-256-GCM encryption of the original file into SeaweedFS S3, and enqueueing `job_id` in RabbitMQ), while **Processing Worker** (Celery) handles format parsing, text/OCR and layout extraction, PII detection (Presidio/spaCy/regex), anonymization (replacement, suppression, hashing, tokenization), and encrypted persistence in PostgreSQL and SeaweedFS S3.
- **FR04 (Manual Anonymization Bypass — Authenticated Mode)**: For authenticated users (MS4+), the system must allow bypassing automated detection and proceeding directly to manual redaction/review with the original document intact.

### 2. Review, Editing and Manual Masking

- **FR05 (Interactive Review Interface)**: The system must present a preview interface where users can inspect documents and review detected entities.
  - **Guest Mode**: Provides a simplified side-by-side review view where guests can inspect detections, select additional text to protect, and choose which images to show; manual review tools (confirming or rejecting entities, drawing blackout areas, and full editing) remain locked behind an account.
  - **Authenticated Mode**: Provides the full review and editing toolbox (confirming/rejecting entities, blackout areas, and direct text editing) across multi-file workspaces.
- **FR06 (Direct Text Editing and State Control — Authenticated Mode)**: Authenticated users must be able to edit text directly or manually alter the anonymization/masking state of specific words or phrases.
- **FR07 (Real-time Visual Updates)**: The user interface must update the visual representation of the document in real time to reflect manual edits and masking changes.

### 3. Reversibility (Authenticated Mode)

- **FR08 (Selective Data Reversion)**: Authenticated users must be able to select specific pseudonymized tokens and trigger a "Revert" action. (Guest mode does not maintain a server-side token vault.)
- **FR09 (Encrypted Token Validation)**: Upon a reversion request, `backend-api` must verify ownership, decrypt the workspace DEK using `MASTER_KEK`, query the encrypted token vault entry in PostgreSQL, and restore the original value exclusively at that point.

### 4. Authentication and Persistent Storage

- **FR10 (User Authentication)**: The system must provide secure login and registration via **Keycloak** (OIDC / PKCE with JWT validation and RBAC).
- **FR11 (Encrypted Workspace Persistence)**: Authenticated users must be able to save multi-file projects and token mappings as **Workspaces**, encrypted at rest using app-level AES-256-GCM envelope encryption (per-workspace DEKs).
- **FR12 (Dashboard Management)**: The system must provide a dashboard allowing authenticated users to list, manage, and delete saved workspaces and resume work across sessions.

### 5. Portability (Local Workspace Export / Import)

- **FR13 (Workspace Export)**: The system must allow users to export a portable local workspace file containing the current state, text, tokens, and edits (with optional user-supplied password encryption for local files).
- **FR14 (Workspace Import)**: The system must allow users to import a previously exported local workspace file to reconstruct the exact anonymization state and resume progress.

### 6. Audit Logging (Authenticated Mode)

- **FR15 (Activity Alteration Tracking)**: The system must automatically record an audit log entry detailing every alteration made within an authenticated workspace and the corresponding document it occurred in.
- **FR16 (Persistent Audit Log Viewing)**: The system must maintain persistent audit log entries in PostgreSQL and provide an interface for authenticated users to view the activity history of a selected workspace.

---

## Non-Functional Requirements

### 1. Performance, Deployment and Scalability

- **NFR01 (Response Time for NLP Processing)**: Text extraction and initial entity recognition should complete within an acceptable threshold (< 2 seconds per page on standard text documents) to ensure a smooth user experience.
- **NFR02 (Client-Side Responsiveness)**: Real-time UI updates during review, redaction, and guest-mode processing must render smoothly (under 100 ms for UI state updates) without blocking the browser.
- **NFR03 (Self-Hosted Containerized Deployment)**: The platform must deploy as a self-hosted Docker Compose stack with distinct `dev` (HTTP NGINX + Vite HMR) and `prod` (single NGINX serving `/dist` with TLS 1.3) environments, without reliance on proprietary cloud FaaS providers.
- **NFR04 (Asynchronous Processing Isolation)**: Heavy OCR and NLP workloads must be decoupled from HTTP ingestion via **RabbitMQ** (passing `job_id` references only) and **Celery** workers (`--concurrency=1`, `acks_late=True`) using **SeaweedFS S3** for encrypted object storage.

### 2. Security and Privacy

- **NFR05 (Data Confidentiality and Envelope Encryption)**: All authenticated workspaces, stored documents, and token vault entries must be encrypted using **app-level AES-256-GCM envelope encryption** with per-workspace DEKs wrapped by a `MASTER_KEK` injected via Docker Secrets, enabling cryptographic erasure (GDPR Right to Be Forgotten).
- **NFR06 (Secure Transmission and Network Isolation)**: All external traffic between the browser and the NGINX edge must be encrypted in transit using **HTTPS / TLS 1.3** in production. Internal persistence and worker services must be isolated on a Docker network configured with `internal: true` so they are never publicly reachable.
- **NFR07 (Zero-Retention Guest Execution)**: Guest-mode processing must execute strictly inside browser RAM with zero server-side document transmission or persistence.

### 3. Reliability and Integrity

- **NFR08 (Graceful Failure Handling)**: If a Celery worker or NLP/OCR pipeline fails, the task must be safely retried (`acks_late`) and, if it still fails, marked as failed without losing or corrupting workspace data, notifying the user with a clear error state.
- **NFR09 (File and Workspace Integrity)**: Uploaded files (within the configurable max file size) and exported/imported local workspace files must include **SHA-256** checksums or validation metadata so that corrupted or tampered files are safely rejected.
