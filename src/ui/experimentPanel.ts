import { completeExhibit } from '../core/storage';
import { experience } from '../data/portfolio';
import { exhibits, mountExhibit } from '../exhibits';
import { action, element } from '../exhibits/elements';

type OpenPanel = (id: string) => void;

function careerNote(district: 'network' | 'ai') {
  const roles = experience.filter((entry) => entry.district === district);
  if (!roles.length) return;
  const note = element('aside', 'ex-career');
  for (const [index, role] of roles.entries()) {
    const title = role.organisation + ' · ' + role.role;
    const facts = element('p', '', role.summary);
    const details = element('details');
    if (index === 0) {
      note.append(element('strong', '', title), facts);
      details.append(element('summary', '', 'Responsibilities'));
    } else {
      details.append(element('summary', '', title), facts);
    }
    const duties = element('ul');
    for (const duty of role.highlights) duties.append(element('li', '', duty));
    details.append(duties);
    note.append(details);
  }
  return note;
}

/** The caller disposes the previous panel before replacing its contents. */
export function renderExperimentPanel(host: HTMLElement, id: string, open: OpenPanel): () => void {
  const shell = element('section', 'experiment-panel');
  host.replaceChildren(shell);
  const selected = exhibits.find((exhibit) => exhibit.id === id);
  if (!selected) {
    shell.classList.add('ei-exhibit', 'ex-directory');
    shell.append(element('h3', 'ex-heading', id === 'ai' ? 'AI Research Laboratory' : 'Experiment gallery'));
    if (id === 'ai') {
      const note = careerNote('ai');
      if (note) shell.append(note);
    }
    shell.append(
      element('p', 'ex-intro', 'These four interactive demonstrations were built for Engineering Island.'),
    );
    const cards = element('div', 'ex-catalogue');
    for (const exhibit of exhibits) {
      const button = action(exhibit.title, () => open(exhibit.id));
      const title = element('strong', '', exhibit.title);
      const summary = element('span', '', exhibit.summary);
      button.classList.add('ex-exhibit-entry');
      button.replaceChildren(title, summary);
      cards.append(button);
    }
    shell.append(cards);
    return () => shell.remove();
  }

  const nav = element('div', 'ex-panel-nav');
  nav.append(action('All experiments', () => open('experiments')));
  shell.append(nav);
  if (selected.id === 'network') {
    const note = careerNote('network');
    if (note) shell.append(note);
  }
  const station = element('div', 'ex-mounted');
  shell.append(station);

  const record = (event: Event) => {
    if ((event as CustomEvent<{ id?: string }>).detail?.id === selected.id) completeExhibit(selected.id);
  };
  station.addEventListener('island:exhibit-complete', record);
  const dispose = mountExhibit(station, selected.id);
  return () => {
    station.removeEventListener('island:exhibit-complete', record);
    dispose();
    shell.remove();
  };
}
