import {themes as prismThemes} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

const config: Config = {
  title: 'DocShield - Project Progress',
  tagline: 'A safe and practical solution for document anonymization.',
  favicon: 'assets/Logo.svg',

  future: {
    v4: true,
  },

  url: 'https://pei-docshield.github.io',
  baseUrl: '/DocShieldSite/',
  trailingSlash: false,

  organizationName: 'PEI-DocShield',
  projectName: 'DocShieldSite',

  onBrokenLinks: 'ignore',
  onBrokenAnchors: 'warn',

  markdown: {
    mermaid: true,
  },
  themes: ['@docusaurus/theme-mermaid'],
  clientModules: ['./src/clientModules/d3Transition.js'],

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  plugins: [
    './src/plugins/milestones-plugin.ts',
    // Tailwind, used only by the "How it works" section copied from frontend-service (src/how-it-works).
    () => ({
      name: 'tailwindcss',
      configurePostCss(postcssOptions) {
        postcssOptions.plugins.unshift(require('@tailwindcss/postcss'));
        return postcssOptions;
      },
    }),
  ],

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          routeBasePath: 'docs',
          breadcrumbs: false,
        },
        blog: {
          showReadingTime: true,
        },
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    image: 'assets/Logo_complete_dark_mode.svg',
    colorMode: {
      defaultMode: 'dark',
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: '',
      logo: {
        alt: 'DocShield Logo',
        src: 'assets/Logo_complete_light_mode.svg',
        srcDark: 'assets/Logo_complete_dark_mode.svg',
      },
      items: [
        {to: '/minutes', label: 'Minutes', position: 'left'},
        {to: '/calendar', label: 'Calendar', position: 'left'},
        {
          type: 'dropdown',
          label: 'Milestones',
          position: 'left',
          items: [
            {label: 'Milestone 1', to: '/docs/milestones/milestone1'},
            {label: 'Milestone 2', to: '/docs/milestones/milestone2'},
            {label: 'Milestone 3', to: '/docs/milestones/milestone3'},
            {label: 'Milestone 4', to: '/docs/milestones/milestone4'},
            {label: 'Milestone 4+', to: '/docs/milestones/milestone4plus'},
          ],
        },
        {to: '/#team', label: 'Team', position: 'left'},
        {to: '/documentation', label: 'Documentation', position: 'left'},
        {
          href: 'https://github.com/PEI-DocShield',
          position: 'right',
          label: ' follow us',
          className: 'header-github-link',
          'aria-label': 'GitHub Repository',
        },
      ],
    },
    footer: {
      style: 'dark',
      copyright: `Copyright © ${new Date().getFullYear()} DocShield. All rights reserved.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
    },
    mermaid: {
      theme: {light: 'neutral', dark: 'dark'},
      options: {
        flowchart: {
          htmlLabels: true,
          nodeSpacing: 35,
          rankSpacing: 45,
          padding: 14,
        },
      },
    },
  } satisfies Preset.ThemeConfig,
};

export default config;

