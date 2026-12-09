---
id: rgpd
title: "RGPD - Data Protection & Privacy Policy"
displayed_sidebar: null
---

:::info[Milestone 4 — Current Version]
This document updates the **[Milestone 3 Data Protection & Privacy Policy](/docs/documentation/m3/data-protection)** for the Transition phase.
:::

## Changelog from Milestone 3

- **Refocused scope on the live in-browser MS4 application:** Documented client-side processing via **PDFium**, rules with check-digit validation, dictionaries, and the self-served **`bardsai/eu-pii-anonimization-multilang`** ONNX NER model running in isolated browser Web Workers.
- **Documented local workspace & PDF redaction security:** Detailed **`.dsw`** compression + **AES-256-GCM** encryption with **PBKDF2-SHA-256 (600,000 iterations)**, optional unprotected `.dsw.json`, **HMAC-SHA-256** session hashing, and pixel-redrawn PDF redaction (stripping metadata, links, attachments, and hidden layers).
- **Added GDPR legal basis & third-party disclosures:** Explicitly mapped GDPR Article 6 legal bases, Google Fonts IP disclosure, and updated diagrams (`rgpd_data_purpose.png`, `rgpd_security_measures.png`).

---

This document describes which personal data DocShield handles, why, where it is kept and for how long, how sensitive information in documents is anonymised, how users keep control of their data, and which security measures protect it, in line with the General Data Protection Regulation (GDPR / RGPD, Regulation (EU) 2016/679).

> **Scope:** this policy covers the current version of DocShield, in which documents are processed entirely in your browser. The planned server-side features described in the **[Architecture](/docs/documentation/m4/architecture)** and **[Deployment Diagram](/docs/documentation/m4/deployment-diagram)** documentation (such as storing documents in encrypted workspaces) are not yet available, and this policy will be updated before they are introduced.

---

## Data Collected and Purpose

DocShield works on three kinds of data: the **account data** needed to sign in, the **content of the documents you open**, which stays on your device, and the **minimum technical data** any website receives when it is visited.

<div style={{ textAlign: 'center', margin: '2rem 0' }}>
  <img src={require('@site/static/milestones_imgs/m3/rgpd_data_purpose.png').default} alt="Data collected and purpose" style={{ maxWidth: '100%', width: '860px', borderRadius: '10px', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
</div>

### Account Data

Sign-in is not yet open in the app, so this data is only collected once it is.

| Data | Where it is kept | Purpose | How long |
|---|---|---|---|
| Name, e-mail and password | DocShield's account server (the password is stored only as a hash) | Authentication | Until you delete the account |

### Data on Your Device

| Data | Where it is kept | Purpose | How long |
|---|---|---|---|
| Documents you open (PDF, TXT) | Your browser's memory | Detection, review and anonymisation | Until the tab is closed |
| Detected entities, review decisions, blacked-out areas, settings | Your browser's memory (session storage) | Keep your work through a page refresh | Until the tab is closed |
| Saved workspace (.dsw file) | Wherever you save it on your device | Resume your work later | As long as you keep the file |
| Anonymised documents you download | Wherever you save them | The output you share | As long as you keep them |
| Theme preference (light/dark) | Your browser (local storage) | Remember how the app looks | Until you clear the browser's data |
| AI model and PDF engine files | Your browser's cache | Avoid downloading ~320 MB again | Until you clear the cache. They contain no personal data |

### Data Reaching Servers

| Data | Who receives it | Purpose |
|---|---|---|
| IP address, date and time, requested page, browser type (access logs) | DocShield's web server | Security and abuse detection |
| IP address and browser type | Google Fonts, when the page loads its typefaces | Deliver the fonts |

---

## Anonymisation and Pseudonymisation

### 1. Detection

Personal data is found **in your browser** by combining three complementary techniques:

- **Rules with check-digit validation:** structured identifiers (tax and identity numbers, IBAN, payment cards, e-mails, phone numbers, postal codes and addresses).
- **Dictionaries:** lists of first names, surnames and organisations.
- **AI model (NER):** [bardsai/eu-pii-anonimization-multilang](https://huggingface.co/bardsai/eu-pii-anonimization-multilang) finds the names of persons and organisations. It is served by DocShield itself and runs in a separate background worker in your browser, without contacting any other site. If it cannot run, detection falls back to the rules and dictionaries and the app says so.

### 2. Treatment

You choose how the detected entities are protected:

- **Suppression:** the value is replaced by blocks of the same length (█████).
- **Token replacement:** the value is replaced by a token naming its type, or by text you choose.
- **Hashing:** the value is replaced by a code computed with a keyed hash (**HMAC-SHA-256**) and a random secret that never leaves your browser session. The same value gets the same code inside a document, but without the secret the code cannot be reversed by trying every possible value (for example, every tax number).

You can also protect any text that was missed by selecting it, and choose which images to show: images are blacked out by default.

### 3. The Anonymised PDF

Each page is redrawn as an image, with the protected content painted over in the pixels and the replacements written on top. **Nothing of the original file is copied**: metadata, links, attachments and hidden layers cannot come along, and what is painted over cannot be recovered from the output.

### 4. Review

- **Side by side:** you see the original and the protected version together before anything is downloaded.
- **Anonymised or pseudonymised?** Under the GDPR, data is only anonymous when no one can reasonably re-identify the person. Suppression and the redrawn PDF remove the original values. Hashing and consistent tokens can still allow linking, and a saved workspace keeps the original documents, so treat both as **pseudonymised** personal data and protect them accordingly.
- **Limits:** automatic detection is not 100% accurate. Scanned PDFs (there is no OCR), text drawn as shapes and text inside images left visible are not detected. **Always review the result before sharing it.**

---

## The Right to Be Forgotten

| # | Action | What happens |
|---|---|---|
| 01 | **Close a document or the tab** | Closing a document removes it from the workspace. Closing the tab erases every document, entity and decision from the browser's memory. |
| 02 | **Delete a saved workspace** | Delete the saved workspace file (.dsw) from your device. DocShield has no copy of it. |
| 03 | **Clear the browser's data** | Removes the theme preference and the cached AI model and PDF engine files. |
| 04 | **Delete your account** | Removes your name, e-mail and password. |
| 05 | **Server access logs** | Kept only for a limited period for security, then deleted automatically. You may ask for access to, or erasure of, the entries about your IP address. |

You also have the rights of **access, rectification, restriction, objection and portability** (Articles 15 to 22 GDPR) over any personal data DocShield holds about you, which you can exercise by contacting the DocShield team, and the right to lodge a complaint with the Portuguese supervisory authority, the **Comissão Nacional de Proteção de Dados ([CNPD](https://www.cnpd.pt))**.

---

## Roles and Legal Basis

- **Your documents:** DocShield never receives them, so it is neither controller nor processor of their content. You, or the organisation you work for, remain the **controller** of the personal data in the documents you anonymise.
- **Account data:** DocShield is the controller. The legal basis is the **performance of the contract** you accept when you create an account (Article 6(1)(b) GDPR): without it DocShield cannot sign you in.
- **Server access logs:** DocShield is the controller. The legal basis is its **legitimate interest** in keeping the service secure (Article 6(1)(f) GDPR).

---

## Privacy Policy: Sharing with Third Parties

**Short answer:** the content of your documents is never shared with anyone, because it is never sent anywhere, and your account data stays on DocShield's own servers.

| Principle | Commitment |
|---|---|
| **Processed on your device** | Text extraction (PDFium), detection (rules, dictionaries and the AI model) and the anonymised PDF all run in your browser. No document is sent to DocShield, to an external API or to an LLM. |
| **Account data kept in-house** | Your name and e-mail are handled by Keycloak, hosted by DocShield itself. They are not passed to any third party. |
| **Self-served** | The AI model, its runtime and the PDF engine are delivered by DocShield's own server; the app does not download them from other sites. |
| **Zero tracking** | No analytics, no advertising, no tracking cookies. No data is sold or used for marketing. |
| **No model training** | Your documents and outputs are never used to train models: DocShield never has them. |
| **Third parties** | Only Google Fonts receives your IP address, when the page loads its typefaces. |
| **Only when legally required** | Server logs are disclosed only if the law requires it. |
| **Your own sharing** | What you do with the anonymised output or your saved workspace (for example, sending it to an LLM or a colleague) is your responsibility. |

---

## Security Measures to Protect Data

Security is applied at every step of the document's life, all of them on your device:

<div style={{ textAlign: 'center', margin: '2rem 0' }}>
  <img src={require('@site/static/milestones_imgs/m3/rgpd_security_measures.png').default} alt="Security measures to protect data" style={{ maxWidth: '100%', width: '860px', borderRadius: '10px', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
</div>

1. **Open:** the file is read locally; password-protected, damaged and scanned PDFs are refused.
2. **Detect:** detection and PDF handling run in isolated background workers of the browser.
3. **Review:** only you see the document, and nothing is kept once the tab is closed.
4. **Save:** the workspace is encrypted with your password before it leaves the app.

### Encryption

- **In transit:** the application, the sign-in and all account data travel over HTTPS (TLS).
- **Saved workspace (.dsw):** compressed and encrypted with **AES-256-GCM**, under a key derived from your password with **PBKDF2-SHA-256 (600 000 iterations)**, a random 16-byte salt and a random 12-byte nonce per file. The file header is authenticated together with the content, and passwords must have at least 8 characters.
- **Forgotten passwords cannot be recovered:** DocShield never knows your password or keeps a copy of the key.
- **Unprotected workspace (.dsw.json):** available on request, but it holds the original documents in readable form, so store it as carefully as the originals.

### Access Control

- **Authentication:** sign-in is handled by **Keycloak** with **OAuth 2.0 and OpenID Connect**, which issues short-lived **JWT** sessions.
- **Passwords:** stored by Keycloak only as a salted, deliberately slow hash, never in plain text and never in DocShield's own database.
- **Isolation:** every request is checked against the session's account, so each user can only see and change their own account.
- **Your documents:** they never reach the server, so no one at DocShield, not even an administrator, can open them. A saved workspace can only be opened with its password.
- **Guests:** in the current version everyone uses DocShield as a guest. Guests can anonymise documents; the manual review tools (confirming or rejecting entities and blacking out areas) need an account and stay locked.
- **Server logs:** readable only by the DocShield team members who run the service.

### Data Protection by Design

- **No server-side storage** of documents, entities or decisions: data that is never collected cannot leak.
- **Short-lived session data:** it is erased when the tab closes, so documents do not stay behind on shared computers.
- **Redaction that cannot be undone:** the anonymised PDF is rebuilt from images, without copying the original file's text, metadata or attachments.
- **Minimisation:** only the account data needed to sign in, no analytics, and only the logs a web server needs.

### Integrity

- **Checksums:** every saved workspace carries a **SHA-256** checksum of its content. A wrong password, or a corrupted or altered encrypted file, is rejected on import. In the unprotected form the checksum detects corruption, but not deliberate changes.
- **Trusted model:** the AI model files are checked when installed, and the app refuses to load models from other sites.
- **Error handling:** if the AI model cannot run, detection carries on with the rules and dictionaries and the app warns you, instead of failing silently.
