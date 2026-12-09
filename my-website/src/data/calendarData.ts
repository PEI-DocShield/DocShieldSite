export interface MilestonePhase {
  date: string;
  tasks: string[];
}

export interface MilestoneItem {
  id: string;
  name: string;
  link: string;
  phases: MilestonePhase[];
}

export const calendarData: MilestoneItem[] = [
  {
    id: 'milestone-1',
    name: 'MS1',
    link: '/docs/milestones/milestone1',
    phases: [
      {
        date: '22 - 29 September',
        tasks: [
          'Context, Problems and Goals',
          'Microsite',
          'Tools Study',
          'Communication Plan',
          'Presentation',
          'Presentation',
          'Tasks Definition',
          'Project Calendar',
        ]
      }
    ]
  },
  {
    id: 'milestone-2',
    name: 'MS2',
    link: '/docs/milestones/milestone2',
    phases: [
      {
        date: '30 september - 13 october',
        tasks: [
          'Requirements Gathering',
          'Personas',
          'User Stories',
          'Deployment Diagram',
          'Domain Model',
          'System Architecture',
          'Mockup',
          'Presentation',
        ]
      }
    ]
  },
  {
    id: 'milestone-3',
    name: 'MS3',
    link: '/docs/milestones/milestone3',
    phases: [
      {
        date: '14 october - 3 november',
        tasks: [
          'Privacy Policy Definition',
          'Licensing and Intellectual Property',
          'Sector-Specific Regulation',
          'Terms and Conditions',
          'Usability and Digital Accessibility',
          'Frontend: Simple page with a file input and output',
          'Backend - PII detection',
          'Presentation',
        ]
      }
    ]
  },
  {
    id: 'milestone-4',
    name: 'MS4',
    link: '/docs/milestones/milestone4',
    phases: [
      {
        date: '4 november - 15 december',
        tasks: [
          'MVP - Frontend: Client-side processing',
          'MVP - Frontend: Anonymization (Suppression, Tokenization & Hash)',
          'MVP - Frontend: File formats PDF & TXT',
          'MVP - Frontend: Optimized PII Detection',
          'MVP - Frontend: Encrypted portable workspace',
          'MVP - Frontend: Optimized interface for guest users',
          'MVP - Browser extension',
          'MVP - Deployment',
          'Presentation',
        ]
      }
    ]
  },
  {
    id: 'milestone-4+',
    name: 'MS4+',
    link: '/docs/milestones/milestone4plus',
    phases: [
      {
        date: '16 december+',
        tasks: [
          'User Guide',
          'Differenciation between no login required system and full system with login: Login Page & Authentication',
          'Implementation of reverse anonymization option',
          'Expand the anonymization: Images & Multilingual support and selection of specific areas for anonymization',
          'Optimization',
          'Testing: Usability & Stress',
          'Final Deployment',
          'Students@DETI',
        ]
      }
    ]
  }
];
