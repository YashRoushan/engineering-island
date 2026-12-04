import { islandStore, setSetting } from './core/storage';
import { IslandAudio } from './audio/IslandAudio';

const launch = document.querySelector<HTMLButtonElement>('#enter')!;
const status = document.querySelector<HTMLDivElement>('#load-status')!;
const landing = document.getElementById('landing')!,
  stage = document.getElementById('game')!;
function loading(value: number, label: string) {
  status.hidden = false;
  status.querySelector('progress')!.hidden = false;
  status.querySelector('progress')!.value = value;
  status.querySelector('span')!.textContent = label;
}
const sound = document.querySelector<HTMLInputElement>('#start-sound')!,
  quality = document.querySelector<HTMLSelectElement>('#start-quality')!;
sound.checked = islandStore.getState().settings.sound;
quality.value = islandStore.getState().settings.quality;
sound.onchange = () => setSetting('sound', sound.checked);
quality.onchange = () => setSetting('quality', quality.value);
launch.addEventListener('click', async () => {
  launch.disabled = true;
  loading(0.04, 'Loading the driving experience');
  const audio = new IslandAudio();
  const s = islandStore.getState().settings;
  audio.setVolumes(s.master, s.music, s.effects);
  if (s.sound) void audio.enable();
  try {
    stage.hidden = false;
    stage.style.visibility = 'hidden';
    const { start } = await import('./play');
    await start(audio, loading);
    landing.hidden = true;
    stage.style.visibility = '';
    status.hidden = true;
    document.querySelector<HTMLCanvasElement>('#world')!.focus({ preventScroll: true });
  } catch (error) {
    audio.dispose();
    stage.hidden = true;
    stage.style.visibility = '';
    launch.disabled = false;
    console.error('Island startup', error);
    status.querySelector('progress')!.hidden = true;
    status.querySelector('span')!.textContent =
      'The 3D renderer could not start. The text portfolio contains all five projects, experience and contact links.';
  }
});
