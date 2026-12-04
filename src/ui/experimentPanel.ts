import { completeExhibit } from '../core/storage';
import { experience } from '../data/portfolio';
import { exhibits, mountExhibit } from '../exhibits';
import { action, element } from '../exhibits/elements';

type OpenPanel = (id: string) => void;

function careerNote(network: boolean) {
  const role = experience.find((entry) =>
    network
      ? entry.organisation === 'Irving Oil' && entry.role === 'Network Analyst Co-op'
      : entry.organisation === 'Outlier AI',
  );
  if (!role) return;
  const note = element('aside', 'ex-career');
  const title = element('strong', '', role.role + ' · ' + role.organisation);
  const facts = element('p', '', role.summary);
  note.append(title, facts);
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
      const note = careerNote(false);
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
    const note = careerNote(true);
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
