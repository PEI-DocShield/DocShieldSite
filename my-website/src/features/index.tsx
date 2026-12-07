import { Highlighter, History, Lock, Monitor, PackageCheck, Replace, ScanSearch, Undo2 } from 'lucide-react';
import React from 'react';
import ScrollScrubReveal from '../components/ScrollScrubReveal';
import { screenSection } from '../how-it-works/components/ui/styles';
import '../how-it-works/how-it-works.css';
import { FeatureOrbit, type Feature } from './FeatureOrbit';

const FEATURES: Feature[] = [
  {
    icon: ScanSearch,
    title: 'Automatic detection',
    text: 'Finds names, dates, emails and more, each with a confidence score.',
    details: 'People, organisations, dates, emails, phone numbers and addresses are flagged for you to confirm or reject one by one.',
  },
  {
    icon: Highlighter,
    title: 'Manual masking',
    text: 'Select any text to mask it yourself.',
    details: 'Drag over anything the detector missed, pick how to protect it and confirm. It becomes a mask like any other.',
  },
  {
    icon: Replace,
    title: 'Three protection methods',
    text: 'Replace with tokens, suppress, or hash.',
    details:
      'Tokens like PERSON_01 keep the text readable, suppression removes it, and hashing keeps values comparable without revealing them.',
  },
  {
    icon: Undo2,
    title: 'Selective reversion',
    text: 'Reveal a single token without touching the rest.',
    details: 'Bring back one original value when it turns out not to be sensitive, while every other mask stays in place.',
  },
  {
    icon: PackageCheck,
    title: 'Portable workspaces',
    text: 'Save the session to a file and pick it up later.',
    details: 'The workspace holds your documents and every review decision, so you can continue from a saved workspace at any time.',
  },
  {
    icon: Monitor,
    title: 'Real-time preview',
    text: 'See every change on the document as you make it.',
    details: 'The original and the protected document sit side by side, and both update the moment you confirm, reject or add a mask.',
  },
  {
    icon: Lock,
    title: 'Encrypted accounts',
    text: 'Keep your workspaces in your account, encrypted.',
    details: 'Saved workspaces are encrypted with AES-256-GCM before they are stored, and are tied to your account.',
  },
  {
    icon: History,
    title: 'Audit log',
    text: 'Every change in a workspace is recorded.',
    details: 'Every confirmation, rejection, new mask and reversion is logged with its time, so each decision can be traced.',
  },
];

/**
 * The "Features" orbit section ported from frontend-service, styled with the scoped `.ds-tw` Tailwind stylesheet.
 */
export default function FeaturesSection() {
  return (
    <div className="ds-tw mx-auto w-full max-w-[1440px] px-6 max-sm:px-4">
      <ScrollScrubReveal>
        <section id="features" className={screenSection}>
          <FeatureOrbit features={FEATURES} />
        </section>
      </ScrollScrubReveal>
    </div>
  );
}
