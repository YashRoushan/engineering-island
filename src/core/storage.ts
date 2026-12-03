import {createStore} from 'zustand/vanilla';
import {LOCATIONS,type DistrictId} from '../data/world';
export const defaults={sound:false,master:.72,music:.18,effects:.8,quality:'medium',shadows:'low',resolution:1,time:'day',weather:'clear',sensitivity:1,camera:'follow',shake:true,minimap:true,units:'km/h',reduced:false,ghost:true};
export type Settings=typeof defaults;
export type GhostSample={t:number;x:number;y:number;z:number;yaw:number};
export type Progress={discovered:DistrictId[];projects:string[];exhibits:string[];collected:number[];earned:string[];distance:number;last:number|null;best:number|null;ghost:GhostSample[]};
export const emptyProgress=():Progress=>({discovered:[],projects:[],exhibits:[],collected:[],earned:[],distance:0,last:null,best:null,ghost:[]});
export const badges=[['first','First Drive','Drive 50 metres.'],['explorer','Island Explorer','Visit every district entrance.'],['architect','Software Architect','Inspect all five featured projects.'],['research','AI Researcher','Try the three lab exhibits.'],['network','Network Engineer','Complete the network simulation.'],['history','Career Historian','Read the career timeline.'],['speed','Speed Demon','Reach 80 km/h.'],['drift','Drift Master','Hold a drift for one second.'],['night','Night Owl','Drive after dark.'],['rain','Storm Chaser','Drive in rain.'],['harbour','Harbour Master','Reach Contact Harbour.'],['lap','Time Trial','Finish a valid circuit lap.'],['record','Personal Best','Beat a previous lap record.'],['collector','Collector','Find all five survey markers.'],['complete','Completionist','Earn the other fourteen badges.']] as const;
const key='engineering-island.v1';
function read():{settings?:Partial<Settings>;progress?:Partial<Progress>}{try{return JSON.parse(localStorage.getItem(key)||'{}')||{};}catch{return {};}}
const saved=read(),safeSettings={...defaults};
const options:Record<string,string[]>={quality:['low','medium','high'],shadows:['off','low','high'],time:['morning','day','sunset','night','cycle'],weather:['clear','cloudy','rain','fog'],camera:['follow','overview','cinematic'],units:['km/h','mph']};
for(const k of Object.keys(defaults) as (keyof Settings)[]){const v=saved.settings?.[k];if(typeof v===typeof defaults[k]&&(!options[k]||options[k].includes(String(v)))&&(typeof v!=='number'||Number.isFinite(v)))Object.assign(safeSettings,{[k]:typeof v==='number'?Math.max(0,Math.min(k==='sensitivity'?2:1.5,v)):v});}
if(!saved.settings&&typeof matchMedia!=='undefined'){safeSettings.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;if(matchMedia('(pointer:coarse)').matches){safeSettings.quality='low';safeSettings.shadows='off';}}
const initial=emptyProgress();for(const k of ['discovered','projects','exhibits','collected','earned','ghost'] as const){const v=saved.progress?.[k];if(Array.isArray(v))Object.assign(initial,{[k]:v.slice(0,k==='ghost'?3000:100)});}
for(const k of ['distance','best','last'] as const){const v=saved.progress?.[k];if(typeof v==='number'&&Number.isFinite(v)&&v>=0)Object.assign(initial,{[k]:v});}
export const islandStore=createStore(()=>({settings:safeSettings,progress:initial}));islandStore.subscribe(s=>{try{localStorage.setItem(key,JSON.stringify(s));}catch{/* Private browsing or quota reached. */}});
export function setSetting<K extends keyof Settings>(k:K,v:Settings[K]){islandStore.setState(s=>({settings:{...s.settings,[k]:v}}));}
export function resetSettings(){islandStore.setState({settings:{...defaults}});}export function resetProgress(){islandStore.setState({progress:emptyProgress()});}
export function progress(update:Partial<Progress>){islandStore.setState(s=>({progress:{...s.progress,...update}}));}
export function remember<K extends 'discovered'|'projects'|'exhibits'|'collected'>(key:K,value:Progress[K][number]){const list:(string|number)[]=islandStore.getState().progress[key];if(list.includes(value))return false;progress({[key]:[...list,value]});return true;}
let notification:((s:string)=>void)|undefined;export function onBadge(fn:(s:string)=>void){notification=fn;}
export function award(id:string){const p=islandStore.getState().progress;if(p.earned.includes(id))return;const badge=badges.find(b=>b[0]===id);if(!badge)return;progress({earned:[...p.earned,id]});notification?.(badge[1]);if(id!=='complete'&&islandStore.getState().progress.earned.length===badges.length-1)award('complete');}
export function visit(id:DistrictId){if(remember('discovered',id)){if(id==='harbour')award('harbour');if(islandStore.getState().progress.discovered.length===LOCATIONS.length)award('explorer');}}
export function inspectProject(id:string){remember('projects',id);if(islandStore.getState().progress.projects.length>=5)award('architect');}
export function completeExhibit(id:string){remember('exhibits',id);if(id==='network')award('network');if(['field-guide','tidepool','pathfinder'].every(s=>islandStore.getState().progress.exhibits.includes(s)))award('research');}
