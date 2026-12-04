import { action, completed, element } from './elements';
import { guideAnswer } from './guide-model';
export function fieldGuide(host: HTMLElement) {
  let awarded = false;
  const log = element('div', 'ex-transcript');
  log.setAttribute('role', 'log');
  log.setAttribute('aria-label', 'Local field guide conversation');
  log.setAttribute('aria-live', 'polite');
  function write(author: string, copy: string) {
    const message = element('div', 'ex-message');
    message.dataset.author = author === 'You' ? 'visitor' : 'guide';
    message.append(element('strong', '', author), element('p', '', copy));
    log.append(message);
    log.scrollTop = log.scrollHeight;
  }
  function greet() {
    log.replaceChildren();
    write('Field guide', 'I can help you find districts, use the controls or understand an exhibit.');
  }
  function ask(text: string) {
    const q = text.trim().slice(0, 160);
    if (!q) return;
    write('You', q);
    const answer = guideAnswer(q);
    write('Field guide', answer.text);
    if (answer.matched && !awarded) {
      awarded = true;
      completed(host, 'field-guide');
    }
    while (log.children.length > 25) log.firstElementChild?.remove();
  }
  const form = element('form', 'ex-ask'),
    label = element('label'),
    input = element('input');
  input.type = 'text';
  input.maxLength = 160;
  input.autocomplete = 'off';
  input.placeholder = 'Where are the projects?';
  input.required = true;
  label.append(element('span', '', 'Ask about the island'), input);
  const submit = element('button', 'ex-action ex-primary', 'Ask guide');
  submit.type = 'submit';
  form.append(label, submit);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (input.value.trim()) {
      ask(input.value);
      input.value = '';
    }
    input.focus();
  });
  const prompts = element('div', 'ex-prompts');
  for (const [name, q] of [
    ['Find projects', 'Where are the projects?'],
    ['Drive the rover', 'How do I drive?'],
    ['Trace an outage', 'How do I trace a network outage?'],
  ])
    prompts.append(action(name, () => ask(q)));
  host.append(
    element(
      'p',
      'ex-intro',
      'A small, offline keyword matcher answers questions from a fixed island guide. Messages stay in this exhibit for the current visit.',
    ),
    log,
    prompts,
    form,
    action('Clear conversation', greet),
  );
  greet();
  return () => {
    log.replaceChildren();
  };
}
