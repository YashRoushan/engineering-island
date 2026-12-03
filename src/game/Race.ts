import {RACE_GATES,RACE_PATH,type Point} from '../data/world';import type {GhostSample} from '../core/storage';
export class Race{
state:'idle'|'countdown'|'racing'|'finished'='idle';countdown=3;elapsed=0;next=1;samples:GhostSample[]=[];previous:Point|null=null;private sampleAt=0;private offTrack=0;
begin(){this.state='countdown';this.countdown=3;this.next=1;this.elapsed=0;this.sampleAt=0;this.offTrack=0;this.samples=[];this.previous=null;}
cancel(){this.state='idle';this.previous=null;}
tick(dt:number,pos:GhostSample){if(this.state==='countdown'){this.countdown-=dt;if(this.countdown<=0){this.state='racing';this.previous={x:pos.x,z:pos.z};}return;}if(this.state!=='racing')return;this.elapsed+=dt;
if(this.elapsed>=this.sampleAt&&this.samples.length<3000){this.samples.push({...pos,t:this.elapsed});this.sampleAt+=.12;let d=Infinity;for(const p of RACE_PATH.points)d=Math.min(d,(p.x-pos.x)**2+(p.z-pos.z)**2);this.offTrack=d>81?this.offTrack+.12:0;if(this.offTrack>1.4){this.cancel();return;}}
const prev=this.previous;this.previous={x:pos.x,z:pos.z};if(!prev)return;const gates=RACE_GATES,gate=gates[this.next],before=gates[(this.next+gates.length-1)%gates.length],after=gates[(this.next+1)%gates.length],length=Math.hypot(after.x-before.x,after.z-before.z),nx=(after.x-before.x)/length,nz=(after.z-before.z)/length;
const a=(prev.x-gate.x)*nx+(prev.z-gate.z)*nz,b=(pos.x-gate.x)*nx+(pos.z-gate.z)*nz;if(a<0&&b>=0){const u=-a/(b-a);if(Math.hypot(prev.x+(pos.x-prev.x)*u-gate.x,prev.z+(pos.z-prev.z)*u-gate.z)<5.8){if(this.next===0)this.state='finished';else this.next=(this.next+1)%gates.length;}}}}
export function lapTime(value:number|null){if(value===null)return '—';const t=Math.floor(Math.max(0,value)*100+1e-6);return Math.floor(t/6000)+':'+String(Math.floor(t/100)%60).padStart(2,'0')+'.'+String(t%100).padStart(2,'0');}
