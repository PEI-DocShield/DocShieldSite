import React, { useState, useEffect } from 'react';
// @ts-expect-error @types/react-dom is not installed in this repo
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Globe,
  Shield,
  KeyRound,
  Server,
  MessageSquare,
  Cpu,
  Database,
  HardDrive,
  Lock,
  ChevronRight,
  Maximize2,
  Minimize2,
  X,
} from 'lucide-react';
import styles from './styles.module.css';

type FlowFilter = 'all' | 'guest' | 'authenticated';

type NodeId =
  | 'client'
  | 'nginx'
  | 'keycloak'
  | 'api'
  | 'rabbitmq'
  | 'worker'
  | 'postgres'
  | 'seaweedfs'
  | 'secrets';

interface ComponentNode {
  id: NodeId;
  name: string;
  subtitle: string;
  badge: string;
  icon: React.ComponentType<{ size?: number }>;
  flows: ('guest' | 'authenticated')[];
  network: string;
  tech: string;
  summary: string;
  details: string[];
}

interface EdgeDef {
  id: string;
  from: NodeId;
  to: NodeId;
  d: string;
  label: string;
  labelX: number;
  labelY: number;
  bidirectional?: boolean;
  dashed?: boolean;
  flows: ('guest' | 'authenticated')[];
}

const NODES: Record<NodeId, ComponentNode> = {
  client: {
    id: 'client',
    name: 'client_browser',
    subtitle: 'web_app · extension',
    badge: 'Client-Side',
    icon: Globe,
    flows: ['guest', 'authenticated'],
    network: 'Untrusted Network (User Device)',
    tech: 'React, TypeScript, Tailwind CSS · Manifest V3 (planned)',
    summary:
      'Runs the React/TS web app and lightweight Guest Mode engine 100% in browser RAM, alongside the planned Manifest V3 browser extension.',
    details: [
      'web_app: Guest Mode detects and masks PII entirely client-side with zero server persistence and a simplified UI.',
      'Authenticated Mode communicates over HTTPS with NGINX for multi-file workspaces, heavy OCR/NER, and reversible pseudonymisation.',
      'extension (Planned): Chrome & Firefox Manifest V3 popup reusing the same client-side TypeScript engine.',
    ],
  },
  nginx: {
    id: 'nginx',
    name: 'nginx',
    subtitle: 'reverse_proxy ↔ web_server',
    badge: ':80 / :443',
    icon: Shield,
    flows: ['guest', 'authenticated'],
    network: 'edge-net (only container exposing host ports)',
    tech: 'NGINX (prod: TLS 1.3 + /dist · dev: HTTP + Vite HMR)',
    summary:
      'Single public entry point into the IEETA VM. Serves the compiled React SPA and reverse-proxies /api and /auth traffic.',
    details: [
      'reverse_proxy: Terminates TLS 1.3 in prod, routes /api to fastAPI and /auth to keycloak, enforces 25 MB upload limit, and blocks /auth/admin externally.',
      'web_server: Serves compiled React /dist static bundle in prod (or proxies / + HMR WebSockets to Vite in dev).',
    ],
  },
  keycloak: {
    id: 'keycloak',
    name: 'keycloak',
    subtitle: 'idp (OIDC / PKCE · RBAC)',
    badge: 'Boundary',
    icon: KeyRound,
    flows: ['authenticated'],
    network: 'edge-net + internal-net',
    tech: 'Keycloak (Apache 2.0)',
    summary:
      'Self-hosted Identity Provider managing user registration, login, OIDC/PKCE authentication, JWT issuance, and RBAC.',
    details: [
      'Stores user credentials exclusively in keycloak db—passwords are never duplicated in docshield db.',
      'Admin console (/auth/admin) is blocked externally at NGINX in production.',
      'Exposes JWKS and Admin API internally to fastAPI.',
    ],
  },
  api: {
    id: 'api',
    name: 'fastAPI',
    subtitle: 'backend-api (Python 3.12)',
    badge: 'Boundary',
    icon: Server,
    flows: ['authenticated'],
    network: 'edge-net + internal-net',
    tech: 'FastAPI, Python 3.12 (shared backend-service image)',
    summary:
      'Validates Keycloak JWTs, ingests uploads (≤ 25 MB), performs app-level AES-256-GCM envelope encryption, and drives workspace review & audit APIs.',
    details: [
      'Validates MIME types and SHA-256 checksums synchronously (no custom pre-encryption compression).',
      'Encrypts raw files with per-workspace DEKs (wrapped by MASTER_KEK) before writing to SeaweedFS S3.',
      'Publishes only job_id references to RabbitMQ—never raw document bytes or unencrypted PII.',
    ],
  },
  rabbitmq: {
    id: 'rabbitmq',
    name: 'rabbitMQ',
    subtitle: 'message broker (+ DLQ)',
    badge: 'MPL 2.0',
    icon: MessageSquare,
    flows: ['authenticated'],
    network: 'internal-net (internal: true)',
    tech: 'RabbitMQ + Dead-Letter Queue (AMQP)',
    summary:
      'Asynchronous message broker decoupling HTTP ingestion from heavy OCR/NLP processing using job_id references only.',
    details: [
      'Carries only job_id metadata—no document payloads transit the queue.',
      'Dead-Letter Queue (DLQ) isolates failed tasks so workspace data is never corrupted.',
      'AMQP protocol boundary keeps MPL-2.0 cleanly isolated from MIT application code.',
    ],
  },
  worker: {
    id: 'worker',
    name: 'python + celery',
    subtitle: 'backend-worker (--concurrency=1)',
    badge: 'acks_late',
    icon: Cpu,
    flows: ['authenticated'],
    network: 'internal-net (internal: true)',
    tech: 'Celery (BSD-3-Clause), Tesseract OCR, Presidio, spaCy, pdfplumber/pypdf',
    summary:
      'Isolated worker running baked-in OCR and NLP/NER models offline to extract text, detect PII, and persist encrypted outputs & vault mappings.',
    details: [
      'Runs with --concurrency=1 and acks_late=True for predictable memory footprint and safe retries.',
      'Decrypts raw files from SeaweedFS using the workspace DEK, runs extraction/NER, writes sanitised output back to S3, and stores encrypted token vault entries in PostgreSQL.',
      'Zero outbound internet access on internal-net.',
    ],
  },
  postgres: {
    id: 'postgres',
    name: 'postgreSQL 17',
    subtitle: 'keycloak db · docshield db',
    badge: '1 Container · 2 DBs',
    icon: Database,
    flows: ['authenticated'],
    network: 'internal-net (internal: true)',
    tech: 'PostgreSQL 17',
    summary:
      'Single PostgreSQL 17 container hosting two logically isolated databases with separate credentials.',
    details: [
      'keycloak db (kc_user): Keycloak realm configuration, users, and sessions.',
      'docshield db (app_user): Workspaces, document metadata, wrapped per-workspace DEKs, AES-256-GCM token vault entries, and audit logs.',
      'Deleting a workspace removes its wrapped DEK, cryptographically shredding its data (GDPR Right to Be Forgotten).',
    ],
  },
  seaweedfs: {
    id: 'seaweedfs',
    name: 'seaweedFS',
    subtitle: 'object storage (S3 Auth)',
    badge: 'BSD',
    icon: HardDrive,
    flows: ['authenticated'],
    network: 'internal-net (internal: true)',
    tech: 'SeaweedFS S3 (BSD, replaces AGPLv3 MinIO)',
    summary:
      'Self-hosted S3-compatible object storage with S3 authentication enabled, storing AES-256-GCM encrypted raw and anonymised documents.',
    details: [
      'Permissive BSD license compatible with DocShield’s MIT outbound license.',
      'Receives only application-layer encrypted payloads; inaccessible outside internal-net.',
    ],
  },
  secrets: {
    id: 'secrets',
    name: 'Docker Secrets',
    subtitle: 'MASTER_KEK (Key Manager)',
    badge: 'Envelope Root',
    icon: Lock,
    flows: ['authenticated'],
    network: 'Mounted to fastAPI & workers only',
    tech: 'Docker Secrets (prod) / .env (dev)',
    summary:
      'Injects MASTER_KEK exclusively into fastAPI and Celery workers to wrap and unwrap per-workspace AES-256-GCM Data Encryption Keys (DEKs).',
    details: [
      'Never mounted into NGINX, Keycloak, RabbitMQ, PostgreSQL, or SeaweedFS.',
      'Enables instant GDPR cryptographic erasure when a workspace DEK is destroyed.',
    ],
  },
};

const EDGES: EdgeDef[] = [
  {
    id: 'client-nginx',
    from: 'client',
    to: 'nginx',
    d: 'M 184 240 L 250 240',
    label: 'HTTPS',
    labelX: 217,
    labelY: 229,
    bidirectional: true,
    flows: ['guest', 'authenticated'],
  },
  {
    id: 'nginx-keycloak',
    from: 'nginx',
    to: 'keycloak',
    d: 'M 400 240 L 422 240 L 422 149 L 446 149',
    label: '/auth',
    labelX: 422,
    labelY: 135,
    bidirectional: true,
    flows: ['authenticated'],
  },
  {
    id: 'nginx-api',
    from: 'nginx',
    to: 'api',
    d: 'M 400 240 L 422 240 L 422 338 L 446 338',
    label: '/api',
    labelX: 422,
    labelY: 355,
    bidirectional: true,
    flows: ['authenticated'],
  },
  {
    id: 'keycloak-api',
    from: 'keycloak',
    to: 'api',
    d: 'M 514 216 L 514 266',
    label: 'JWKS',
    labelX: 536,
    labelY: 245,
    bidirectional: true,
    flows: ['authenticated'],
  },
  {
    id: 'keycloak-postgres',
    from: 'keycloak',
    to: 'postgres',
    d: 'M 582 149 L 962 149',
    label: 'keycloak db',
    labelX: 772,
    labelY: 138,
    bidirectional: true,
    flows: ['authenticated'],
  },
  {
    id: 'api-postgres',
    from: 'api',
    to: 'postgres',
    d: 'M 554 266 L 554 236 L 962 236',
    label: 'docshield db',
    labelX: 772,
    labelY: 225,
    bidirectional: true,
    flows: ['authenticated'],
  },
  {
    id: 'api-rabbitmq',
    from: 'api',
    to: 'rabbitmq',
    d: 'M 582 338 L 632 338',
    label: 'job_id',
    labelX: 607,
    labelY: 327,
    bidirectional: true,
    flows: ['authenticated'],
  },
  {
    id: 'rabbitmq-worker',
    from: 'rabbitmq',
    to: 'worker',
    d: 'M 758 338 L 792 338',
    label: 'AMQP',
    labelX: 775,
    labelY: 327,
    bidirectional: true,
    flows: ['authenticated'],
  },
  {
    id: 'worker-postgres',
    from: 'worker',
    to: 'postgres',
    d: 'M 928 318 L 945 318 L 945 256 L 962 256',
    label: 'docshield db',
    labelX: 904,
    labelY: 256,
    bidirectional: true,
    flows: ['authenticated'],
  },
  {
    id: 'worker-seaweedfs',
    from: 'worker',
    to: 'seaweedfs',
    d: 'M 928 362 L 945 362 L 945 376 L 962 376',
    label: 'S3',
    labelX: 945,
    labelY: 350,
    bidirectional: true,
    flows: ['authenticated'],
  },
  {
    id: 'api-seaweedfs',
    from: 'api',
    to: 'seaweedfs',
    d: 'M 538 410 L 538 448 L 945 448 L 945 404 L 962 404',
    label: 'Encrypted S3',
    labelX: 720,
    labelY: 438,
    bidirectional: true,
    flows: ['authenticated'],
  },
  {
    id: 'worker-secrets',
    from: 'worker',
    to: 'secrets',
    d: 'M 860 410 L 860 496 L 962 496',
    label: 'MASTER_KEK',
    labelX: 912,
    labelY: 486,
    dashed: true,
    flows: ['authenticated'],
  },
  {
    id: 'api-secrets',
    from: 'api',
    to: 'secrets',
    d: 'M 494 410 L 494 524 L 962 524',
    label: 'MASTER_KEK',
    labelX: 720,
    labelY: 514,
    dashed: true,
    flows: ['authenticated'],
  },
];

function Cylinder({
  x,
  y,
  w,
  h,
  label,
  sublabel,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  sublabel?: string;
}) {
  const rx = w / 2;
  const ry = 8;
  const cx = x + rx;
  return (
    <g>
      <path
        d={`M ${x} ${y + ry} L ${x} ${y + h - ry} A ${rx} ${ry} 0 0 0 ${x + w} ${y + h - ry} L ${x + w} ${y + ry}`}
        className={styles.innerBox}
      />
      <ellipse cx={cx} cy={y + ry} rx={rx} ry={ry} className={styles.cylinderTop} />
      <text x={cx} y={y + h / 2 + (sublabel ? 1 : 5)} textAnchor="middle" className={styles.innerTitle}>
        {label}
      </text>
      {sublabel && (
        <text x={cx} y={y + h / 2 + 16} textAnchor="middle" className={styles.innerSub}>
          {sublabel}
        </text>
      )}
    </g>
  );
}

export default function DeploymentDiagram(): React.JSX.Element {
  const [selectedId, setSelectedId] = useState<NodeId | null>('api');
  const [hoveredId, setHoveredId] = useState<NodeId | null>(null);
  const [filter, setFilter] = useState<FlowFilter>('all');
  const [expanded, setExpanded] = useState<boolean>(false);

  useEffect(() => {
    if (!expanded) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [expanded]);

  const handleFilterChange = (next: FlowFilter) => {
    setFilter(next);
    if (next !== 'all' && selectedId && !NODES[selectedId].flows.includes(next)) {
      setSelectedId(next === 'guest' ? 'client' : 'api');
    }
  };

  const focusId = hoveredId ?? selectedId;
  const activeNode = selectedId ? NODES[selectedId] : null;

  const isNodeInFilter = (id: NodeId) =>
    filter === 'all' || NODES[id].flows.includes(filter);

  const isEdgeInFilter = (edge: EdgeDef) =>
    filter === 'all' || edge.flows.includes(filter);

  const isEdgeHighlighted = (edge: EdgeDef) =>
    focusId !== null && (edge.from === focusId || edge.to === focusId);

  const connectedToFocus = new Set<NodeId>();
  if (focusId) {
    EDGES.forEach((edge) => {
      if (edge.from === focusId) connectedToFocus.add(edge.to);
      if (edge.to === focusId) connectedToFocus.add(edge.from);
    });
  }

  const nodeStateClass = (id: NodeId) => {
    const classes = [styles.nodeGroup];
    if (selectedId === id) classes.push(styles.nodeSelected);
    else if (hoveredId === id) classes.push(styles.nodeHovered);
    else if (connectedToFocus.has(id)) classes.push(styles.nodeConnected);
    if (!isNodeInFilter(id)) classes.push(styles.nodeDimmed);
    return classes.join(' ');
  };

  const bindNode = (id: NodeId) => ({
    className: nodeStateClass(id),
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': `Inspect ${NODES[id].name}`,
    onClick: () => setSelectedId((prev) => (prev === id ? null : id)),
    onMouseEnter: () => setHoveredId(id),
    onMouseLeave: () => setHoveredId(null),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setSelectedId((prev) => (prev === id ? null : id));
      }
    },
  });

  const activeConnections = activeNode
    ? EDGES.filter((e) => e.from === activeNode.id || e.to === activeNode.id).map((e) => {
        const peerId = e.from === activeNode.id ? e.to : e.from;
        return { peer: NODES[peerId], label: e.label };
      })
    : [];

  const diagramCard = (
    <div className={`${styles.wrapper} ${expanded ? styles.wrapperExpanded : ''}`}>
      <div className={styles.headerBar}>
        <span className={styles.hint}>
          Hover any container to trace its arrows · Click to inspect details
        </span>
        <div className={styles.headerControls}>
          <div className={styles.filterGroup} role="group" aria-label="Filter architecture flow">
            {(
              [
                { id: 'all', label: 'Full Stack' },
                { id: 'guest', label: 'Guest Mode' },
                { id: 'authenticated', label: 'Authenticated Flow' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleFilterChange(item.id)}
                className={`${styles.filterBtn} ${filter === item.id ? styles.filterBtnActive : ''}`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className={styles.expandBtn}
            onClick={() => setExpanded((prev) => !prev)}
            aria-label={expanded ? 'Exit fullscreen view' : 'Expand diagram'}
            title={expanded ? 'Exit fullscreen' : 'Expand diagram'}
          >
            {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
        </div>
      </div>

      <div className={styles.canvasScroll}>
        <svg
          viewBox="0 0 1140 600"
          className={styles.svg}
          role="img"
          aria-label="DocShield Interactive Deployment Topology"
        >
          <defs>
            <marker
              id="arch-arrow-end"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" className={styles.arrowMarker} />
            </marker>
            <marker
              id="arch-arrow-start"
              viewBox="0 0 10 10"
              refX="1.5"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto"
            >
              <path d="M 10 1.5 L 1 5 L 10 8.5 z" className={styles.arrowMarker} />
            </marker>
            <marker
              id="arch-arrow-end-active"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" className={styles.arrowMarkerActive} />
            </marker>
            <marker
              id="arch-arrow-start-active"
              viewBox="0 0 10 10"
              refX="1.5"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto"
            >
              <path d="M 10 1.5 L 1 5 L 10 8.5 z" className={styles.arrowMarkerActive} />
            </marker>
          </defs>

          {/* Outer VM Box: IEETA VM */}
          <rect x="218" y="16" width="906" height="568" rx="14" className={styles.vmFrame} />
          <text x="236" y="38" className={styles.vmTitle}>
            IEETA VM (Self-Hosted Docker Host)
          </text>

          {/* Network Zones inside VM */}
          <rect x="234" y="52" width="182" height="516" rx="10" className={styles.zoneBox} />
          <text x="246" y="70" className={styles.zoneLabel}>
            edge-net (:80 / :443)
          </text>

          <rect x="430" y="52" width="168" height="516" rx="10" className={styles.zoneBoxBoundary} />
          <text x="442" y="70" className={styles.zoneLabel}>
            edge + internal
          </text>

          <rect x="612" y="52" width="496" height="516" rx="10" className={styles.zoneBoxInternal} />
          <text x="626" y="70" className={styles.zoneLabel}>
            internal-net (internal: true — no public access)
          </text>

          {/* Edges */}
          <g>
            {EDGES.map((edge) => {
              const highlighted = isEdgeHighlighted(edge);
              const inFilter = isEdgeInFilter(edge);
              const dimmed = !inFilter || (focusId !== null && !highlighted);

              return (
                <g
                  key={edge.id}
                  className={[
                    styles.edgeGroup,
                    highlighted ? styles.edgeActive : '',
                    dimmed ? styles.edgeDimmed : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <path
                    d={edge.d}
                    className={`${styles.edgePath} ${edge.dashed ? styles.edgeDashed : ''}`}
                    markerEnd={
                      highlighted ? 'url(#arch-arrow-end-active)' : 'url(#arch-arrow-end)'
                    }
                    markerStart={
                      edge.bidirectional
                        ? highlighted
                          ? 'url(#arch-arrow-start-active)'
                          : 'url(#arch-arrow-start)'
                        : undefined
                    }
                  />
                  {highlighted && (
                    <text
                      x={edge.labelX}
                      y={edge.labelY}
                      textAnchor="middle"
                      className={styles.edgeLabel}
                    >
                      {edge.label}
                    </text>
                  )}
                </g>
              );
            })}
          </g>

          {/* 1. client_browser */}
          <g {...bindNode('client')}>
            <rect x="16" y="138" width="168" height="296" rx="12" className={styles.containerBox} />
            <rect x="16" y="138" width="168" height="30" rx="12" className={styles.containerHeader} />
            <text x="100" y="158" textAnchor="middle" className={styles.containerTitle}>
              client_browser
            </text>

            <rect x="30" y="184" width="140" height="106" rx="8" className={styles.innerBox} />
            <text x="100" y="226" textAnchor="middle" className={styles.innerTitle}>
              web_app
            </text>
            <text x="100" y="244" textAnchor="middle" className={styles.innerSub}>
              React / TS SPA
            </text>
            <text x="100" y="260" textAnchor="middle" className={styles.innerSubAccent}>
              Guest Engine (RAM)
            </text>

            <rect x="30" y="308" width="140" height="106" rx="8" className={styles.innerBox} />
            <text x="100" y="352" textAnchor="middle" className={styles.innerTitle}>
              extension
            </text>
            <text x="100" y="370" textAnchor="middle" className={styles.innerSub}>
              Manifest V3 (Future)
            </text>
          </g>

          {/* 2. nginx */}
          <g {...bindNode('nginx')}>
            <rect x="250" y="102" width="150" height="316" rx="12" className={styles.containerBox} />
            <rect x="250" y="102" width="150" height="30" rx="12" className={styles.containerHeader} />
            <text x="325" y="122" textAnchor="middle" className={styles.containerTitle}>
              nginx
            </text>

            <rect x="264" y="148" width="122" height="100" rx="8" className={styles.innerBox} />
            <text x="325" y="191" textAnchor="middle" className={styles.innerTitle}>
              reverse_proxy
            </text>
            <text x="325" y="209" textAnchor="middle" className={styles.innerSub}>
              TLS 1.3 · ≤25 MB
            </text>
            <text x="325" y="225" textAnchor="middle" className={styles.innerSub}>
              blocks /auth/admin
            </text>

            <line
              x1="325"
              y1="252"
              x2="325"
              y2="294"
              className={styles.internalEdge}
              markerStart="url(#arch-arrow-start)"
              markerEnd="url(#arch-arrow-end)"
            />

            <rect x="264" y="298" width="122" height="100" rx="8" className={styles.innerBox} />
            <text x="325" y="340" textAnchor="middle" className={styles.innerTitle}>
              web_server
            </text>
            <text x="325" y="358" textAnchor="middle" className={styles.innerSub}>
              prod: /dist SPA
            </text>
            <text x="325" y="374" textAnchor="middle" className={styles.innerSub}>
              dev: Vite HMR
            </text>
          </g>

          {/* 3. keycloak */}
          <g {...bindNode('keycloak')}>
            <rect x="446" y="84" width="136" height="132" rx="12" className={styles.containerBox} />
            <rect x="446" y="84" width="136" height="28" rx="12" className={styles.containerHeader} />
            <text x="514" y="103" textAnchor="middle" className={styles.containerTitle}>
              keycloak
            </text>
            <rect x="460" y="126" width="108" height="74" rx="8" className={styles.innerBox} />
            <text x="514" y="159" textAnchor="middle" className={styles.innerTitle}>
              idp
            </text>
            <text x="514" y="177" textAnchor="middle" className={styles.innerSub}>
              OIDC / PKCE · RBAC
            </text>
          </g>

          {/* 4. fastAPI */}
          <g {...bindNode('api')}>
            <rect x="446" y="266" width="136" height="144" rx="12" className={styles.containerBox} />
            <rect x="446" y="266" width="136" height="28" rx="12" className={styles.containerHeader} />
            <text x="514" y="285" textAnchor="middle" className={styles.containerTitle}>
              fastAPI
            </text>
            <rect x="460" y="308" width="108" height="86" rx="8" className={styles.innerBox} />
            <text x="514" y="343" textAnchor="middle" className={styles.innerTitle}>
              api
            </text>
            <text x="514" y="361" textAnchor="middle" className={styles.innerSub}>
              Auth · Crypto
            </text>
            <text x="514" y="377" textAnchor="middle" className={styles.innerSub}>
              Review · Audit
            </text>
          </g>

          {/* 5. rabbitMQ */}
          <g {...bindNode('rabbitmq')}>
            <rect x="632" y="266" width="126" height="144" rx="12" className={styles.containerBox} />
            <rect x="632" y="266" width="126" height="28" rx="12" className={styles.containerHeader} />
            <text x="695" y="285" textAnchor="middle" className={styles.containerTitle}>
              rabbitMQ
            </text>
            <rect x="644" y="308" width="102" height="86" rx="8" className={styles.innerBox} />
            <text x="695" y="343" textAnchor="middle" className={styles.innerTitle}>
              message
            </text>
            <text x="695" y="359" textAnchor="middle" className={styles.innerTitle}>
              broker
            </text>
            <text x="695" y="378" textAnchor="middle" className={styles.innerSub}>
              job_id + DLQ
            </text>
          </g>

          {/* 6. python + celery */}
          <g {...bindNode('worker')}>
            <rect x="792" y="266" width="136" height="144" rx="12" className={styles.containerBox} />
            <rect x="792" y="266" width="136" height="28" rx="12" className={styles.containerHeader} />
            <text x="860" y="285" textAnchor="middle" className={styles.containerTitle}>
              python + celery
            </text>
            <rect x="806" y="308" width="108" height="86" rx="8" className={styles.innerBox} />
            <text x="860" y="343" textAnchor="middle" className={styles.innerTitle}>
              workers
            </text>
            <text x="860" y="361" textAnchor="middle" className={styles.innerSub}>
              OCR · Presidio
            </text>
            <text x="860" y="377" textAnchor="middle" className={styles.innerSub}>
              spaCy · acks_late
            </text>
          </g>

          {/* 7. postgreSQL */}
          <g {...bindNode('postgres')}>
            <rect x="962" y="84" width="130" height="214" rx="12" className={styles.containerBox} />
            <rect x="962" y="84" width="130" height="28" rx="12" className={styles.containerHeader} />
            <text x="1027" y="103" textAnchor="middle" className={styles.containerTitle}>
              postgreSQL 17
            </text>
            <Cylinder x={978} y={124} w={98} h={70} label="keycloak db" sublabel="kc_user" />
            <Cylinder x={978} y={210} w={98} h={74} label="docshield db" sublabel="app_user" />
          </g>

          {/* 8. seaweedFS */}
          <g {...bindNode('seaweedfs')}>
            <rect x="962" y="314" width="130" height="128" rx="12" className={styles.containerBox} />
            <rect x="962" y="314" width="130" height="28" rx="12" className={styles.containerHeader} />
            <text x="1027" y="333" textAnchor="middle" className={styles.containerTitle}>
              seaweedFS
            </text>
            <Cylinder x={978} y={354} w={98} h={74} label="object storage" sublabel="S3 auth · AES" />
          </g>

          {/* 9. Docker Secrets (MASTER_KEK) */}
          <g {...bindNode('secrets')}>
            <rect x="962" y="458" width="130" height="96" rx="12" className={styles.containerBox} />
            <rect x="962" y="458" width="130" height="28" rx="12" className={styles.containerHeader} />
            <text x="1027" y="477" textAnchor="middle" className={styles.containerTitle}>
              Docker Secrets
            </text>
            <rect x="976" y="496" width="102" height="46" rx="8" className={styles.innerBox} />
            <text x="1027" y="517" textAnchor="middle" className={styles.innerTitle}>
              MASTER_KEK
            </text>
            <text x="1027" y="533" textAnchor="middle" className={styles.innerSub}>
              envelope key root
            </text>
          </g>
        </svg>
      </div>

      <AnimatePresence mode="wait">
        {activeNode && (
          <motion.div
            key={activeNode.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className={styles.detailPanel}
          >
            <div className={styles.detailHeader}>
              <div className={styles.detailTitleGroup}>
                <span className={styles.iconBox}>
                  <activeNode.icon size={20} />
                </span>
                <div>
                  <div className={styles.detailTitleRow}>
                    <h4 className={styles.detailTitle}>{activeNode.name}</h4>
                    <span className={styles.badge}>{activeNode.badge}</span>
                  </div>
                  <p className={styles.detailMeta}>
                    <strong>Network:</strong> {activeNode.network} · <strong>Stack:</strong>{' '}
                    {activeNode.tech}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setSelectedId(null)}
                aria-label="Close component details"
              >
                <X size={16} />
              </button>
            </div>

            <p className={styles.detailSummary}>{activeNode.summary}</p>

            <ul className={styles.detailList}>
              {activeNode.details.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>

            <div className={styles.connectionsRow}>
              <span className={styles.connectionsLabel}>Connected to:</span>
              <div className={styles.connectionChips}>
                {activeConnections.map((conn, idx) => (
                  <button
                    key={`${conn.peer.id}-${conn.label}-${idx}`}
                    type="button"
                    className={styles.connectionChip}
                    onClick={() => setSelectedId(conn.peer.id)}
                  >
                    <span>{conn.peer.name}</span>
                    <ChevronRight size={13} />
                    <span className={styles.connectionChipMeta}>{conn.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  if (expanded && typeof document !== 'undefined') {
    return (
      <>
        <div className={styles.expandedPlaceholder} />
        {createPortal(
          <div
            className={styles.modalBackdrop}
            onClick={(e) => {
              if (e.target === e.currentTarget) setExpanded(false);
            }}
          >
            {diagramCard}
          </div>,
          document.body,
        )}
      </>
    );
  }

  return diagramCard;
}
