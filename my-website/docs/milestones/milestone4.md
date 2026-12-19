---
id: milestone4
title: "Milestone 4: Transition"
displayed_sidebar: null
milestone_name: M4
order: 4
phases:
  - date: "4 november - 15 december"
    tasks:
      - "MVP - Frontend: Client-side processing"
      - "MVP - Frontend: Anonymization (Suppression, Tokenization & Hash)"
      - "MVP - Frontend: File formats PDF & TXT"
      - "MVP - Frontend: Optimized PII Detection"
      - "MVP - Frontend: Encrypted portable workspace"
      - "MVP - Frontend: Optimized interface for guest users"
      - "MVP - Browser extension"
      - "MVP - Deployment"
      - Presentation
---

import useBaseUrl from '@docusaurus/useBaseUrl';

<br/>

<div style={{ position: 'relative', width: '100%', height: '0', paddingTop: '56.2500%', paddingBottom: '0', boxShadow: '0 2px 8px 0 rgba(63,69,81,0.16)', marginTop: '1.6em', marginBottom: '0.9em', overflow: 'hidden', borderRadius: '8px', willChange: 'transform' }}>
  <iframe loading="lazy" style={{ position: 'absolute', width: '100%', height: '100%', top: '0', left: '0', border: 'none', padding: '0', margin: '0' }} src="https://www.canva.com/design/DAHc88D49Yk/WswRM_hSC1ogadwpo49zxA/view?embed" allowFullScreen={true} allow="fullscreen"></iframe>
</div>

## Overview

The fourth milestone (4 November - 15 December) was the transition from planning to a working MVP. During this milestone, the team:

- **Built the MVP 100% client-side**: documents are processed in the browser and never stored on a server.
- **Redesigned the frontend** with a more centralised feel, supporting **multiple documents (TXT, PDF)**.
- **Implemented automatic entity recognition** and three anonymisation techniques: **Suppression, Tokenization and Hashing**.
- **Added image anonymisation in PDF files** and an **encrypted portable workspace**.
- **Released a Firefox browser extension** for a more practical way to anonymise.
- **Deployed the MVP** and updated the Privacy Policy and Terms and Conditions to match the new processing model.

## State of the Art - Related Work

<img src={require('@site/static/milestones_imgs/m4/state_of_the_art.png').default} alt="State of the art - related work" />

## Work Organization

- **Git organization:** protected main branch; branches with structural names (`feat/...`, `fix/...`, `ui/...`).
- **CI:** in PRs and commits, the frontend has to build successfully before it can be merged.
- **Team management:** task tracking and periodic reporting on GitHub Projects; communication via WhatsApp and Discord.

## Persona

**Occasional User**

- Wants a quick way to anonymise documents;
- Uses the portable workspace file.

## MVP Architecture

<img src={require('@site/static/milestones_imgs/m4/mvp_architecture.png').default} alt="MVP architecture" />

## Deployment Diagram

<img src={require('@site/static/milestones_imgs/m4/deployment_diagram.png').default} alt="MS4 deployment diagram" />

## User Stories and Workflows

### US-01 - Automatic Document Anonymization

Automatic mode finds the sensitive data.

<video controls preload="metadata" style={{ width: '100%', borderRadius: '8px', marginBottom: '1em' }} src={useBaseUrl('/videos/m4/us01_automatic.mp4')} title="US-01 Automatic document anonymization"></video>

<img src={require('@site/static/milestones_imgs/m4/workflow_automatic.png').default} alt="Architecture workflow - automatic anonymization" />

### US-02 - Manual Document Anonymization

The user chooses Manual mode and selects what to protect.

<video controls preload="metadata" style={{ width: '100%', borderRadius: '8px', marginBottom: '1em' }} src={useBaseUrl('/videos/m4/us02_manual.mp4')} title="US-02 Manual document anonymization"></video>

<img src={require('@site/static/milestones_imgs/m4/workflow_manual.png').default} alt="Architecture workflow - manual anonymization" />

### US-07 - Export and Import of Portable Workspace

Pick up where you left off.

<video controls preload="metadata" style={{ width: '100%', borderRadius: '8px', marginBottom: '1em' }} src={useBaseUrl('/videos/m4/us07_workspace.mp4')} title="US-07 Portable workspace"></video>

<img src={require('@site/static/milestones_imgs/m4/workflow_export.png').default} alt="Architecture workflow - export workspace" />

<img src={require('@site/static/milestones_imgs/m4/workflow_import.png').default} alt="Architecture workflow - import workspace" />

## Frontend Evolution

From the first design and the Figma mockups...

<img src={require('@site/static/milestones_imgs/m4/figma_mockups.png').default} alt="Figma mockups" />

...to the MVP interface.

<img src={require('@site/static/milestones_imgs/m4/frontend.png').default} alt="MVP frontend" />

## Privacy Policy

The Privacy Policy was updated to reflect the new client-side processing flow (Open, Detect, Review, Save): files are read locally, detection runs in isolated browser workers, and only the user sees the original document.

<img src={require('@site/static/milestones_imgs/m4/privacy_policy.png').default} alt="Privacy policy - before and after" />

## Terms and Conditions

| | Before | After |
|---|---|---|
| **Uploaded Content** | Prohibition of illegal content, malware or IP violations | User is explicitly solely responsible for all uploaded content |
| **Processing Model** | No "Guest Mode", assumed standard account-based usage only | Serverless in browser, zero server storage, no recovery, lost on window close |
| **Term Updates** | No mention of notifying substantial changes | Substantial changes require 1 month advance notice on the dashboard |

## Web Extension

A more practical way to anonymise: the DocShield Firefox extension lets the user drop a document and anonymise it (Tokens, Suppression or Hash) directly from the browser.

<img src={require('@site/static/milestones_imgs/m4/web_extension.png').default} alt="Web extension" />

## Planned vs Done

| What was planned | What we did |
|---|---|
| Backend for MVP | MVP 100% client side |
| Persistent storage | Encrypted workspace **(new)** |
| Step by step for frontend | More centralised feeling for frontend |
| Support for multiple document types (TXT, PDF) | Support for multiple documents (TXT, PDF) |
| Automatic entity recognition | Automatic entity recognition |
| Suppression and Pseudonymisation | Suppression, Tokenization, Hashing **(new)** |
| | Image anonymisation in PDF files **(new)** |
| | Firefox extension **(new)** |

## Individual Difficulties

- **Bernardo Coelho:** migrating PII detection from Python to TypeScript and exploring new detection methods.
- **Eduardo Laranjeiro:** finding the best technologies and adapting when one needs to be changed.
- **Mª Inês Gonçalves:** slow process until reaching the final frontend.
- **João Silva:** learning to work with AI; understanding and modularising the architecture for deployment.
- **Tiago Vale:** adapting and compacting the existing web app logic to run inside a browser extension.

## Next Steps - Project Roadmap (MS4+)

<img src={require('@site/static/milestones_imgs/m4/roadmap.png').default} alt="Project roadmap MS4+" />

- **Expansion (Jan - Feb):** user guide; login and authentication (differentiation between logged-in and guest users, login pages); backend (business logic and databases); reverse anonymisation option.
- **Enhancement (Mar - Apr):** expand anonymisation to DOCX, images, CSV and XLSX; multilingual PII detection; optimisation; usability and stress tests.
- **Deployment (May - Jun):** final deployment; promotional video; marketing; Students@DETI.

## Try DocShield

The MVP is available at **[https://mednat.ieeta.pt:8971](https://mednat.ieeta.pt:8971)**.

> **Note:** the MVP is only accessible from the University of Aveiro network (eduroam).

## Updated Documentation

Documentation updated during Milestone 4 (each document includes a changelog and a direct link to its previous milestone version):

- **[Architecture](/docs/documentation/m4/architecture)** *(updated from M2)*
- **[Deployment Diagram](/docs/documentation/m4/deployment-diagram)** *(updated from M2)*
- **[Requirements](/docs/documentation/m4/requirements)** *(updated from M2)*
- **[Use Cases](/docs/documentation/m4/use-cases)** *(updated from M2)*
- **[RGPD - Data Protection & Privacy Policy](/docs/documentation/m4/rgpd)** *(updated from M3)*
- **[Licensing & Regulation](/docs/documentation/m4/licensing-regulation)** *(updated from M3)*
- **[Terms and Conditions](/docs/documentation/m4/terms-and-conditions)** *(updated from M3)*

## DocShield Wrapped 2026

A recap of the project so far: meetings, commits across all repositories and the team's highlights. Click the right side of the recap (or press →) to move forward and the left side (or ←) to go back.

<div style={{ position: 'relative', width: '100%', height: '0', paddingTop: '56.2500%', paddingBottom: '0', boxShadow: '0 2px 8px 0 rgba(63,69,81,0.16)', marginTop: '1.6em', marginBottom: '0.9em', overflow: 'hidden', borderRadius: '8px', willChange: 'transform' }}>
  <iframe loading="lazy" title="DocShield Wrapped 2026" style={{ position: 'absolute', width: '100%', height: '100%', top: '0', left: '0', border: 'none', padding: '0', margin: '0' }} src={useBaseUrl('/wrapped/')} allowFullScreen={true} allow="fullscreen"></iframe>
</div>

<a href={useBaseUrl('/wrapped/')} target="_blank" rel="noopener noreferrer">Open the Wrapped in a new tab</a>
