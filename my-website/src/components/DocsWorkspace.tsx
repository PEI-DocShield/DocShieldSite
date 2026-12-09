import React, { useState } from 'react';
import Link from '@docusaurus/Link';
import '../css/docs-workspace.css';

export interface FolderItem {
  id: string;
  name: string;
  link: string;
  badge: string;
  color: string;
  accentBg: string;
  description: string;
  itemCount: number;
  filesPreview: string[];
  iconType: 'use-case' | 'checklist' | 'layers' | 'server' | 'database' | 'wireframe' | 'shield' | 'scale' | 'document' | 'accessibility';
  updatedAt: string;
}

export const TRANSITION_FOLDERS: FolderItem[] = [
  {
    id: 'm4-architecture',
    name: 'Architecture',
    link: '/docs/documentation/m4/architecture',
    badge: 'Layered Docker Stack',
    color: '#25828e',
    accentBg: 'rgba(37, 130, 142, 0.12)',
    description: 'Layered self-hosted Docker architecture, Guest vs. Authenticated split, and tech stack.',
    itemCount: 5,
    filesPreview: ['MVP Architecture', 'Target Architecture', 'Business Logic'],
    iconType: 'layers',
    updatedAt: 'Updated Dec 2026',
  },
  {
    id: 'm4-deployment-diagram',
    name: 'Deployment Diagram',
    link: '/docs/documentation/m4/deployment-diagram',
    badge: 'Interactive Topology',
    color: '#25828e',
    accentBg: 'rgba(37, 130, 142, 0.12)',
    description: 'Interactive IEETA VM Docker Compose topology, network isolation, and envelope crypto.',
    itemCount: 3,
    filesPreview: ['Interactive SVG', 'Docker Networks', 'Changelog (M2)'],
    iconType: 'server',
    updatedAt: 'Updated Dec 2026',
  },
  {
    id: 'm4-requirements',
    name: 'Requirements',
    link: '/docs/documentation/m4/requirements',
    badge: '16 FRs • 9 NFRs',
    color: '#25828e',
    accentBg: 'rgba(37, 130, 142, 0.12)',
    description: 'Updated functional and non-functional requirements for Guest and Authenticated modes.',
    itemCount: 25,
    filesPreview: ['Guest vs Auth', 'Docker & Crypto', 'Changelog (M2)'],
    iconType: 'checklist',
    updatedAt: 'Updated Dec 2026',
  },
  {
    id: 'm4-use-cases',
    name: 'Use Cases',
    link: '/docs/documentation/m4/use-cases',
    badge: '10 Scenarios • 2 Personas',
    color: '#25828e',
    accentBg: 'rgba(37, 130, 142, 0.12)',
    description: 'Updated Guest User & Hospital Manager personas and UC01–UC10 interaction flows.',
    itemCount: 12,
    filesPreview: ['Updated Personas', 'UC01–UC10', 'Changelog (M2)'],
    iconType: 'use-case',
    updatedAt: 'Updated Dec 2026',
  },
  {
    id: 'm4-rgpd',
    name: 'RGPD',
    link: '/docs/documentation/m4/rgpd',
    badge: 'Privacy Policy • Security',
    color: '#25828e',
    accentBg: 'rgba(37, 130, 142, 0.12)',
    description: 'Data collected and purpose, in-browser anonymisation, Right to Be Forgotten, legal basis and security measures.',
    itemCount: 6,
    filesPreview: ['Data & Purpose', 'Right to Be Forgotten', 'Changelog (M3)'],
    iconType: 'shield',
    updatedAt: 'Updated Dec 2026',
  },
  {
    id: 'm4-licensing-regulation',
    name: 'Licensing & Regulation',
    link: '/docs/documentation/m4/licensing-regulation',
    badge: 'MIT • Celery • Valkey',
    color: '#25828e',
    accentBg: 'rgba(37, 130, 142, 0.12)',
    description: 'Updated license stratification adding Celery (BSD-3-Clause) and marking Valkey deferred.',
    itemCount: 4,
    filesPreview: ['Tier 1–4 Audit', 'Valkey Deferred', 'Changelog (M3)'],
    iconType: 'scale',
    updatedAt: 'Updated Dec 2026',
  },
  {
    id: 'm4-terms-and-conditions',
    name: 'Terms & Conditions',
    link: '/docs/documentation/m4/terms-and-conditions',
    badge: '7 Clauses • Guest Mode',
    color: '#25828e',
    accentBg: 'rgba(37, 130, 142, 0.12)',
    description: 'Updated terms adding browser-only Guest Mode processing and local workspace notices.',
    itemCount: 7,
    filesPreview: ['Guest Mode Clause', 'Liability', 'Changelog (M3)'],
    iconType: 'document',
    updatedAt: 'Updated Dec 2026',
  },
];

export const DOCUMENTATION_FOLDERS: FolderItem[] = [
  {
    id: 'use-cases',
    name: 'Use Cases',
    link: '/docs/documentation/m2/use-cases',
    badge: '8 Scenarios • 2 Personas',
    color: '#25828e',
    accentBg: 'rgba(37, 130, 142, 0.12)',
    description: 'System use cases, persona profiles, and detailed step-by-step interaction flows.',
    itemCount: 10,
    filesPreview: ['Use Case Diagram', 'User Personas', 'Specifications'],
    iconType: 'use-case',
    updatedAt: 'Updated Oct 2026',
  },
  {
    id: 'requirements',
    name: 'Requirements',
    link: '/docs/documentation/m2/requirements',
    badge: '16 FRs • 9 NFRs',
    color: '#25828e',
    accentBg: 'rgba(37, 130, 142, 0.12)',
    description: 'Comprehensive technical requirements matrix covering document ingestion and masking.',
    itemCount: 25,
    filesPreview: ['Functional Reqs', 'Non-Functional', 'Traceability Matrix'],
    iconType: 'checklist',
    updatedAt: 'Updated Oct 2026',
  },
  {
    id: 'architecture',
    name: 'Architecture',
    link: '/docs/documentation/m2/architecture',
    badge: '4 Diagrams • Pipeline',
    color: '#25828e',
    accentBg: 'rgba(37, 130, 142, 0.12)',
    description: 'System conceptual diagrams, technology integrations, and NLP detection pipeline.',
    itemCount: 5,
    filesPreview: ['System Architecture', 'Tech Stack', 'NLP Pipeline'],
    iconType: 'layers',
    updatedAt: 'Updated Oct 2026',
  },
  {
    id: 'deployment-diagram',
    name: 'Deployment Diagram',
    link: '/docs/documentation/m2/deployment-diagram',
    badge: 'UML Topology • Cloud',
    color: '#25828e',
    accentBg: 'rgba(37, 130, 142, 0.12)',
    description: 'Infrastructure architecture, containerized microservices, and network boundaries.',
    itemCount: 2,
    filesPreview: ['Topology UML', 'Cloud Specs', 'Network Boundaries'],
    iconType: 'server',
    updatedAt: 'Updated Oct 2026',
  },
  {
    id: 'domain-model',
    name: 'Domain Model',
    link: '/docs/documentation/m2/domain-model',
    badge: '1 ER • 6 Core Tables',
    color: '#25828e',
    accentBg: 'rgba(37, 130, 142, 0.12)',
    description: 'Relational database schema, entity-relationship models, and token vault structures.',
    itemCount: 15,
    filesPreview: ['Domain Model ER', 'Core Tables', 'Token Vaults'],
    iconType: 'database',
    updatedAt: 'Updated Oct 2026',
  },
  {
    id: 'mockups',
    name: 'Mockups',
    link: '/docs/documentation/m2/mockups',
    badge: '11 UI Screens',
    color: '#25828e',
    accentBg: 'rgba(37, 130, 142, 0.12)',
    description: 'High-fidelity UI mockups covering guest journeys and workspace managers.',
    itemCount: 11,
    filesPreview: ['Figma UI Screens', 'Guest Flow', 'Workspace Flow'],
    iconType: 'wireframe',
    updatedAt: 'Updated Oct 2026',
  },
];

export const CONSTRUCTION_FOLDERS: FolderItem[] = [
  {
    id: 'data-protection',
    name: 'Data Protection',
    link: '/docs/documentation/m3/data-protection',
    badge: 'Privacy Policy • Security',
    color: '#25828e',
    accentBg: 'rgba(37, 130, 142, 0.12)',
    description: 'Data collected and purpose, anonymisation strategy, Right to Be Forgotten and security measures.',
    itemCount: 5,
    filesPreview: ['Data & Purpose', 'Right to Be Forgotten', 'Privacy Policy'],
    iconType: 'shield',
    updatedAt: 'Updated Nov 2026',
  },
  {
    id: 'licensing-regulation',
    name: 'Licensing & Regulation',
    link: '/docs/documentation/m3/licensing-regulation',
    badge: 'Licenses • AI Act',
    color: '#25828e',
    accentBg: 'rgba(37, 130, 142, 0.12)',
    description: 'License analysis of the tech stack, replaced AGPLv3 components and sector-specific regulation.',
    itemCount: 3,
    filesPreview: ['Licenses', 'Sector Regulation', 'AI Act'],
    iconType: 'scale',
    updatedAt: 'Updated Nov 2026',
  },
  {
    id: 'terms-and-conditions',
    name: 'Terms & Conditions',
    link: '/docs/documentation/m3/terms-and-conditions',
    badge: '6 Clauses',
    color: '#25828e',
    accentBg: 'rgba(37, 130, 142, 0.12)',
    description: 'Terms of use, liability disclaimers, jurisdiction and conditions of service.',
    itemCount: 6,
    filesPreview: ['Conditions of Use', 'Liability', 'Jurisdiction'],
    iconType: 'document',
    updatedAt: 'Updated Nov 2026',
  },
  {
    id: 'accessibility',
    name: 'Accessibility',
    link: '/docs/documentation/m3/accessibility',
    badge: '4 Matrices • 11 Issues',
    color: '#25828e',
    accentBg: 'rgba(37, 130, 142, 0.12)',
    description: 'Usability and digital accessibility evaluation with WCAG matrices for each step of the flow.',
    itemCount: 11,
    filesPreview: ['Tools Used', 'WCAG Matrices', 'Solutions'],
    iconType: 'accessibility',
    updatedAt: 'Updated Nov 2026',
  },
];

function renderFolderIcon(type: FolderItem['iconType']): React.JSX.Element {
  switch (type) {
    case 'use-case':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
          <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
        </svg>
      );
    case 'checklist':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
          <path d="M9 17h6" />
        </svg>
      );
    case 'layers':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polygon points="12 2 2 7 12 12 22 7 12 2" />
          <polyline points="2 17 12 22 22 17" />
          <polyline points="2 12 12 17 22 12" />
        </svg>
      );
    case 'server':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="2" width="20" height="8" rx="2" ry="2" />
          <rect x="2" y="14" width="20" height="8" rx="2" ry="2" />
          <line x1="6" y1="6" x2="6.01" y2="6" />
          <line x1="6" y1="18" x2="6.01" y2="18" />
        </svg>
      );
    case 'database':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <ellipse cx="12" cy="5" rx="9" ry="3" />
          <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
          <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
        </svg>
      );
    case 'wireframe':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <line x1="3" y1="9" x2="21" y2="9" />
          <line x1="9" y1="21" x2="9" y2="9" />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <rect x="9" y="10" width="6" height="5" rx="1" />
          <path d="M10 10V8.5a2 2 0 0 1 4 0V10" />
        </svg>
      );
    case 'scale':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <line x1="12" y1="3" x2="12" y2="21" />
          <line x1="7" y1="21" x2="17" y2="21" />
          <line x1="5" y1="7" x2="19" y2="7" />
          <path d="M5 7l-3 6a3 3 0 0 0 6 0z" />
          <path d="M19 7l-3 6a3 3 0 0 0 6 0z" />
        </svg>
      );
    case 'document':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="8" y1="13" x2="16" y2="13" />
          <line x1="8" y1="17" x2="13" y2="17" />
        </svg>
      );
    case 'accessibility':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="4" r="2" />
          <path d="M4 8l8 2 8-2" />
          <path d="M12 10v5" />
          <path d="M9 22l3-7 3 7" />
        </svg>
      );
  }
}

function FoldersGrid({ folders }: { folders: FolderItem[] }): React.JSX.Element {
  // Centered Folders Grid (5 per row)
  return (
    <div className="ws-folders-grid">
      {folders.map((folder) => (
        <Link
          key={folder.id}
          to={folder.link}
          className="ws-folder-3d"
          title={folder.name}
          aria-label={`Open folder: ${folder.name}`}
        >
          <div className="ws-folder-construct">
            {/* Layer 1: Back flap with top tab */}
            <div className="ws-folder-back">
              <div className="ws-folder-tab">
                <span className="ws-folder-tab-label">{folder.name}</span>
              </div>
              <div className="ws-folder-back-body" />
            </div>

            {/* Layer 2: Documents tucked inside pocket */}
            <div className="ws-folder-docs" aria-hidden="true">
              {folder.filesPreview.slice(0, 3).map((doc, i) => (
                <div key={i} className={`ws-folder-doc ws-folder-doc--${i}`}>
                  <div className="ws-folder-doc-header">
                    <span className="ws-folder-doc-label">{doc}</span>
                  </div>
                  <div className="ws-folder-doc-lines">
                    <div className="ws-folder-doc-line ws-folder-doc-line--1" />
                    <div className="ws-folder-doc-line ws-folder-doc-line--2" />
                  </div>
                </div>
              ))}
            </div>

            {/* Layer 3: Front flap with pastel icon and metadata */}
            <div className="ws-folder-front">
              <div className="ws-folder-front-icon">
                {renderFolderIcon(folder.iconType)}
              </div>
              <div className="ws-folder-front-meta">
                <span>{folder.updatedAt}</span>
              </div>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}

interface PhaseConfig {
  id: string;
  badge: string;
  name: string;
  description: string;
  folders: FolderItem[];
  defaultOpen: boolean;
}

const PHASES: PhaseConfig[] = [
  {
    id: 'phase-4',
    badge: 'Phase 4',
    name: 'Transition Phase',
    description: 'Layered Docker architecture, deployment topology & updated specs',
    folders: TRANSITION_FOLDERS,
    defaultOpen: true,
  },
  {
    id: 'phase-3',
    badge: 'Phase 3',
    name: 'Construction Phase',
    description: 'Data protection, licensing, terms of use & accessibility',
    folders: CONSTRUCTION_FOLDERS,
    defaultOpen: false,
  },
  {
    id: 'phase-2',
    badge: 'Phase 2',
    name: 'Elaboration Phase',
    description: 'Architecture baseline, formal specifications & technical models',
    folders: DOCUMENTATION_FOLDERS,
    defaultOpen: false,
  },
];

export default function DocsWorkspace(): React.JSX.Element {
  const [openPhases, setOpenPhases] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(PHASES.map((phase) => [phase.id, phase.defaultOpen])),
  );

  const togglePhase = (id: string) => {
    setOpenPhases((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="docs-workspace-wrapper">
      <div className="ws-window-frame">
        <div className="ws-drive-container">
          {PHASES.map((phase) => {
            const isOpen = Boolean(openPhases[phase.id]);
            return (
              <div
                key={phase.id}
                className={`ws-phase-section ${isOpen ? '' : 'ws-phase-section--collapsed'}`}
              >
                <button
                  type="button"
                  className="ws-phase-header ws-phase-toggle"
                  aria-expanded={isOpen}
                  onClick={() => togglePhase(phase.id)}
                >
                  <div className="ws-phase-title-group">
                    <span className="ws-phase-badge">{phase.badge}</span>
                    <h3 className="ws-phase-name">{phase.name}</h3>
                    <span className="ws-phase-sep" aria-hidden="true">•</span>
                    <span className="ws-phase-desc">{phase.description}</span>
                  </div>
                  <div className="ws-phase-meta-group">
                    <span className="ws-phase-count">{phase.folders.length} Folders</span>
                    <svg
                      viewBox="0 0 24 24"
                      width="18"
                      height="18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      className={`ws-phase-chevron ${isOpen ? 'ws-phase-chevron--open' : ''}`}
                    >
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </div>
                </button>

                {isOpen && <FoldersGrid folders={phase.folders} />}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
