import './exhibits.css';
import { element } from './elements';
import { fieldGuide } from './field-guide';
import { network } from './network';
import { pathfinder } from './pathfinder';
import { tidepool } from './tidepool';
export const exhibits = [
  {
    id: 'pathfinder',
    title: 'Harbour Pathfinder',
    district: 'AI Research Laboratory',
    summary: 'Chart a shipping route around reefs using two shortest-path algorithms.',
  },
  {
    id: 'tidepool',
    title: 'Tidepool Automaton',
    district: 'AI Research Laboratory',
    summary: 'Seed a culture and watch Conway’s cellular rules shape its population.',
  },
  {
    id: 'network',
    title: 'Harbour Telemetry',
    district: 'Network Operations Centre',
    summary: 'Find a failed link in a harbour sensor network and bring its endpoints back online.',
  },
  {
    id: 'field-guide',
    title: 'Island Field Guide',
    district: 'AI Research Laboratory',
    summary: 'Ask an offline, rule-based guide about districts, controls and exhibits.',
  },
] as const;
export type ExhibitId = (typeof exhibits)[number]['id'];
const builders: Record<ExhibitId, (host: HTMLElement) => () => void> = {
  pathfinder,
  tidepool,
  network,
  'field-guide': fieldGuide,
};
const active = new WeakMap<HTMLElement, () => void>();
let nextTitle = 0;
/** Returns the cleanup to run when dismissing the surrounding panel. */
export function mountExhibit(host: HTMLElement, id: ExhibitId): () => void {
  active.get(host)?.();
  const exhibit = exhibits.find((item) => item.id === id);
  if (!exhibit) throw new Error('Unknown island exhibit');
  const shell = element('section', 'ei-exhibit'),
    heading = element('h3', 'ex-heading', exhibit.title);
  heading.id = 'island-exhibit-' + ++nextTitle;
  shell.setAttribute('aria-labelledby', heading.id);
  shell.append(element('p', 'ex-origin', 'Original island experiment'), heading);
  host.replaceChildren(shell);
  const dispose = builders[id](shell);
  const cleanup = () => {
    if (active.get(host) !== cleanup) return;
    dispose();
    shell.remove();
    active.delete(host);
  };
  active.set(host, cleanup);
  return cleanup;
}
