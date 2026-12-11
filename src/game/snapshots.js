const SNAPSHOT_DELAY = 165;
const SNAPSHOT_EXTRAPOLATION = 115;
function headingDelta(from,to) {
  return Math.atan2(Math.sin(to-from),Math.cos(to-from));
}

function blendPose(a,b,t) {
  const mix = key => a[key]+(b[key]-a[key])*t;
  return {...(t<1?a:b), x:mix('x'), y:mix('y'), z:mix('z'),
    heading:a.heading+headingDelta(a.heading,b.heading)*t,
    pitch:mix('pitch'),spin:mix('spin')};
}

function blendSnapshot(a,b,t) {
  const pose = blendPose(a,b,t);
  const trailer = blendPose(a.trailer,b.trailer,t);
  if (a.attached && b.attached){
    trailer.x=pose.x-Math.sin(pose.heading)*1.7-Math.sin(trailer.heading)*3.65;
    trailer.z=pose.z-Math.cos(pose.heading)*1.7-Math.cos(trailer.heading)*3.65;
  }
  return {...pose,
    s:a.s+(b.s-a.s)*t, speed:a.speed+(b.speed-a.speed)*t,
    steer:a.steer+(b.steer-a.steer)*Math.min(t,1),
    trailer};
}

function receiveSnapshots(tracks, states) {
  const ids = new Set(states.map(state=>state.id));
  for (const id of tracks.keys()) if (!ids.has(id)) tracks.delete(id);
  for (const state of states) {
    const track = tracks.get(state.id) || [];
    const previous = track.at(-1);
    if (previous && state.at<=previous.at) continue;
    if (previous && (state.cut!==previous.cut ||
        Math.hypot(state.x-previous.x,state.z-previous.z)>Math.max(8,(state.at-previous.at)*.024))) {
      track.length = 0;
    }
    track.push(state);
    if (track.length>12) track.shift();
    tracks.set(state.id,track);
  }
}

function sampleSnapshots(tracks, now) {
  const result = [];
  for (const track of tracks.values()) {
    const first = track[0], last = track.at(-1);
    // Room membership removes departed peers. Hold the last pose during packet gaps.
    if (last.ai && now-last.at>2000) continue;
    const next = track.findIndex(state=>state.at>=now);
    if (next===0 || track.length===1) {
      result.push(first);
      continue;
    }
    const b = next<0 ? last : track[next];
    const a = next<0 ? track.at(-2) : track[next-1];
    const t = (Math.min(now,b.at+SNAPSHOT_EXTRAPOLATION)-a.at)/(b.at-a.at);
    if (t>1 && Math.abs(b.speed)<.1) result.push(b);
    else result.push(blendSnapshot(a,b,t));
  }
  return result;
}

export {SNAPSHOT_DELAY, receiveSnapshots, sampleSnapshots};
