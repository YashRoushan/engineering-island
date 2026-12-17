export type Point = { x: number; z: number };
export type Spawn = Point & { yaw: number };
export type DistrictId = 'plaza'|'software'|'ai'|'network'|'career'|'education'|'race'|'harbour';
export type Location = { id: DistrictId; name: string; short: string; color: string; spawn: Spawn; radius: number; description: string };
export type Site = Point & { id: string; district: DistrictId; w: number; d: number; yaw: number };
export type Road = { id: string; points: Point[]; width: number; closed: boolean };
export type Solid = {x:number;z:number;y:number;hx:number;hy:number;hz:number;yaw?:number;siteId?:string};
const p = (x:number,z:number): Point => ({x,z});
const sp = (x:number,z:number,yaw=0): Spawn => ({x,z,yaw});
export const LOCATIONS: Location[] = [
 {id:'plaza',name:'Welcome Plaza',short:'Plaza',color:'#e99150',spawn:sp(0,13,-1.52),radius:10,description:'The island directory and your first drive.'},
 {id:'software',name:'Software District',short:'Software',color:'#e17353',spawn:sp(-40,35,1.12),radius:10,description:'Explore project exhibitions along Foundry Row.'},
 {id:'ai',name:'AI Research Laboratory',short:'AI Lab',color:'#9977a5',spawn:sp(-30,-8,-0.3),radius:10,description:'Run interactive experiments and try the offline field guide.'},
 {id:'network',name:'Network Operations Centre',short:'Network',color:'#648ab3',spawn:sp(-36,-45,-1.32),radius:10,description:'Inspect a simulated network and restore service.'},
 {id:'career',name:'Career Avenue',short:'Career',color:'#cd8061',spawn:sp(50,-14,2.55),radius:10,description:'Follow the roadside timeline of professional experience.'},
 {id:'education',name:'Education Centre',short:'Education',color:'#bf9b49',spawn:sp(11,-48,-1.5),radius:10,description:'Computer science studies and academic achievements at Dalhousie.'},
 {id:'race',name:'Beacon Circuit',short:'Circuit',color:'#a36a49',spawn:sp(-64,-19,Math.PI/2),radius:11,description:'Run a timed lap of the headland through ordered checkpoint gates.'},
 {id:'harbour',name:'Contact Harbour',short:'Harbour',color:'#448e87',spawn:sp(66,27,0.25),radius:11,description:'Find professional links beside the lighthouse and fishing quay.'}
];
export const locationFor=(id:DistrictId)=>LOCATIONS.find(l=>l.id===id)!;
const site=(id:string,district:DistrictId,x:number,z:number,w:number,d:number,fx:number,fz:number):Site=>({id,district,x,z,w,d,yaw:Math.atan2(fx-x,fz-z)});
export const SITES:Site[]=[
site('plaza','plaza',0,1,13,11,0,13),site('stock','software',-31,45,11,9,-31,33),site('tasks','software',-50,40,10,8,-44,32),site('chess','software',-60,26,10,8,-51,23),site('quickcash','software',-21,48,9,7,-21,32),site('chatbot','ai',-34,4,10,8,-32,-7),site('ai','ai',-18,-16,14,12,-29,-8),site('network','network',-37,-58,17,12,-36,-45),site('career','career',61,-17,13,10,49,-14),site('education','education',9,-61,18,12,11,-48),site('race','race',-67,-9,15,7,-64,-19),site('harbour','harbour',80,30,15,10,66,27)];
function road(id:string,pairs:number[][],width:number,closed=false):Road{
const knots=pairs.map(v=>p(v[0],v[1]));const at=(i:number)=>knots[closed?(i+knots.length)%knots.length:Math.max(0,Math.min(knots.length-1,i))];
const mix=(a:number,b:number,c:number,d:number,t:number)=>.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);const points:Point[]=[];
for(let i=0;i<knots.length-(closed?0:1);i++){const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2),n=Math.max(3,Math.ceil(Math.hypot(c.x-b.x,c.z-b.z)/2));for(let j=0;j<n;j++){const t=j/n;points.push(p(mix(a.x,b.x,c.x,d.x,t),mix(a.z,b.z,c.z,d.z,t)));}}points.push(closed?knots[0]:knots[knots.length-1]);return{id,points,width,closed};}
export const RACE_GATES=[[-64,-19],[-87,-25],[-88,-43],[-64,-52],[-46,-39],[-47,-25]].map(v=>p(v[0],v[1]));
export const ROADS:Road[]=[
 road('coastal',[[-53,18],[-40,35],[-15,31],[12,32],[40,43],[66,27],[59,3],[50,-14],[32,-38],[11,-48],[-12,-45],[-36,-45],[-41,-26],[-48,-8]],9),
 road('plaza-east',[[-53,18],[-31,14],[-12,14],[0,13],[20,12],[41,14],[59,18],[66,27]],8),
 road('campus-link',[[-15,31],[-12,14],[-21,3],[-30,-8],[-33,-26],[-36,-45]],8),
 road('ridge',[[0,13],[7,-6],[12,-24],[11,-48]],8),road('career-link',[[7,-6],[27,-11],[50,-14]],7),
 road('pit-lane',[[-48,-8],[-55,-14],[-64,-19]],7),road('foundry-link',[[-53,18],[-54,2],[-48,-8],[-30,-8]],7),road('circuit',RACE_GATES.map(q=>[q.x,q.z]),7,true)];
export const RACE_PATH=ROADS.find(r=>r.id==='circuit')!;
export const COLLECTIBLES=[p(-9,14),p(32,-38),p(-55,-14),p(48,40),p(-36,29)];
export const WATERFALL=p(30,61);export const LAKE={x:27,z:57,rx:13,rz:7};export const BRIDGE={x:39,z:42,radius:9};export const TUNNEL={x:11,z:-29,length:11};
export function shoreRadius(a:number){return 1+.046*Math.sin(3*a+.8)+.033*Math.sin(5*a-.6)+.021*Math.cos(9*a);}
export function shoreRatio(x:number,z:number){return Math.hypot(x/115,z/89)/shoreRadius(Math.atan2(z/89,x/115));}
export const COAST=Array.from({length:144},(_,i)=>{const a=i/144*Math.PI*2,r=shoreRadius(a);return p(115*Math.cos(a)*r,89*Math.sin(a)*r);});
export function heightAt(x:number,z:number){const r=shoreRatio(x,z),h=2.5+2*Math.exp(-((x+57)**2/1200+(z+45)**2/800))+2.6*Math.exp(-((x-12)**2/950+(z+48)**2/900))+.65*Math.sin(x*.033)*Math.cos(z*.025);return h-Math.min(1,Math.max(0,(r-.9)/.12))*6;}
// Keep the closest centreline for recovery and the nearest asphalt edge for tyre contact.
// At a junction the widest overlapping strip can extend beyond the closest centreline.
export function nearestRoad(x: number, z: number) {
  let best = Infinity, edge = Infinity, px = 0, pz = 0, dx = 0, dz = 0;
  for (const road of ROADS) {
    let distance = Infinity;
    for (let i = 1; i < road.points.length; i++) {
      const a = road.points[i - 1], b = road.points[i];
      const vx = b.x - a.x, vz = b.z - a.z;
      const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz || 1)));
      const sx = a.x + t * vx, sz = a.z + t * vz;
      const squared = (x - sx) ** 2 + (z - sz) ** 2;
      distance = Math.min(distance, squared);
      if (squared < best) {
        best = squared;
        px = sx;
        pz = sz;
        dx = vx;
        dz = vz;
      }
    }
    edge = Math.min(edge, Math.sqrt(distance) - road.width / 2);
  }
  return { x: px, z: pz, yaw: Math.atan2(-dx, -dz), distance: Math.sqrt(best), edge };
}
export function zoneAt(x:number,z:number){let best:Location|undefined,min=Infinity;for(const l of LOCATIONS){const d=Math.hypot(l.spawn.x-x,l.spawn.z-z);if(d<l.radius&&d<min){min=d;best=l;}}return best;}
