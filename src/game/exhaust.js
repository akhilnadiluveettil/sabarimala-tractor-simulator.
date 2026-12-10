const exhaustPuffs=[];
let exhaustClock=0;
function updateExhaust(d,dt,running,throttle,low){
  for(let i=exhaustPuffs.length-1;i>=0;i--){
    const p=exhaustPuffs[i];
    p.age+=dt;
    if(p.age>=p.life){exhaustPuffs.splice(i,1);continue;}
    p.y+=dt*p.rise;p.x+=dt*.20;p.z+=dt*.07;
  }
  if(!running){exhaustClock=0;return;}
  exhaustClock+=dt;
  const load=throttle?Math.min(1,.52+(d.load||0)/5000+Math.max(0,d.grade||0)):0;
  const interval=(low?.20:.13)/(1+load*.65);
  if(exhaustClock<interval)return;
  exhaustClock%=interval;
  const pitch=d.pitch||0,co=Math.cos(pitch),si=Math.sin(pitch);
  const forward=.60*co-2.70*si;
  const yaw=d.heading;
  exhaustPuffs.push({
    x:d.x-.49*Math.cos(yaw)+forward*Math.sin(yaw),
    z:d.z+.49*Math.sin(yaw)+forward*Math.cos(yaw),
    y:d.y+2.70*co+.60*si,age:0,life:1.25+load*.55,
    rise:1.05+load*.48,load
  });
  if(exhaustPuffs.length>(low?14:28))exhaustPuffs.shift();
}
function paintExhaust(ctx,project,eye){
  for(const p of exhaustPuffs){
    const range=Math.hypot(p.x-eye[0],p.y-eye[1],p.z-eye[2]);
    if(range>65||range<.5)continue;
    const center=project([p.x,p.y,p.z]);
    const edge=project([p.x,p.y+.11+p.age*.29,p.z]);
    if(!center||!edge)continue;
    const r=Math.min(65,Math.hypot(edge[0]-center[0],edge[1]-center[1]));
    if(r<.35)continue;
    const grey=Math.round(125-68*p.load),alpha=(.22+.24*p.load)*(1-p.age/p.life);
    const fog=ctx.createRadialGradient(center[0],center[1],0,center[0],center[1],r);
    fog.addColorStop(0,'rgba('+grey+','+grey+','+grey+','+alpha+')');
    fog.addColorStop(1,'rgba('+grey+','+grey+','+grey+',0)');
    ctx.fillStyle=fog;ctx.fillRect(center[0]-r,center[1]-r,2*r,2*r);
  }
}
