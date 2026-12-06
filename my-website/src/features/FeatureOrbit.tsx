import type { LucideIcon } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import React, { useEffect, useId, useState } from 'react';
import { eyebrow } from '../how-it-works/components/ui/styles';
import { cn } from '../how-it-works/lib/cn';
import { MorphingShield } from './MorphingShield';

export interface Feature {
  icon: LucideIcon;
  title: string;
  text: string;
  /** The longer explanation shown when the feature is selected. */
  details: string;
}

/** Distances from the centre, in % of the orbit's width. */
const NODE_RADIUS = 36;
const INNER_RING = 22;
const SPOKE_FROM = 15;
const SPOKE_TO = 29;

/** One full turn of the orbit; the nodes turn back at the same rate so they stay upright. */
const SPIN = '[animation:spin_140s_linear_infinite]';
const COUNTER_SPIN = '[animation:spin_140s_linear_infinite_reverse]';
/** Hovering the orbit stops it, so a node is easy to click. */
const PAUSABLE = 'group-hover/orbit:[animation-play-state:paused] motion-reduce:[animation:none]';

/** The selection moves on by itself this often. */
const AUTO_ADVANCE_MS = 4500;
/** After someone picks a feature, it stays this long before the cycle resumes. */
const AFTER_PICK_MS = 12000;

/** Background specks around the rings: [x, y, radius] in the 0–100 viewBox. */
const SPECKS = [
  [12, 22, 0.5],
  [86, 14, 0.4],
  [93, 58, 0.5],
  [8, 70, 0.4],
  [74, 92, 0.5],
  [30, 6, 0.4],
  [22, 94, 0.4],
] as const;

/** Where node `i` of `n` sits, starting at the top and going clockwise. */
function polar(i: number, n: number, radius: number) {
  const angle = (i / n) * 2 * Math.PI - Math.PI / 2;
  return { x: 50 + radius * Math.cos(angle), y: 50 + radius * Math.sin(angle) };
}

/**
 * The features as nodes orbiting a DocShield hub, with the selected one explained beside it. The selection cycles
 * on its own, lingering longer on a node that was clicked.
 */
export function FeatureOrbit({ features }: { features: Feature[] }) {
  const glowId = `${useId().replace(/:/g, '')}-orbit-glow`;
  const [active, setActive] = useState(0);
  /** Bumped on every click, so clicking restarts the wait even on the node already selected. */
  const [picks, setPicks] = useState(0);
  const [picked, setPicked] = useState(false);
  const [hovering, setHovering] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (hovering || reduceMotion) return;
    const timer = setTimeout(
      () => {
        setActive((i) => (i + 1) % features.length);
        setPicked(false);
      },
      picked ? AFTER_PICK_MS : AUTO_ADVANCE_MS,
    );
    return () => clearTimeout(timer);
  }, [active, picks, picked, hovering, reduceMotion, features.length]);

  const pick = (i: number) => {
    setActive(i);
    setPicked(true);
    setPicks((n) => n + 1);
  };

  const feature = features[active];

  return (
    <div className="grid grid-cols-[minmax(0,500px)_minmax(0,540px)] items-center justify-center gap-24 max-lg:grid-cols-1 max-lg:gap-8">
      <div className="flex flex-col gap-6 max-lg:items-center max-lg:text-center">
        <h2 className="text-[44px] leading-tight font-bold tracking-[-0.035em] max-sm:text-[34px]">
          Everything you need to protect a document
        </h2>

        {/* The selected feature. Announced politely, so picking a node reads its explanation out. */}
        <div aria-live="polite" className="grid w-full max-w-[500px] rounded-2xl border border-line bg-surface p-5 text-left shadow-card">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={feature.title}
              className="flex flex-col gap-2"
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-600">
                  <feature.icon size={20} />
                </span>
                <h3 className="min-w-0 flex-1 text-lg font-semibold tracking-[-0.01em]">{feature.title}</h3>
                <span className="text-sm font-semibold text-muted tabular-nums">
                  {active + 1}/{features.length}
                </span>
              </div>
              <p className="font-medium">{feature.text}</p>
              <p className="text-sm text-muted">{feature.details}</p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div
        className="group/orbit relative mx-auto aspect-square w-full max-w-[540px]"
        onPointerEnter={() => setHovering(true)}
        onPointerLeave={() => setHovering(false)}
      >
        {/* Still layer: the rings, a soft glow at the centre and a few specks. */}
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
          <defs>
            <radialGradient id={glowId}>
              <stop offset="0%" stopColor="var(--color-teal-500)" stopOpacity="0.18" />
              <stop offset="100%" stopColor="var(--color-teal-500)" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r={INNER_RING + 4} fill={`url(#${glowId})`} />
          <circle cx="50" cy="50" r={NODE_RADIUS} fill="none" className="stroke-line" strokeWidth="0.3" />
          <circle cx="50" cy="50" r={INNER_RING} fill="none" className="stroke-line" strokeWidth="0.3" strokeDasharray="0.6 1" />
          {SPECKS.map(([x, y, r], i) => (
            <motion.circle
              key={i}
              cx={x}
              cy={y}
              r={r}
              className="fill-line-strong"
              animate={reduceMotion ? undefined : { opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 4, delay: i * 0.6, repeat: Infinity, ease: 'easeInOut' }}
            />
          ))}
        </svg>

        {/* Turning layer: the spokes and the nodes go round together. */}
        <div className={cn('absolute inset-0', SPIN, PAUSABLE)}>
          <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
            {features.map((f, i) => {
              const from = polar(i, features.length, SPOKE_FROM);
              const to = polar(i, features.length, SPOKE_TO);
              const on = i === active;
              return (
                <motion.line
                  key={f.title}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  strokeWidth={on ? 0.5 : 0.3}
                  strokeLinecap="round"
                  className={cn('transition-colors duration-300', on ? 'stroke-teal-500' : 'stroke-line')}
                  // The selected spoke carries a dashed signal from the hub out to its node.
                  strokeDasharray={on ? '1.2 1.2' : undefined}
                  animate={on && !reduceMotion ? { strokeDashoffset: [0, -4.8] } : { strokeDashoffset: 0 }}
                  transition={on ? { duration: 4.5, repeat: Infinity, ease: 'linear' } : { duration: 0 }}
                />
              );
            })}
          </svg>

          {features.map((f, i) => {
            const { x, y } = polar(i, features.length, NODE_RADIUS);
            const on = i === active;
            return (
              <div key={f.title} className="absolute -translate-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
                <div className={cn(COUNTER_SPIN, PAUSABLE)}>
                  <button
                    type="button"
                    aria-pressed={on}
                    aria-label={f.title}
                    onClick={() => pick(i)}
                    className="group/node relative flex flex-col items-center gap-1.5 rounded-2xl outline-offset-4"
                  >
                    <span
                      className={cn(
                        'grid size-14 place-items-center rounded-2xl border bg-surface shadow-card transition-[border-color,background-color,color,scale] duration-300 max-sm:size-11',
                        on
                          ? 'scale-110 border-teal-500 bg-teal-50 text-teal-600'
                          : 'border-line text-muted group-hover/node:border-line-strong group-hover/node:text-fg',
                      )}
                    >
                      <f.icon size={22} />
                    </span>
                    {/* Labels need the room of a wide orbit; on phones the panel names the feature instead. */}
                    <span
                      className={cn(
                        'absolute top-full mt-1.5 w-28 text-center text-xs leading-tight font-semibold transition-colors max-sm:hidden',
                        on ? 'text-teal-600' : 'text-muted',
                      )}
                    >
                      {f.title}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* The hub stays still in the middle. */}
        <div className="absolute top-1/2 left-1/2 flex -translate-1/2 flex-col items-center gap-2">
          <span className="grid size-24 place-items-center rounded-3xl border border-line-strong bg-surface p-5 shadow-card max-sm:size-18 max-sm:p-4">
            <MorphingShield isMorphed={false} />
          </span>
          <span className={cn(eyebrow, 'pl-0')}>DocShield</span>
        </div>
      </div>
    </div>
  );
}
