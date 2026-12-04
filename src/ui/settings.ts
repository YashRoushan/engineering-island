import {
  defaults,
  islandStore,
  resetProgress,
  resetSettings,
  setSetting,
  type Settings,
} from '../core/storage';
import type { IslandAudio } from '../audio/IslandAudio';

type Key = keyof Settings;
const options: Partial<Record<Key, string[]>> = {
  quality: ['low', 'medium', 'high'],
  shadows: ['off', 'low', 'high'],
  time: ['morning', 'day', 'sunset', 'night', 'cycle'],
  weather: ['clear', 'cloudy', 'rain', 'fog'],
  camera: ['follow', 'overview', 'cinematic'],
  units: ['km/h', 'mph'],
};
const fields: [Key, string][] = [
  ['sound', 'Enable sound'],
  ['master', 'Master volume'],
  ['music', 'Music volume'],
  ['effects', 'Effects volume'],
  ['quality', 'Graphics quality'],
  ['shadows', 'Shadow detail'],
  ['resolution', 'Render scale'],
  ['time', 'Time of day'],
  ['weather', 'Weather'],
  ['camera', 'Camera mode'],
  ['sensitivity', 'Look sensitivity'],
  ['shake', 'Camera shake'],
  ['minimap', 'Show minimap'],
  ['units', 'Speed units'],
  ['reduced', 'Reduce motion'],
  ['ghost', 'Show best-lap ghost'],
];
export function settingsPanel(host: HTMLElement, audio: IslandAudio, refresh: () => void) {
  const group = document.createElement('div');
  group.className = 'settings-list';
  const s = islandStore.getState().settings;
  for (const [key, title] of fields) {
    const row = document.createElement('label');
    row.append(title);
    const choices = options[key],
      value = s[key];
    if (choices) {
      const select = document.createElement('select');
      for (const v of choices) select.add(new Option(v[0].toUpperCase() + v.slice(1), v));
      select.value = String(value);
      select.onchange = () => setSetting(key, select.value);
      row.append(select);
    } else {
      const input = document.createElement('input');
      if (typeof value === 'boolean') {
        input.type = 'checkbox';
        input.checked = value;
        input.onchange = async () => {
          const on = input.checked;
          if (key === 'sound') {
            if (on) {
              const ok = await audio.enable();
              if (!ok) {
                input.checked = false;
                setSetting('sound', false);
                return;
              }
            } else audio.setEnabled(false);
          }
          setSetting(key, on);
        };
      } else {
        input.type = 'range';
        input.min = key === 'resolution' ? '.5' : key === 'sensitivity' ? '.25' : '0';
        input.max = key === 'sensitivity' ? '2' : key === 'resolution' ? '1.5' : '1';
        input.step = '.05';
        input.value = String(value);
        input.oninput = () => setSetting(key, Number(input.value));
      }
      row.append(input);
    }
    group.append(row);
  }
  host.append(group);
  const row = document.createElement('div');
  row.className = 'row-actions';
  const settings = document.createElement('button');
  settings.className = 'secondary';
  settings.textContent = 'Restore default settings';
  settings.onclick = () => {
    if (!window.confirm('Restore the default controls, graphics and sound settings?')) return;
    resetSettings();
    audio.setEnabled(defaults.sound);
    refresh();
  };
  row.append(settings);
  const reset = document.createElement('button');
  reset.className = 'secondary';
  reset.textContent = 'Clear saved progress';
  reset.onclick = () => {
    if (window.confirm('Clear all discoveries, achievements and lap records from this browser?')) {
      resetProgress();
      refresh();
    }
  };
  row.append(reset);
  host.append(row);
}
