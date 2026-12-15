// The portfolio content lives in _data/*.yml. Jekyll builds it into js/data.js;
// this file maps it to the names the game uses and holds the game's own dialog lines.
import { DATA } from './data.js';

export const GH_USER = 'WilliamDFraser';
export const PROFILE = { ...DATA.profile, className: DATA.profile.role };
export const TYPES = DATA.skills.types;
export const SKILLS = DATA.skills.dex;
export const TOOLBELT = DATA.skills.toolbelt;
export const PROJECTS = DATA.projects;
export const BADGES = DATA.experience.badges;
export const QUESTS = DATA.experience.quests;
export const CONTACT = DATA.contact;
export const BEYOND = DATA.experience.beyond;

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
