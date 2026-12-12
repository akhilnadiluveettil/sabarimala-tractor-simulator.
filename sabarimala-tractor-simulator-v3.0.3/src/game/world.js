const W=4.3;
// The lower climb follows the original road. The upper ridge alternates
// short connecting straights with tighter, tangent semicircular bends.
const bendRadii=[21,21,20,18,16,14,12,15,14];
const HAIRPIN_COUNT=bendRadii.length;
const route=[];let horizontal=0,prev=null;
function roadPoint(x,z){if(prev)horizontal+=Math.hypot(x-prev[0],z-prev[1]);prev=[x,z];let climb=Math.max(0,horizontal-35);let y=climb*.17+2.6*Math.sin(climb*.021);if(horizontal<35)y=0;route.push([x,y,z]);}
const ends=[205,45,205,45,205,45,186,83,215,42];
let roadX=0,startZ=0;
for(const [leg,endZ] of ends.entries()){
  const count=Math.ceil(Math.abs(endZ-startZ)/2.5);
  for(let j=leg?1:0;j<=count;j++)roadPoint(roadX,startZ+(endZ-startZ)*j/count);
  if(leg<HAIRPIN_COUNT){
    const radius=bendRadii[leg],direction=Math.sign(endZ-startZ);
    const pieces=Math.ceil(Math.PI*radius/2.15);
    for(let j=1;j<=pieces;j++){
      const angle=Math.PI*j/pieces;
      roadPoint(roadX+radius*(1-Math.cos(angle)),endZ+direction*radius*Math.sin(angle));
    }
    roadX+=2*radius;
  }
  startZ=endZ;
}
// Level final unloading approach, blend into the grade over the preceding 30 m.
let summit=route.at(-13)[1];for(let i=route.length-13;i<route.length;i++)route[i][1]=summit;
const measured=route.slice(1).reduce((sum,b,i)=>sum+Math.hypot(...b.map((v,k)=>v-route[i][k])),0);
const routeScale=2000/measured;
for(const point of route)for(let axis=0;axis<3;axis++)point[axis]*=routeScale;
roadX*=routeScale;
const lengths=[0];for(let i=1;i<route.length;i++)lengths.push(lengths[i-1]+Math.hypot(...route[i].map((v,k)=>v-route[i-1][k])));
const total=lengths.at(-1);
function sample(s) {
  s = Math.max(0, Math.min(total, s));
  let low = 1, high = lengths.length - 1;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (lengths[mid] < s) low = mid + 1;
    else high = mid;
  }
  const a = route[low - 1], b = route[low];
  const t = (s - lengths[low - 1]) / (lengths[low] - lengths[low - 1]);
  return {x:a[0]+(b[0]-a[0])*t, y:a[1]+(b[1]-a[1])*t,
    z:a[2]+(b[2]-a[2])*t, heading:Math.atan2(b[0]-a[0], b[2]-a[2])};
}
export {W, route, lengths, total, sample};
