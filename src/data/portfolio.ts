export interface ProjectImage {
  src: string;
  alt: string;
  credit: string;
  width: number;
  height: number;
}

export interface Project {
  id: string;
  title: string;
  category: string;
  description: string;
  stack: string[];
  features: string[];
  challenge: string;
  architecture: string;
  repo?: string;
  live?: string;
  caseStudy?: string;
  status: string;
  images: ProjectImage[];
}

export interface Experience {
  organisation: string;
  role: string;
  dates: string;
  district?: 'network' | 'ai';
  summary: string;
  highlights: string[];
  skills: string[];
}

const portfolio = 'https://yashroushan.github.io/portfolio-website/engineering/';
const github = 'https://github.com/YashRoushan';

export const profile = {
  name: 'Yash Roushan',
  title: 'Software Engineer',
  location: 'Halifax, Nova Scotia',
  intro: 'I build full-stack applications and AI tools in Halifax. My work spans the interfaces people use, the APIs behind them and the networks that keep them connected.',
  skills: ['TypeScript', 'JavaScript', 'Python', 'Java', 'SQL', 'React', 'Node.js', 'Express', 'FastAPI', 'PostgreSQL', 'Prisma', 'MongoDB', 'Git', 'Docker', 'Azure', 'SolarWinds', 'Cisco ISE', 'ServiceNow', 'Power Automate', 'Power BI', 'Ollama', 'Model evaluation'],
  contacts: [
    { label: 'GitHub', href: github },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/yash-roushan-8636a1242/' },
    { label: 'Engineering portfolio', href: portfolio },
    { label: 'Email', href: 'mailto:yashroushan@dal.ca' },
    { label: 'Résumé', href: portfolio + 'resume/' },
  ],
};

export const projects: Project[] = [
  {
    id: 'stock', title: 'Stock Portfolio Tracker', category: 'Financial software',
    description: 'Stock Atlas turns a ledger of buys, sales, fees and dividends into a view of what an investor owns and how those positions have performed.',
    stack: ['React', 'TypeScript', 'Express', 'Prisma', 'PostgreSQL', 'Docker'],
    features: ['Calculates average cost, realised gains and unrealised changes from dated trades.', 'Shows portfolio allocation, dividend income and holdings history.', 'Provides a guest demo with labelled illustrative USD prices.'],
    challenge: 'A partial sale changes both the cost basis and realised gains. Computing from dated trades, including fees, keeps the figures consistent.',
    architecture: 'The React dashboard reads an authenticated Express API. Prisma models users, trades, dividends and daily closes in PostgreSQL. Quote providers sit behind a cache.',
    repo: github + '/Stock-Portfolio-Tracker', live: 'https://yash-stock-portfolio-tracker.yashroushan.chatgpt.site/sample',
    caseStudy: portfolio + 'work/stock-portfolio-tracker/', status: 'Live demo · sample portfolio',
    images: [
      { src: 'projects/stock-dashboard.webp', width: 1100, height: 508, alt: 'Stock Atlas dashboard with sample holdings value and figures for cost basis, gains and dividends.', credit: 'Project repository capture using sample holdings.' },
      { src: 'projects/stock-holdings.webp', width: 1000, height: 786, alt: 'Stock Atlas holdings table and allocation chart below the historical valuation graph.', credit: 'Project repository capture with illustrative prices.' },
    ],
  },
  {
    id: 'tasks', title: 'Productivity Task Manager', category: 'Productivity software',
    description: 'Task Planner keeps a board, checklists and calendar in sync. A visitor can try the hosted workspace, change tasks and return to the same board.',
    stack: ['React', 'TypeScript', 'Node.js', 'Express', 'MongoDB', 'Cloudflare D1'],
    features: ['Organises work into three board states, with priorities and checklists.', 'Shows due dates in a calendar and completion trends in a dashboard.', 'Saves changes in isolated guest workspaces in the public demo.'],
    challenge: 'Edits have to survive a refresh, appear across multiple views and stay isolated from other guests.',
    architecture: 'The original MERN edition uses React, Express and MongoDB. The hosted edition connects the React interface to a Cloudflare Workers REST API and D1.',
    repo: github + '/To-Do-App', live: 'https://yash-task-planner.yashroushan.chatgpt.site/',
    caseStudy: portfolio + 'work/task-planner/', status: 'Live demo · guest workspace',
    images: [
      { src: 'projects/task-board.webp', width: 1090, height: 550, alt: 'Task Planner with example cards arranged across To Do, In Progress and Done.', credit: 'Public guest workspace from Yash’s engineering portfolio.' },
      { src: 'projects/task-analytics.webp', width: 1080, height: 675, alt: 'Task dashboard with completion counts, a time-by-tag chart and weekly activity.', credit: 'Local React application captured with synthetic analytics.' },
    ],
  },
  {
    id: 'chatbot', title: 'Local IT Help Desk Chatbot', category: 'Applied AI',
    description: 'A campus support assistant looks up common IT questions in curated resources before handing open-ended requests to a local language model.',
    stack: ['Python', 'FastAPI', 'Ollama', 'REST APIs'],
    features: ['Matches support questions to relevant campus links.', 'Keeps separate, short-lived conversations with a reset control.', 'Provides a browser demo with curated answers and optional on-device inference.'],
    challenge: 'A visitor asking for Wi-Fi setup needs the support resource. The matcher can retrieve the right link even when a model is unavailable.',
    architecture: 'FastAPI serves the browser chat and JSON API. Known intents use curated responses, while unrecognised questions go to the local Ollama service. The separate public demo runs in a browser.',
    repo: github + '/localchatbot', live: portfolio + 'demos/helpdesk/',
    caseStudy: portfolio + 'work/local-it-help-desk/', status: 'Browser demo · local source available',
    images: [{ src: 'projects/helpdesk-resources.webp', width: 977, height: 486, alt: 'The help desk answers an eduroam question with a Dalhousie wireless-support link.', credit: 'Browser demo from Yash’s engineering portfolio.' }],
  },
  {
    id: 'chess', title: 'DalChess', category: 'Tournament software · team project',
    description: 'A university team built tournament administration software. I contributed registration, data views and administrative workflows for organisers.',
    stack: ['React', 'JavaScript', 'Node.js', 'Express', 'MySQL'],
    features: ['Displays tournaments with search, price and date filters.', 'Supports registration and administrative record updates.', 'Presents tournament standings and pairings.'],
    challenge: 'Organisers needed registrations, standings and pairings to agree across the interface, services and stored data.',
    architecture: 'React pages communicate with Express REST endpoints and a MySQL database. My contribution included data-display work and cross-layer debugging.',
    status: 'University team project · archived interface',
    images: [{ src: 'projects/dalchess-filters.webp', width: 1040, height: 238, alt: 'DalChess tournaments page with search and date filters above three event names.', credit: 'Archived team interface with sample responses, cropped to the tournament controls.' }],
  },
  {
    id: 'quickcash', title: 'Quick Cash Android Marketplace', category: 'Android development · team project',
    description: 'A team-built Android app connects people posting short-term jobs with applicants looking for work nearby.',
    stack: ['Java', 'Android SDK', 'Firebase', 'Espresso', 'JUnit'],
    features: ['Supports posting jobs and applying for short-term work.', 'Includes location-aware search and user preferences.', 'My contributions covered listing workflows, payment-form validation and Android UI tests.'],
    challenge: 'Location and form inputs need checks before a search or listing can proceed. The team exercised Android workflows through interface tests.',
    architecture: 'The Java Android app uses Firebase authentication and storage. Espresso and UI Automator exercise the interface.',
    caseStudy: portfolio + '#more-projects', status: 'University team project · Android',
    images: [{ src: 'projects/quickcash-dashboard.webp', width: 750, height: 304, alt: 'Quick Cash dashboard with Find Jobs, My Preference, My PayPal and View Stats controls.', credit: 'Read-only Android emulator capture. Listing retrieval was disabled for this capture.' }],
  },
];

export const experience: Experience[] = [
  {
    organisation: 'IMP Solutions', role: 'Tier 1 IT Analyst', dates: 'Dec 2026 – present', district: 'network',
    summary: 'I work on the Network Operations Centre (NOC) team in Halifax, providing first-line IT support to Managed Services clients.',
    highlights: [
      'Triage support requests and help users troubleshoot hardware, software and connectivity problems remotely.',
      'Record symptoms, troubleshooting steps and results in each ticket. Escalate unresolved issues with those notes.',
    ],
    skills: ['IT support', 'Incident triage', 'Remote troubleshooting', 'Ticket documentation'],
  },
  {
    organisation: 'Outlier AI', role: 'AI Trainer & Coding Evaluator (Freelance)', dates: 'Sep 2026 – present', district: 'ai',
    summary: 'I compare AI-generated solutions to Java and computer science problems and explain which answer is stronger and why.',
    highlights: [
      'Design coding tasks, test cases and scoring rubrics for data structures, algorithms, object-oriented programming and debugging.',
      'Check that each solution follows the prompt, handles edge cases and runs correctly, efficiently and securely.',
      'Rank responses side by side and write structured feedback on flawed reasoning, invented facts and insecure code.',
      'Use Model Context Protocol (MCP) tools to test how coding agents handle prompts and failure cases.',
    ],
    skills: ['Java', 'Model evaluation', 'Code review', 'Debugging', 'MCP'],
  },
  {
    organisation: 'Irving Oil', role: 'Systems Analyst Co-op (Solutions Analyst)', dates: 'Jan – Apr 2026',
    summary: 'I mapped Azure migration dependencies and translated feedback from operational teams into workflow changes.',
    highlights: ['Investigated 29 systems and traced links between applications, network services and integrations.', 'Analysed Paperless Pilot feedback and application dependencies for an Adobe-to-Tungsten migration.'],
    skills: ['Azure', 'Systems analysis', 'Requirements gathering'],
  },
  {
    organisation: 'Irving Oil', role: 'Network Analyst Co-op', dates: 'Sep 2025 – Jan 2026', district: 'network',
    summary: 'I worked on monitoring and inventory so infrastructure teams could investigate incidents with better records.',
    highlights: ['Built three SolarWinds dashboards and audited 319 Cisco ISE nodes.', 'Updated 37 network maps and mapped Azure cloud networks.'],
    skills: ['SolarWinds', 'SWQL', 'Cisco ISE', 'ServiceNow', 'Azure'],
  },
  {
    organisation: 'Empovation / Worsship', role: 'Backend Developer', dates: 'Jun – Dec 2025',
    summary: 'I built API endpoints and SQL schemas for member records and scheduling in a distributed development team.',
    highlights: ['Connected React screens to SQL-backed Express services.', 'Added request validation and reviewed code with other developers.'],
    skills: ['Node.js', 'Express', 'SQL', 'Git'],
  },
  {
    organisation: 'Dalhousie University', role: 'IT Technical Assistant Co-op · Technical Helpdesk', dates: 'Jan – Apr 2025',
    summary: 'I supported students and staff with account, connectivity and device incidents and automated repetitive support work.',
    highlights: ['Diagnosed authentication, DHCP and audiovisual issues.', 'Used SQL and Power Automate for support workflows and wrote handover guidance.'],
    skills: ['IT support', 'DHCP', 'SQL', 'Power Automate'],
  },
  {
    organisation: 'Dresma', role: 'Data Analyst Intern', dates: 'Dec 2021 – Sep 2022',
    summary: 'I analysed product data and prepared Excel and Power BI reports for stakeholder reviews.',
    highlights: ['Examined extract, transform and load workflows.', 'Converted product data into reporting views.'],
    skills: ['Excel', 'Power BI', 'ETL'],
  },
];

export const education = {
  institution: 'Dalhousie University', degree: 'Bachelor of Computer Science', dates: 'Sep 2022 – Sep 2026',
  summary: 'I studied computer science in Halifax and applied it through team software projects, systems coursework and campus IT support.',
  achievements: ['GPA 3.94 / 4.30', 'Dean’s List', 'Sexton Scholar'],
  topics: ['Data structures and algorithms', 'Software engineering', 'Operating systems and concurrent programming', 'Databases and server-side programming', 'Computer networking', 'Web and mobile development'],
};
