---
id: requirements
title: "Functional & Non-Functional Requirements"
displayed_sidebar: null
---

## Current Functional Requirements

DocShield separates **Guest Mode** (100% client-side, lightweight, in-memory) from **Authenticated Mode** (self-hosted backend asynchronous pipeline with encrypted multi-file workspaces and reversible pseudonymization).

### 1. Document Ingestion and Processing Modes

- **FR01 (File Upload and Format Support)**: The system must allow users to load valid document formats (e.g., PDF, TXT, DOCX) through the web interface. Authenticated backend uploads are capped at **25 MB** per file and validated synchronously by `backend-api` (MIME type and SHA-256 fingerprint).
- **FR02 (Guest Mode — Client-Side In-Memory Processing)**: For unauthenticated guest users, lightweight PII detection and anonymization must execute **100% client-side in browser memory** (TypeScript engine) with zero server persistence. Documents are never transmitted to DocShield servers.
- **FR03 (Authenticated Mode — Automated Backend Pipeline)**: For authenticated users, `backend-api` must encrypt and store uploaded files in SeaweedFS S3, enqueue a `job_id` into RabbitMQ, and let `backend-worker` (Celery) extract text (including OCR when needed), run Presidio/spaCy/regex detection, apply the chosen anonymization or pseudonymization method, and persist the encrypted reversibility mapping in PostgreSQL.
- **FR04 (Manual Anonymization Bypass)**: The system must allow users to bypass automated detection and proceed directly to manual redaction/review with the original document intact.

### 2. Review, Editing and Manual Masking

- **FR05 (Interactive Review Interface)**: The system must present a preview interface where users can inspect documents and review detected entities.
  - **Guest Mode**: Provides a simplified review view without the full editing toolbox; guests can review results and add additional redactions before downloading.
  - **Authenticated Mode**: Provides the full review and editing toolbox across multi-file workspaces.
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

## Current Non-Functional Requirements

### 1. Performance, Deployment and Scalability

- **NFR01 (Response Time for NLP Processing)**: Text extraction and initial entity recognition should complete within an acceptable threshold (< 2 seconds per page on standard text documents) to ensure a smooth user experience.
- **NFR02 (Client-Side Responsiveness)**: Real-time UI updates during review, redaction, and guest-mode processing must render smoothly (under 100 ms for UI state updates) without blocking the browser.
- **NFR03 (Self-Hosted Containerized Deployment)**: The platform must deploy as a self-hosted Docker Compose stack with distinct `dev` (HTTP NGINX + Vite HMR) and `prod` (single NGINX serving `/dist` with TLS 1.3) environments, without reliance on proprietary cloud FaaS providers.
- **NFR04 (Asynchronous Processing Isolation)**: Heavy OCR and NLP workloads must be decoupled from HTTP ingestion via **RabbitMQ** (passing `job_id` references only, with a Dead-Letter Queue) and **Celery** workers (`--concurrency=1`, `acks_late=True`) using **SeaweedFS S3** for encrypted object storage.

### 2. Security and Privacy

- **NFR05 (Data Confidentiality and Envelope Encryption)**: All authenticated workspaces, stored documents, and token vault entries must be encrypted using **app-level AES-256-GCM envelope encryption** with per-workspace DEKs wrapped by a `MASTER_KEK` injected via Docker Secrets, enabling cryptographic erasure (GDPR Right to Be Forgotten).
- **NFR06 (Secure Transmission and Network Isolation)**: All external traffic between the browser and the NGINX edge must be encrypted in transit using **HTTPS / TLS 1.3** in production. Internal persistence and worker services must be isolated on a Docker network configured with `internal: true` so they are never publicly reachable.
- **NFR07 (Zero-Retention Guest Execution)**: Guest-mode processing must execute strictly inside browser RAM with zero server-side document transmission or persistence.

### 3. Reliability and Integrity

- **NFR08 (Graceful Failure Handling)**: If a Celery worker or NLP/OCR pipeline fails, the task must be safely retried or routed to the RabbitMQ Dead-Letter Queue without losing or corrupting workspace data, and the user must receive a clear error state.
- **NFR09 (File and Workspace Integrity)**: Uploaded files (≤ 25 MB) and exported/imported local workspace files must include **SHA-256** checksums or validation metadata so that corrupted or tampered files are safely rejected.

---

## Previous Milestones

### Milestone 2

<details>
<summary>View Milestone 2 Requirements (superseded — included cloud serverless NFR03/NFR04 and pre-split guest mode)</summary>

#### Functional Requirements

##### 1. Document Ingestion and Processing Modes

- **FR01 (File Upload and Format Support)**: The system must allow users to upload valid document formats (e.g., PDF, TXT, DOCX) through the web interface.
- **FR02 (Temporary Storage)**: The system must temporarily store uploaded documents during active processing sessions.
- **FR03 (Automated Anonymization Pipeline)**: For automated flows, the backend must extract raw text, send it to the NLP Detection Engine, receive detected sensitive entities, apply the chosen anonymization method, and generate the reversibility mapping.
- **FR04 (Manual Anonymization Bypass)**: The system must provide a "Manual Anonymization" option during upload that bypasses the automated NLP extraction step entirely, routing the user straight to the manual review page with the original document text intact.

##### 2. Review, Editing and Manual Masking

- **FR05 (Interactive Review Interface)**: The system must present a preview interface where users can navigate and inspect documents.
- **FR06 (Direct Text Editing and State Control)**: The system must allow users to click on text to edit it directly or manually alter the anonymization/masking state of specific words or phrases.
- **FR07 (Real-time Visual Updates)**: The user interface must update the visual representation of the document in real time to reflect manual edits and masking changes.

##### 3. Reversibility

- **FR08 (Selective Data Reversion)**: The system must allow users to select specific anonymized tokens and trigger a "Revert" action.
- **FR09 (Encrypted Token Validation)**: Upon a reversion request, the system must validate the request by querying the encrypted mapping corresponding to that specific token and replace it with the original value exclusively at that point.

##### 4. Authentication and Persistent Storage

- **FR10 (User Authentication)**: The system must provide a secure login mechanism for users to access authenticated features via Keycloak.
- **FR11 (Encrypted Database Persistence)**: The system must allow authenticated users to save their documents and token mappings as "Workspaces", encrypting the data prior to storage in the database associated with their account.
- **FR12 (Dashboard Management)**: The system must provide a user dashboard allowing authenticated users to list saved "Workspaces" and select one to resume working on it in future sessions.

##### 5. Portability (Workspace)

- **FR13 (Workspace Export)**: The system must allow users to download a portable project file ("Workspace") containing the current state, text, tokens, and edits, subsequently cleaning up associated temporary server data if applicable.
- **FR14 (Workspace Import)**: The system must allow users to upload/import a previously saved local workspace file to reconstruct the exact anonymization state and resume progress.

##### 6. Audit Logging

- **FR15 (Activity Alteration Tracking)**: The system must automatically record a log message detailing every alteration made within a workspace and the corresponding document it occurred in.
- **FR16 (Persistent Audit Log Viewing)**: The system must maintain persistent audit log messages and provide an interface for the user to view the activity history of a selected workspace.

---

#### Non-Functional Requirements

##### 1. Performance and Scalability

- **NFR01 (Response Time for NLP Processing)**: Text extraction and initial entity recognition should complete within an acceptable threshold (< 2 seconds per page) to ensure a smooth user experience.
- **NFR02 (Client-Side Responsiveness)**: Real-time UI updates during manual text editing must render instantaneously (under 100ms) without lagging the browser.
- **NFR03 (Serverless Scalability)**: The system must execute on a serverless architecture utilizing event-driven functions to scale automatically with demand.
- **NFR04 (Technology Stack Compliance)**: The backend must deploy on AWS Lambda or Azure Functions.
- **NFR05 (Operational Efficiency)**: Infrastructure must utilize object storage and queues to minimize operational management and cost.

##### 2. Security and Privacy

- **NFR06 (Data Confidentiality and Encryption)**: All user accounts and saved documents in the persistent database must be encrypted using robust cryptographic standards (AES-256-GCM envelope encryption).
- **NFR07 (Secure Transmission)**: All communications between the client web interface, the FastAPI Backend, and internal third-party NLP services must be encrypted in transit using HTTPS/TLS 1.3.

##### 3. Reliability and Availability

- **NFR08 (Graceful Failure Handling)**: If the internal NLP service fails or becomes unreachable, the FastAPI backend must handle the exception gracefully, notify the user with a clear error message, and prevent data corruption.
- **NFR09 (Workspace Integrity)**: Exported and imported local workspace files must include structural checksums (SHA-256) or validation metadata to ensure that corrupted or tampered files are safely rejected by the application.

</details>
