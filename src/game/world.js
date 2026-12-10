const W=4.3;
// Seven rounded switchbacks, no intersecting horizontal road segments. Elevation follows travelled distance.
const HAIRPIN_COUNT=7;
const route=[];let horizontal=0,prev=null;
function roadPoint(x,z){if(prev)horizontal+=Math.hypot(x-prev[0],z-prev[1]);prev=[x,z];let climb=Math.max(0,horizontal-35);let y=climb*.17+2.6*Math.sin(climb*.021);if(horizontal<35)y=0;route.push([x,y,z]);}
for(let leg=0;leg<8;leg++){let x=leg*42,from=leg===0?0:leg%2?205:45,to=leg%2?45:205;let n=Math.ceil(Math.abs(to-from)/2.5);for(let j=leg?1:0;j<=n;j++)roadPoint(x,from+(to-from)*j/n);if(leg<7){let sign=leg%2?-1:1;for(let j=1;j<=27;j++){let t=Math.PI*j/27;roadPoint(x+21*(1-Math.cos(t)),to+sign*21*Math.sin(t));}}}
// Level final unloading approach, blend into the grade over the preceding 30 m.
let summit=route.at(-13)[1];for(let i=route.length-13;i<route.length;i++)route[i][1]=summit;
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
