---
id: use-cases
title: "Use Cases"
displayed_sidebar: null
---

import useBaseUrl from '@docusaurus/useBaseUrl';

:::info[Milestone 4 — Current Version]
This document updates the **[Milestone 2 Use Cases](/docs/documentation/m2/use-cases)** for the Transition phase.
:::

> **Scope:** **Guest Mode** flows (client-side PDF/TXT anonymisation, local encrypted `.dsw` workspace export/import, Firefox extension) are delivered in the **MS4 MVP**. **Authenticated Mode** flows (Keycloak login, server-side multi-file workspaces, DOCX/OCR processing, selective reversibility, audit logs, and server-side GDPR deletion) are targeted for **MS4+**.

## Changelog from Milestone 2

- **Updated Personas:** Renamed *The Occasional User - Francisco* to **The Guest User - Francisco** (reflecting 100% client-side Guest Mode) and replaced *The Company's DPO Team Member - Beatriz* with **The Hospital Manager - Beatriz** (handling high volumes of sensitive patient files).
- **Aligned `UC01`–`UC08` with the layered architecture:** Split `UC01` into client-side Guest Mode (PDF/TXT) vs. async Authenticated Mode (configurable max file size, SeaweedFS S3, RabbitMQ, Celery OCR/Presidio/spaCy); restricted manual mode (`UC02`), low-confidence alert triage (`UC04`), and reversibility (`UC05`) to Authenticated Users; clarified guest vs. authenticated review tools in `UC03`; updated `UC07` to remove stale server `tmpfs` and document optional password encryption; added exception flows.
- **Added `UC09` and `UC10` & updated Use Case Diagram:** Documented **Download Anonymized Document** (`UC09`) and **Delete Document, Workspace, or Account — GDPR Right to Be Forgotten** (`UC10`), and replaced the M2 diagram with an updated M4 Use Case Diagram separating Guest Mode permissions from Authenticated Mode capabilities.

---

## Use Case Diagram

<div style={{ textAlign: 'center', margin: '2rem 0' }}>
  <img src={useBaseUrl('/milestones_imgs/use_case_diagram_m4.svg')} alt="DocShield Milestone 4 Use Case Diagram" style={{ maxWidth: '100%', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.12)' }} />
</div>

---

## Personas

### The Guest User - Francisco

Francisco is a university student who occasionally needs to anonymize personal documents—such as a financial breakdown, a lease agreement, or a personal report—before sharing them with colleagues, teachers, or external LLMs. He does not want to create an account or send his sensitive files to any server.

- **Motivation:** He wants a fast, zero-signup **Guest Mode** where lightweight anonymization runs **100% client-side in browser memory** with zero server retention, a clean simplified redaction view, and the option to export a portable local workspace file (optionally password-protected) if he needs to pause and resume later.

### The Hospital Manager - Beatriz

Beatriz is a hospital manager who handles large volumes of sensitive patient files every week—including clinical reports, discharge summaries, referrals, and scanned administrative documents—that must be shared safely for audits, research, or inter-departmental review without leaking patient PII.

- **Motivation:** She wants **Authenticated Mode** with secure Keycloak login, multi-file encrypted workspaces, heavy backend OCR and NER/Presidio processing for complex and scanned patient files, selective token reversion when preparing authorised reports, workspace audit logs for compliance traceability, and one-click GDPR erasure (crypto-shredding) once files are no longer needed.

---

## Detailed Use Case Specifications

### UC01: Automatic document anonymization

**As a** user, **I want to** load or upload a document, **so that** the system can automatically process, extract, and mask sensitive information.

- **Actor**: Guest User or Authenticated User
- **Pre-conditions**: The user has a valid document (**PDF or TXT** in client-side Guest Mode / MS4 MVP; **PDF, DOCX, or TXT** including scanned PDFs within the configurable max file size in Authenticated Mode / MS4+ when signed in via Keycloak).
- **Main Flow (Guest Mode — Client-Side)**:
  1. The guest selects a document via the web interface.
  2. The client-side TypeScript engine extracts text and runs lightweight PII detection **100% in browser RAM** (documents never leave the user's device).
  3. The engine applies the chosen masking method in memory without creating a server-side reversibility vault.
  4. The system presents the simplified guest review interface.
- **Main Flow (Authenticated Mode — Async Backend Pipeline)**:
  1. The authenticated user selects and uploads a file (within the configurable max file size) via NGINX (HTTPS / TLS 1.3) to **Backend API** (`FastAPI`).
  2. **Backend API** (*Ingestion — Upload & Dispatch*) validates the JWT (Keycloak JWKS), MIME type, and SHA-256 fingerprint, routes by format, encrypts the original file using the workspace DEK (AES-256-GCM envelope encryption) into **SeaweedFS S3**, records the job metadata in **PostgreSQL 17**, and enqueues a `job_id` in **RabbitMQ**.
  3. **Processing Worker** (`Celery`, `--concurrency=1`, `acks_late=True`) consumes the `job_id`, decrypts the raw file in memory, and runs *Ingestion (Extract)* (`Format Parsers`, `Text Extraction & OCR`, `Layout & Coordinates`) followed by *PII Detection* (`NLP` Presidio/spaCy + `Regex & Dictionaries`).
  4. The worker applies *Anonymization* (`Replacement`, `Suppression`, `Hashing`, or `Tokenization`) and *Save* (encrypting and storing the sanitised output in SeaweedFS S3, and persisting metadata, detected entities, and encrypted token vault entries in **PostgreSQL 17**).
  5. The web interface presents the processed document ready for interactive review.
- **Alternative / Exception Flows**:
  - *Password-protected, damaged, or scanned PDF (Guest Mode):* The browser engine refuses the file locally with a clear message (scanned PDFs require server-side OCR in Authenticated Mode / MS4+).
  - *File exceeds the configured max file size or unsupported MIME type (Authenticated):* NGINX / `backend-api` rejects the upload with a clear validation error without persisting data.
  - *Worker processing error (Authenticated):* Celery retries the task (`acks_late`), and if it still fails, marks the job as failed without corrupting workspace state and notifies the user.
- **Post-conditions**: The document is presented to the user ready to be reviewed and exported.

### UC02: Manual document anonymization

**As an** authenticated user, **I want to** load a document without running automated detection, **so that I** can manually choose exactly what is anonymized.

- **Actor**: Authenticated User *(Manual mode requires an account and is targeted for MS4+; guests use automatic anonymization in `UC01` and can select additional text to protect during review)*
- **Pre-conditions**: The user is authenticated via Keycloak and has a valid document (PDF, DOCX, or TXT within the configurable max file size).
- **Main Flow**:
  1. The authenticated user selects a document and chooses the **"Manual Anonymization"** option.
  2. The system **bypasses the automated NLP/regex detection step entirely** (aligned with `FR04`): `backend-api` validates, encrypts, and stores the document inside the user's workspace without dispatching an NLP detection job.
  3. The system routes the user straight to the review interface with the original document intact.
  4. The user manually selects specific words, phrases, or regions to redact/mask.
- **Post-conditions**: Only the user-selected spans are anonymized, ready for further review or export.

### UC03: Manual Post-Anonymization Review and Editing

**As a** user, **I want to** review and adjust the anonymized document, **so that I** can verify or refine the masked text before sharing.

- **Actor**: Guest User or Authenticated User
- **Pre-conditions**: The document has already gone through anonymization (`UC01`, or `UC02` in Authenticated Mode).
- **Main Flow**:
  1. The user navigates through the anonymized document in the web preview interface.
  2. Depending on the session mode:
     - *Guest Mode:* In the simplified side-by-side review view, the guest inspects detected entities, selects additional text to protect, and chooses which images to show. Manual review tools (confirming or rejecting entities, drawing blackout areas, and direct text editing) require an account and stay locked.
     - *Authenticated Mode:* Using the full review and editing toolbox, the user confirms or rejects entities, draws blackout areas, edits text directly, changes the masking state of specific spans, or triggers selective token reversion (`UC05`).
  3. The user interface updates the visual representation of the document in real time (< 100 ms).
- **Post-conditions**: The document reflects the manual review adjustments made by the user (and records an audit log entry in Authenticated Mode).

### UC04: Automatic Post-Anonymization Review and Editing

**As an** authenticated user, **I want** the system to highlight anonymized entities with a low confidence score, **so that I** can focus my verification on uncertain detections and save time.

- **Actor**: Authenticated User *(Confirming or rejecting flagged detections requires an account; guests cannot confirm or reject entities)*
- **Pre-conditions**: The document has been processed by automated detection (`UC01`).
- **Main Flow**:
  1. The system evaluates the confidence scores produced during entity detection (Presidio orchestration).
  2. Entities below the confidence threshold are flagged and surfaced to the user in the review interface.
  3. The user chooses to confirm or reject each alert, or inspect and modify that entity via manual review (`UC03`).
- **Post-conditions**: Uncertain detections have been verified or corrected by the user before export.

### UC05: Selective Data Reversibility

**As an** authenticated user, **I want to** selectively revert specific pseudonymized tokens back to their original values, **so that** only necessary details are unmasked in an authorised final document.

- **Actor**: Authenticated User *(Guest Mode has no server-side token vault and does not support token reversion)*
- **Pre-conditions**: The user is authenticated via Keycloak, and the document was processed with **pseudonymization** in an active workspace with an encrypted token vault.
- **Main Flow**:
  1. The authenticated user identifies a specific pseudonymized token (e.g., `[PERSON_01]`) that must be revealed.
  2. The user clicks the token and triggers the **"Revert"** action.
  3. `backend-api` verifies workspace ownership, unwraps the workspace DEK using `MASTER_KEK`, decrypts the corresponding entry in `Token_Vault_Entry` (PostgreSQL), and logs the action in `Audit_Log`.
  4. Only that selected occurrence/token is replaced with its original value; all other tokens remain protected.
- **Post-conditions**: The selected original value is restored exclusively at the requested point while the rest of the document remains protected.

### UC06: Document Management in Authenticated Mode

**As an** authenticated user, **I want to** log in and manage my documents inside encrypted workspaces, **so that I** can securely organize large volumes of files and resume work across sessions.

- **Actor**: Authenticated User
- **Pre-conditions**: The user has logged into the application via **Keycloak** (OIDC / PKCE).
- **Main Flow**:
  1. The user creates or opens a multi-file **Workspace** from their dashboard.
  2. Uploaded documents, sanitised outputs, detected entities, and token vault mappings are encrypted using the workspace's unique **AES-256-GCM Data Encryption Key (DEK)** (wrapped by `MASTER_KEK`).
  3. Encrypted files are stored in **SeaweedFS S3**, while workspace metadata, wrapped DEKs, entities, and encrypted token mappings are stored in **PostgreSQL 17** (`docshield` DB).
  4. In future sessions, the user opens a saved workspace from their dashboard; **Backend API** (*Workspaces & Delivery*) synchronously loads workspace metadata, documents, and entities from PostgreSQL and decrypts previews from SeaweedFS S3 using `MASTER_KEK` so the user can resume immediately.
- **Post-conditions**: Multi-file workspaces and their anonymization states are securely persisted and recoverable exclusively by the authenticated owner.

### UC07: Export and Import of Portable Workspace

**As a** user, **I want to** export and import a portable local workspace file, **so that I** can pause and resume progress locally on my own device without relying on server storage.

- **Actor**: Guest User or Authenticated User
- **Pre-conditions**: The user has an active document/workspace session.
- **Main Flow (Export)**:
  1. The user clicks **"Export Workspace"**.
  2. The user may optionally set a password to encrypt the exported local file (files exported without a password are not encrypted, and forgotten passwords cannot be recovered).
  3. The application packages the current state (original document, tokens, edits, and **SHA-256** integrity checksums) into a portable local file and downloads it to the user's device. *(In Guest Mode, all data remains purely client-side in browser RAM and is discarded when the tab is closed or reloaded.)*
- **Main Flow (Import)**:
  1. In a later session, the user selects a previously exported local workspace file from their device (providing the password if it was encrypted).
  2. The application verifies the file's SHA-256 checksum and structure and reconstructs the exact anonymization state.
- **Alternative / Exception Flows**:
  - *Corrupted/tampered file or wrong password:* The system rejects the import with a clear error message and prevents loading corrupted state.
- **Post-conditions**: The user resumes work seamlessly from their local workspace file.

### UC08: See audit log of a workspace

**As an** authenticated user, **I want to** view the activity audit log of a selected workspace, **so that I** can track every alteration made to documents for compliance and accountability.

- **Actor**: Authenticated User
- **Pre-conditions**: The user has an active workspace with processed or in-progress documents.
- **Main Flow**:
  1. Whenever the user uploads, anonymizes, edits, reverts tokens (`UC05`), or exports documents inside a workspace, `backend-api` generates an audit record detailing the alteration and target document.
  2. The system persists the record in the `Audit_Log` table in **PostgreSQL 17**.
  3. From the workspace dashboard, the user opens the Audit Log view to inspect the chronological history of actions.
- **Post-conditions**: The user can review the complete chronological audit trail for the selected workspace.

### UC09: Download Anonymized Document

**As a** user, **I want to** download the final reviewed and anonymized document, **so that I** can safely distribute it externally or analyze it with third-party tools such as LLMs.

- **Actor**: Guest User or Authenticated User
- **Pre-conditions**: The user has completed anonymization (`UC01` / `UC02`) and reviewed the output (`UC03` / `UC04`).
- **Main Flow**:
  1. The user clicks **"Export / Download"** and selects the output format (**PDF or TXT** in Guest Mode / MS4 MVP; **PDF, DOCX, or TXT** in Authenticated Mode / MS4+).
  2. *Guest Mode:* The browser renders and downloads the sanitised file directly from memory.
  3. *Authenticated Mode:* `backend-api` streams the decrypted sanitised output from SeaweedFS S3 (recording the export in `Audit_Log`) over HTTPS to the user's browser.
- **Post-conditions**: The user holds a sanitised output document free of the redacted sensitive data.

### UC10: Delete Document, Workspace, or Account (Right to Be Forgotten)

**As an** authenticated user, **I want to** permanently delete a document, an entire workspace, or my account, **so that** my personal and patient data is irreversibly erased in compliance with GDPR.

- **Actor**: Authenticated User *(Guest Mode stores nothing on DocShield servers, so no server-side deletion is needed)*
- **Pre-conditions**: The user is authenticated via Keycloak and owns the target document, workspace, or account.
- **Main Flow**:
  1. The user selects **"Delete"** on a document, workspace, or their account and confirms the action.
  2. For a **document or workspace**, `backend-api` removes the encrypted original and sanitised files from **SeaweedFS S3**, deletes the document metadata, detected entities, token vault entries, and associated audit log data from **PostgreSQL 17**, and destroys the workspace's wrapped **DEK** (cryptographically shredding any remaining ciphertext).
  3. For **account deletion**, the system deletes all of the user's workspaces as above, removes the `User` record from `docshield` DB, and deletes the user identity from **Keycloak** via the Admin API.
- **Post-conditions**: All targeted data is permanently removed and cryptographically unrecoverable.
