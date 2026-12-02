// Everything a visitor reads lives here. Edit this file to update the portfolio.

export const GH_USER = 'WilliamDFraser';

export const PROFILE = {
  name: 'William (Will) Domingue-Fraser',
  className: 'IT Technician',
  school: 'John Abbott College · DEC Computer Science, 2027',
  languages: 'English · French (bilingual)',
  status: 'Open to work · on-site or hybrid, Quebec',
  about: [
    "I'm a Computer Science Technology student with hands-on IT technician experience. I troubleshoot hardware, software and network issues, and I'm known for being reliable and communicating clearly. I like building practical technical solutions, from database systems to full-stack applications.",
    'Outside of tech I collect trading cards. Playing a monster-collecting game on an old handheld as a kid is a big part of why this portfolio looks the way it does.'
  ],
  currently: [
    'Finishing my DEC in Computer Science (May 2027)',
    'Building websites and full-stack projects',
    'Tinkering with Raspberry Pi and IoT hardware'
  ]
};

// Skill "types" and their badge colours
export const TYPES = {
  NETWORK: '#3a9bd0', SCRIPTING: '#4bab5d', SYSTEMS: '#7f6bd8', IOT: '#4fb8cf',
  SECURITY: '#d64f4c', DATA: '#e0912b', SUPPORT: '#c9a21f', DEV: '#cc5fa3', COMMS: '#5f8f4a'
};

// Tech Dex entries. The creature sprite is generated from the name.
export const SKILLS = [
  { n: 'Fixel',    t: 'SUPPORT',  lv: 38, what: 'Hardware installation and troubleshooting hardware, software and network issues' },
  { n: 'Kernock',  t: 'SYSTEMS',  lv: 32, what: 'Servers, IT management and IT service management across labs of 30+ desktops' },
  { n: 'Pingrot',  t: 'NETWORK',  lv: 26, what: 'Diagnosing connectivity problems across lab machines and devices' },
  { n: 'Firewyrm', t: 'SECURITY', lv: 24, what: 'Threat and vulnerability management, security awareness (Microsoft cert)' },
  { n: 'Picobot',  t: 'IOT',      lv: 28, what: 'IoT robots built and programmed on Raspberry Pi Pico boards' },
  { n: 'Querion',  t: 'DATA',     lv: 25, what: 'MongoDB and designing database systems' },
  { n: 'Codlet',   t: 'DEV',      lv: 27, what: 'TypeScript, Python and C++ for full-stack apps and websites' },
  { n: 'Bilingo',  t: 'COMMS',    lv: 40, what: 'Clear communication and customer service, fluent in English and French' }
];

export const TOOLBELT = [
  'TypeScript', 'Python', 'C++', 'MongoDB', 'Raspberry Pi Pico', 'Internet of Things', 'Servers',
  'IT Service Management', 'IT Management', 'Computer Hardware Installation',
  'Threat & Vulnerability Management', 'Information Security Awareness', 'English / French'
];

// repo is "owner/name" on GitHub
export const PROJECTS = [
  {
    name: 'PhishGuard', repo: 'WilliamDFraser/PhishGuard', lang: 'TypeScript · Chrome extension', t: 'SECURITY',
    desc: 'Scores how safe an email is from 0 to 100 and explains why, right above the message in Gmail and Outlook. Checks run locally: lookalike sender domains, SPF/DKIM/DMARC, disguised links, pressure language and risky attachments, with an optional AI second opinion.'
  },
  {
    name: 'Logic Gate', repo: 'JAC-CS-Game-Programming-F26/game-programming-final-project-group-11', lang: 'JavaScript · browser game', t: 'DEV',
    desc: 'A computer-science themed trading card game. Spend Data to play Student cards, fight an AI opponent over a single Server, and open booster packs with rarity odds. I built the combat system and the AI opponent, which predicts fights before it attacks. Team project with Briana Bariteau.'
  },
  {
    name: 'Idle Alchemist', repo: 'sarah-xq/ClickerAdventureButBetter', lang: 'Kotlin · Jetpack Compose · Android', t: 'DEV',
    desc: 'An idle clicker game for Android: craft by tapping, hire help, automate production and clear level goals across biomes. Includes achievements, a grimoire, a codex and Firebase. Team project with Sarah Soucy.'
  }
];

// Certifications and awards. ok:false shows an empty slot.
export const BADGES = [
  { n: 'Cybersecurity Essentials', s: 'Microsoft & LinkedIn · Aug 2025', c: '#d64f4c', ok: true },
  { n: 'Cybersecurity Terminology', s: 'LinkedIn · Aug 2025', c: '#3a9bd0', ok: true },
  { n: 'Kiwanis Bursary', s: 'John Abbott College · May 2026', c: '#e0912b', ok: true },
  { n: 'Dale Corey Memorial', s: 'MVSBF · May 2024', c: '#7f6bd8', ok: true },
  { n: 'ETSB Commissioners Scholarship', s: 'MVSBF · May 2024', c: '#4bab5d', ok: true },
  { n: 'Tag Team Foundation Scholarship', s: 'Full ride · MVSBF · May 2024', c: '#c9a21f', ok: true },
  { n: '???', ok: false },
  { n: '???', ok: false }
];

export const QUESTS = [
  { when: 'JUN 2026 – NOW', ttl: 'Website Development · Jaggers Boutique', d: 'Web development for a Quebec gift and collectibles boutique. Hybrid.' },
  { when: 'AUG 2025 – JUN 2026', ttl: 'Junior IT Technician · John Abbott College', d: 'Managed labs with 30+ desktops, built IoT robots and programmed Raspberry Pi Picos, and helped students and professors with technical issues.' },
  { when: 'AUG 2024 – MAY 2027', ttl: 'DEC, Computer Science · John Abbott College', d: 'Computer Science Technology program: programming, databases, hardware and full-stack development.' },
  { when: '2019 – 2024', ttl: 'Massey-Vanier High School', d: 'Graduated with honours. Member of the Raspberry Pi Club.' }
];

// Add an email here as { k: 'EMAIL', v: 'you@example.com' } when you want one public.
export const CONTACT = [
  { k: 'GITHUB', v: 'github.com/' + GH_USER, href: 'https://github.com/' + GH_USER },
  { k: 'LINKEDIN', v: 'linkedin.com/in/william-domingue-fraser', href: 'https://www.linkedin.com/in/william-domingue-fraser/' }
];

// Lines that use the visitor's name are functions.
export const INTRO = name => [
  `Welcome to BYTE TOWN, ${name}!`,
  'This town is the portfolio of Will Domingue-Fraser, an IT technician and Computer Science student.',
  "Will is at home in the green house. The other buildings hold his skills, projects, experience and certs.",
  'Walk through a door to go inside, then walk up to things and press E. Press M any time for the town map.'
];
export const WELCOME_BACK = name => [`Welcome back to BYTE TOWN, ${name}! Press M for the town map.`];

export const WILL_TEXT = name => [
  `Hey ${name}! I'm Will. Thanks for stopping by.`,
  "I'm an IT technician and a Computer Science student at John Abbott College. I fix computers, look after labs full of desktops, and build software.",
  'My skills are in the IT Lab, my projects are in the Repo Library, and my work history is at Help Desk HQ.',
  "Here's my trainer card. Come say hi on LinkedIn!"
];

export const SIGN_TEXT = ['BYTE TOWN', 'Population: one IT tech, eight skill creatures, and a lot of patch cables.'];
export const NPC_TEXT = [
  "Will is usually at home in the green house. He's friendly, go say hi!",
  'The Repo Library is my favourite spot. Every project in there links straight to GitHub.',
  'The IT Lab up north keeps the Tech Dex. Go check how many skills he has caught!'
];
export const POND_TEXT = ['The water is calm. Not a single packet lost.'];
