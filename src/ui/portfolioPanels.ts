import { award, inspectProject } from '../core/storage';
import { education, experience, profile, projects, type Project, type ProjectImage } from '../data/portfolio';
import { element } from '../exhibits/elements';
import './portfolioPanels.css';

type OpenPanel = (id: string) => void;
const asset = (path: string) => import.meta.env.BASE_URL + path;
const staticPortfolio = asset('portfolio.html');

function button(label: string, click: () => void, extra = '') {
  const control = element('button', 'pf-action ' + extra, label);
  control.type = 'button';
  control.addEventListener('click', click);
  return control;
}

function link(label: string, href: string, extra = '') {
  const a = element('a', 'pf-action ' + extra, label);
  a.href = href;
  if (href.startsWith('http') || href === staticPortfolio || href.startsWith(staticPortfolio + '#')) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  return a;
}

function list(items: readonly string[], cls = 'pf-list') {
  const ul = element('ul', cls);
  for (const item of items) ul.append(element('li', '', item));
  return ul;
}

function imageFor(item: ProjectImage, eager = false) {
  const image = element('img');
  image.src = asset(item.src);
  image.alt = item.alt;
  image.width = item.width;
  image.height = item.height;
  image.decoding = 'async';
  image.loading = eager ? 'eager' : 'lazy';
  return image;
}

function title(root: HTMLElement, kicker: string, label: string, intro = '') {
  root.append(element('p', 'pf-kicker', kicker), element('h2', 'pf-title', label));
  if (intro) root.append(element('p', 'pf-lead', intro));
}

function gallery(project: Project) {
  const box = element('figure', 'pf-gallery');
  const frame = element('a', 'pf-image-link');
  frame.target = '_blank';
  frame.rel = 'noopener noreferrer';
  const caption = element('figcaption');
  const controls = element('div', 'pf-gallery-controls');
  const counter = element('span', 'pf-page');
  counter.setAttribute('aria-live', 'polite');
  let active = 0;
  function show(index: number) {
    active = (index + project.images.length) % project.images.length;
    const item = project.images[active];
    frame.href = asset(item.src);
    frame.setAttribute('aria-label', 'Open full screenshot: ' + item.alt);
    frame.replaceChildren(imageFor(item, true));
    caption.textContent = item.credit;
    counter.textContent = (active + 1) + ' / ' + project.images.length;
  }
  show(0);
  box.append(frame, caption);
  if (project.images.length > 1) {
    controls.append(button('Previous image', () => show(active - 1)), counter, button('Next image', () => show(active + 1)));
    box.append(controls);
  }
  return box;
}

function projectsIndex(root: HTMLElement, open: OpenPanel) {
  title(root, 'Software District', 'Project exhibitions');
  const tiles = element('div', 'pf-tiles');
  for (const p of projects) {
    const tile = button('', () => open(p.id), 'pf-tile');
    const text = element('span', 'pf-tile-copy');
    const name = element('strong', '', p.title);
    const category = element('span', '', p.category);
    text.append(name, category);
    if (p.images.length) {
      const image = imageFor(p.images[0]);
      image.alt = '';
      tile.append(image);
    }
    tile.append(text);
    tiles.append(tile);
  }
  root.append(tiles);
}

function projectPanel(root: HTMLElement, project: Project, open: OpenPanel) {
  const index = projects.indexOf(project);
  const back = button('All projects', () => open('projects'), 'pf-back');
  root.append(back);
  title(root, project.category, project.title, project.description);
  root.append(list(project.stack, 'pf-tags'));
  const actions = element('div', 'pf-actions');
  if (project.live) actions.append(link('Open demo', project.live, 'pf-primary'));
  if (project.repo) actions.append(link('GitHub repository', project.repo));
  if (project.caseStudy) {
    actions.append(link(project.id === 'quickcash' ? 'Portfolio entry' : 'Case study', project.caseStudy));
  } else {
    actions.append(link('Portfolio entry', staticPortfolio + '#' + project.id));
  }
  root.append(actions);
  if (project.images.length) root.append(gallery(project));
  root.append(element('h3', '', 'Features'), list(project.features), element('h3', '', 'Technical challenge'),
    element('p', '', project.challenge), element('h3', '', 'Architecture'), element('p', '', project.architecture),
    element('p', 'pf-status', project.status));
  const next = element('nav', 'pf-actions pf-project-nav');
  next.setAttribute('aria-label', 'Project navigation');
  const previous = projects[(index + projects.length - 1) % projects.length];
  const following = projects[(index + 1) % projects.length];
  const prevButton = button('Previous project', () => open(previous.id));
  const nextButton = button('Next project', () => open(following.id));
  prevButton.title = previous.title;
  nextButton.title = following.title;
  next.append(prevButton, nextButton);
  root.append(next);
  inspectProject(project.id);
}

function careerPanel(root: HTMLElement) {
  title(root, 'Career Avenue', 'Professional experience');
  const timeline = element('ol', 'pf-timeline');
  for (const entry of experience) {
    const item = element('li');
    const details = element('details');
    const summary = element('summary');
    const meta = element('span', 'pf-role-meta', entry.dates);
    const employer = element('strong', '', entry.organisation);
    summary.append(employer, element('span', 'pf-role', entry.role), meta);
    details.append(summary, element('p', '', entry.summary), list(entry.highlights), list(entry.skills, 'pf-tags'));
    details.addEventListener('toggle', () => { if (details.open) award('history'); });
    item.append(details);
    timeline.append(item);
  }
  root.append(timeline);
}

function educationPanel(root: HTMLElement) {
  title(root, 'Education Centre', education.degree, education.summary);
  root.append(element('h3', '', education.institution), element('p', 'pf-status', education.dates),
    element('h3', '', 'Academic achievements'), list(education.achievements, 'pf-tags'),
    element('h3', '', 'Areas of study'), list(education.topics));
}

function profilePanel(root: HTMLElement, welcome: boolean, open: OpenPanel) {
  title(root, welcome ? 'Welcome Plaza' : 'About the engineer', profile.name);
  const identity = element('div', 'pf-identity');
  const portrait = element('img', 'pf-portrait');
  portrait.src = asset('projects/yash-portrait.webp');
  portrait.alt = 'Yash Roushan standing on stone steps';
  portrait.width = 360;
  portrait.height = 450;
  const info = element('div');
  info.append(element('strong', '', profile.title), element('p', '', profile.location), element('p', '', profile.intro));
  identity.append(portrait, info);
  root.append(identity);
  const actions = element('div', 'pf-actions');
  if (welcome) {
    root.append(element('h3', '', 'Island directory'), element('p', '', 'Follow the signs along the road and use Interact at a marked stop. The map shows the district entrances and can take you directly to one.'));
    actions.append(button('Island map', () => open('map'), 'pf-primary'), button('Driving controls', () => open('controls')));
  } else {
    root.append(element('h3', '', 'Technical skills'), list(profile.skills, 'pf-tags'));
  }
  actions.append(button('Projects', () => open('projects')), button('Career Avenue', () => open('career')), button('Education Centre', () => open('education')), button('Contact Harbour', () => open('harbour')), link('Browse portfolio', staticPortfolio));
  root.append(actions);
}

function harbourPanel(root: HTMLElement) {
  title(root, 'Contact Harbour', 'Contact Yash', profile.title + ' · ' + profile.location);
  const links = element('div', 'pf-contacts');
  for (const contact of profile.contacts) {
    const name = contact.label === 'Email' ? contact.href.replace(/^mailto:/, '') : contact.label;
    links.append(link(name, contact.href, contact.label === 'Email' ? 'pf-primary' : ''));
  }
  root.append(links, link('Browse the portfolio without driving', staticPortfolio));
}

/** Render only the contents of the caller’s accessible dialog. */
export function renderPortfolioPanel(host: HTMLElement, id: string, open: OpenPanel): void {
  const root = element('section', 'pf-panel');
  host.replaceChildren(root);
  const project = projects.find((p) => p.id === id);
  if (project) return projectPanel(root, project, open);
  switch (id) {
    case 'projects':
    case 'software': return projectsIndex(root, open);
    case 'career': return careerPanel(root);
    case 'education': return educationPanel(root);
    case 'contact':
    case 'harbour': return harbourPanel(root);
    case 'plaza':
    case 'about': return profilePanel(root, id === 'plaza', open);
    default: return projectsIndex(root, open);
  }
}
