import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { education, experience, profile, projects } from '../src/data/portfolio.ts';

const escape = (value) =>
  String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
const tagList = (items) => '<ul class="tags">' + items.map((item) => '<li>' + escape(item) + '</li>').join('') + '</ul>';
const list = (items) => '<ul class="feature-list">' + items.map((item) => '<li>' + escape(item) + '</li>').join('') + '</ul>';
const anchor = (label, href, classes = '') =>
  '<a class="' + escape(classes) + '" href="' + escape(href) + '">' + escape(label) + '</a>';
const gallery = (image) => '<figure><a href="./' + escape(image.src) + '"><img loading="lazy" decoding="async" width="' + image.width + '" height="' + image.height + '" src="./' + escape(image.src) + '" alt="' + escape(image.alt) + '"></a><figcaption>' + escape(image.credit) + '</figcaption></figure>';
const sectionHeading = (title, id) => '<h2 id="' + id + '">' + escape(title) + '</h2>';
const projectCards = projects.map((project) => {
  const [cover, ...otherImages] = project.images;
  const actions = [
    project.live && anchor('Open demo', project.live, 'button when-primary'),
    project.repo && anchor('Source code', project.repo),
    project.caseStudy && anchor(project.id === 'quickcash' ? 'Portfolio entry' : 'Case study', project.caseStudy),
  ].filter(Boolean).join('');
  return '<article id="' + escape(project.id) + '" class="project"><div class="project-copy">'
    + '<p class="eyebrow">' + escape(project.category) + '</p><h3>' + escape(project.title) + '</h3><p>' + escape(project.description) + '</p>'
    + tagList(project.stack) + (actions ? '<div class="actions">' + actions + '</div>' : '')
    + '</div><div class="cover">' + gallery(cover) + '</div>'
    + '<details class="project-details"><summary>Engineering notes<span class="sr-only"> for ' + escape(project.title) + '</span></summary>'
    + '<div class="detail-grid"><div><h4>Challenge</h4><p>' + escape(project.challenge) + '</p>'
    + '<h4>Architecture</h4><p>' + escape(project.architecture) + '</p></div><div><h4>Features</h4>' + list(project.features)
    + '<h4>Project status</h4><p>' + escape(project.status) + '</p></div></div>'
    + otherImages.map(gallery).join('') + '</details></article>';
}).join('\n');
const career = experience.map((entry) => '<li><div class="career-date">' + escape(entry.dates) + '</div><div><p class="eyebrow">'
  + escape(entry.organisation) + '</p><h3>' + escape(entry.role) + '</h3><p>' + escape(entry.summary) + '</p>'
  + list(entry.highlights) + tagList(entry.skills) + '</div></li>').join('\n');
const mark = '<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><rect x="1" y="1" width="38" height="38" rx="10" fill="#133842"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M8 25 17 13l4 8 3-5 7 9Z" stroke="#fff4da" stroke-width="1.8"/><path d="M7 29c3-2 5 2 8 0s5 2 8 0 5 2 9 0" stroke="#8bd1bd" stroke-width="1.6"/></g><circle cx="26.3" cy="11.2" r="2.2" fill="#f49966"/></svg>';
const nav = [['Projects', 'projects'], ['Experience', 'experience'], ['Education', 'education'], ['Skills', 'skills'], ['Contact', 'contact']];
const page = `<!doctype html>
<html lang="en-CA">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#f7f5ed">
  <meta name="description" content="Yash Roushan’s engineering portfolio. Explore software projects, AI tools, network operations experience and computer science education in Halifax, Nova Scotia.">
  <title>Yash Roushan · Engineering Portfolio</title>
  <link rel="stylesheet" href="/portfolio.css">
</head>
<body>
  <a class="skip" href="#main">Skip to portfolio</a>
  <header class="page-header"><div class="inner nav-wrap"><a class="brand" href="./">${mark}<span>Engineering Island</span></a>
  <nav aria-label="Portfolio navigation">${nav.map(([label, id]) => anchor(label, '#' + id)).join('')}</nav></div></header>
  <main class="inner" id="main">
    <section class="hero" aria-labelledby="name"><div class="hero-copy"><p class="eyebrow">Engineering portfolio</p>
    <h1 id="name">${escape(profile.name)}</h1>
    <p class="identity">${escape(profile.title)} <span aria-hidden="true">/</span> ${escape(profile.location)}</p>
    <p class="intro">${escape(profile.intro)}</p>
    <div class="actions">${anchor('View projects', '#projects', 'button when-primary')}${anchor('Read résumé', profile.contacts.find((item) => item.label === 'Résumé').href)}</div></div>
    <figure class="portrait"><img width="360" height="450" src="./projects/yash-portrait.webp" alt="Yash Roushan on stone steps in Halifax" fetchpriority="high"></figure></section>
    <section aria-labelledby="projects" class="page-section">${sectionHeading('Selected projects', 'projects')}${projectCards}</section>
    <section aria-labelledby="experience" class="page-section">${sectionHeading('Experience', 'experience')}<ol class="career">${career}</ol></section>
    <section aria-labelledby="education" class="page-section education">${sectionHeading('Education', 'education')}
      <div class="edu-layout"><div><p class="eyebrow">${escape(education.institution)}</p><h3>${escape(education.degree)}</h3><p class="career-date">${escape(education.dates)}</p><p>${escape(education.summary)}</p>
      <h4>Academic achievements</h4>${tagList(education.achievements)}</div>
      <div><h4>Coursework and technical areas</h4>${list(education.topics)}</div></div></section>
    <section aria-labelledby="skills" class="page-section">${sectionHeading('Technical skills', 'skills')}${tagList(profile.skills)}</section>
    <section aria-labelledby="contact" class="page-section contact">${sectionHeading('Contact', 'contact')}
      <p><a class="mail" href="mailto:yashroushan@dal.ca">yashroushan@dal.ca</a></p><div class="actions">${profile.contacts.filter((item) => item.label !== 'Email').map((item) => anchor(item.label, item.href)).join('')}</div></section>
  </main>
  <footer><div class="inner foot"><span>Yash Roushan · Halifax, Nova Scotia</span><span>${anchor('Asset credits', './credits.txt')} · ${anchor('Return to the island', './')}</span></div></footer>
</body>
</html>
`;

const destination = fileURLToPath(new URL('../portfolio.html', import.meta.url));
if (process.argv.includes('--check')) {
  if (readFileSync(destination, 'utf8') !== page) {
    throw new Error('portfolio.html is stale. Run node scripts/generate-portfolio.mjs.');
  }
} else {
  writeFileSync(destination, page);
}
