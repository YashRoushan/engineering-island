import {describe,it,expect} from 'vitest';
import {Race,lapTime} from './Race';
import {RACE_GATES,RACE_PATH} from '../data/world';
const sample=(x:number,z:number)=>({x,y:3,z,yaw:0,t:0});
function ready(){const r=new Race();r.begin();r.tick(3.01,sample(RACE_GATES[0].x,RACE_GATES[0].z));return r;}
function cross(r:Race,index:number,reverse=false){
  const n=RACE_GATES.length,b=RACE_GATES[(index+n-1)%n],a=RACE_GATES[(index+1)%n],p=RACE_GATES[index],l=Math.hypot(a.x-b.x,a.z-b.z),sign=reverse?-1:1;
  const dx=(a.x-b.x)/l*sign,dz=(a.z-b.z)/l*sign;
  r.previous={x:p.x-dx,z:p.z-dz};r.tick(1/60,sample(p.x+dx,p.z+dz));
}
describe('Beacon Circuit',()=>{
  it('requires the countdown and six ordered, forward gate crossings',()=>{
    const r=ready();cross(r,3);expect(r.next).toBe(1);cross(r,1,true);expect(r.next).toBe(1);
    for(const i of [1,2,3,4,5,0])cross(r,i);
    expect(r.state).toBe('finished');expect(r.elapsed).toBeGreaterThan(0);expect(r.samples.length).toBeGreaterThan(0);
  });
  it('cancels a run after sustained travel outside the road',()=>{
    const r=ready();for(let i=0;i<200;i++)r.tick(1/60,sample(84,44));expect(r.state).toBe('idle');
  });
  it('accepts a continuous lap of the actual road centreline',()=>{
    const r=ready();const pts=RACE_PATH.points;
    for(let i=0;i<pts.length+4;i++){const p=pts[i%pts.length];r.tick(.12,sample(p.x,p.z));}
    expect(r.state).toBe('finished');
  });
  it('resets a new lap and formats elapsed seconds',()=>{const r=ready();cross(r,1);r.cancel();r.begin();expect(r.next).toBe(1);expect(r.samples).toHaveLength(0);expect(lapTime(69.034)).toBe('1:09.03');expect(lapTime(null)).toBe('—');});
});
