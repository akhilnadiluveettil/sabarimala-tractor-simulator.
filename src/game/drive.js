import {preferences} from './polish.js';
import {nearest,sample,total,W,roadRoughness} from './world.js';
export const input={gas:false,brake:false,handbrake:false,left:false,right:false};
export const clearInput=(keepHandbrake=false)=>Object.keys(input).forEach(k=>{if(!keepHandbrake||k!=='handbrake')input[k]=false;});
export function toggleHandbrake(){input.handbrake=!input.handbrake;return input.handbrake;}
// Gameplay tuning, not manufacturer specifications. Metres, kg, seconds, radians.
export const VEHICLE={tractorMass:2200,trailerMass:850,cargoMass:1200,wheelbase:2.1,hitch:1.7,drawbar:3.65};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const angle=x=>Math.atan2(Math.sin(x),Math.cos(x));
const hitch=v=>({x:v.x-Math.sin(v.heading)*VEHICLE.hitch,z:v.z-Math.cos(v.heading)*VEHICLE.hitch});
function newTrailer(v){const h=hitch(v),x=h.x-Math.sin(v.heading)*VEHICLE.drawbar,z=h.z-Math.cos(v.heading)*VEHICLE.drawbar;return {x,z,y:nearest(x,z).y+.025,heading:v.heading,pitch:0,spin:0,angle:0,off:false};}
export function newDrive(start=6,reverse=false){let p=sample(start),v={...p,heading:p.heading+(reverse?Math.PI:0),s:start,speed:0,steer:0,spin:0,pitch:0,gear:1,off:false,done:false,rpm:750,cargo:100,elapsed:0,load:VEHICLE.cargoMass,grade:0,stability:100};return {...v,trailer:newTrailer(v)};}
// Independent trailer axle: project its previous position onto a fixed-length hitch constraint.
// This implements a no-side-slip approximation; the trailer yaw is NOT copied from the tractor.
function followTrailer(v,dt){const t=v.trailer,h=hitch(v),ox=t.x,oz=t.z;let heading=Math.atan2(h.x-t.x,h.z-t.z),a=angle(heading-v.heading);a=clamp(a,-1.43,1.43);t.heading=v.heading+a;t.angle=a;t.x=h.x-Math.sin(t.heading)*VEHICLE.drawbar;t.z=h.z-Math.cos(t.heading)*VEHICLE.drawbar;let p=nearest(t.x,t.z);t.y=p.y+.025;t.pitch=Math.atan2(nearest(h.x,h.z).y-p.y,VEHICLE.drawbar);t.spin+=((t.x-ox)*Math.sin(t.heading)+(t.z-oz)*Math.cos(t.heading))/.63;t.off=p.d>W-.65;}
// All selectors (touch, keyboard, React) share the same validation.
export function gearLabel(n){return n===-1?'R':n===0?'N':String(n);}
export function gearTarget(v,command){if(command==='up')return Math.min(5,Math.max(1,v.gear+1));if(command==='down')return Math.max(1,v.gear-1);return command;}
export function gearBlock(v,n){if(!Number.isInteger(n)||n< -1||n>5)return 'Invalid gear';if(n===v.gear)return '';if((n<0&&v.speed>.2)||(n>0&&v.speed<-.2))return 'Brake to a stop before changing direction';return '';}
export function selectGear(v,n){if(gearBlock(v,n))return false;v.gear=n;return true;}
export function shiftGear(v,command){const n=gearTarget(v,command),message=gearBlock(v,n);if(message)return {ok:false,message};selectGear(v,n);return {ok:true,message:n===0?'Neutral · no engine drive':n===-1?'Reverse engaged':'Forward gear '+n};}
export function step(v,dt){if(!Number.isFinite(dt)||dt<=0||v.done)return;dt=Math.min(dt,.05);let dir=v.gear<0?-1:1,limit=v.gear<0?3:([0,3,5.5,8,11,13][v.gear]||0);let f=nearest(v.x+Math.sin(v.heading)*2,v.z+Math.cos(v.heading)*2),b=nearest(v.x-Math.sin(v.heading)*2,v.z-Math.cos(v.heading)*2),slope=(f.y-b.y)/4;v.grade=slope;let target=(Number(input.left)-Number(input.right))*.56*preferences.steering/(1+Math.abs(v.speed)*.075);target=clamp(target,-.65,.65);v.steer+=(target-v.steer)*Math.min(1,dt*8);
 const mass=VEHICLE.tractorMass+VEHICLE.trailerMass+v.load,traction=[0,17500,15500,13000,10000,8000][Math.abs(v.gear)]||0;
 const throttle=input.gas&&!input.brake&&!input.handbrake&&v.gear!==0?Math.max(0,1-Math.max(0,Math.abs(v.speed)/limit-.72)*4):0;
 // Combined rolling mass, grade force and speed-dependent drag. Rough mountain road and handbrake included.
 let a=(dir*traction*throttle)/mass-10.9*Math.sin(Math.atan(slope*1.18))-(.20+.07*roadRoughness(v.s))*v.speed;if(v.gear!==0&&v.speed*dir>limit)a-=dir*Math.min(3.0,(Math.abs(v.speed)-limit)*.70);if(input.brake)a-=Math.sign(v.speed||a)*6.7;if(input.handbrake)a-=Math.sign(v.speed||a)*11.2;let old=v.speed;v.speed+=a*dt;if((input.brake||input.handbrake)&&(old*v.speed<=0||Math.abs(old)<.18))v.speed=0;if(!throttle&&Math.abs(slope)<.025&&Math.abs(v.speed)<.07)v.speed=0;v.speed=clamp(v.speed,-8,14.4); // Global safety cap; shifting never instantly changes road speed.
 if(Math.abs(v.trailer.angle)>1.35&&v.speed<0)v.speed*=Math.exp(-dt*5);
 v.heading+=v.speed*Math.tan(v.steer)/VEHICLE.wheelbase*dt;let x=v.x+Math.sin(v.heading)*v.speed*dt,z=v.z+Math.cos(v.heading)*v.speed*dt,q=nearest(x,z);v.off=q.d>W-1.0;if(q.d>W+.25){v.speed*=.35;}else{v.x=x;v.z=z;}let p=nearest(v.x,v.z);v.y=p.y+.025;v.s=p.s;v.pitch+=(Math.atan(slope)-v.pitch)*Math.min(1,dt*8);v.spin+=v.speed*dt/.63;followTrailer(v,dt);
 if(v.trailer.off){v.speed*=Math.exp(-dt*1.1);v.cargo=clamp(v.cargo-dt*1.8*Math.abs(v.speed),0,100);}const side=Math.abs(v.speed*v.speed*Math.tan(v.steer)/VEHICLE.wheelbase);if(side>2.8)v.cargo=clamp(v.cargo-dt*(side-2.8)*.7,0,100);v.stability=clamp(100-side*13-Math.abs(v.trailer.angle)*27-(v.trailer.off?30:0)-(input.handbrake?8:0),0,100);v.rpm+=(clamp(750+(v.gear===0?0:Math.abs(v.speed)/Math.max(limit,1)*1450)+(input.gas?480:0),750,2700)-v.rpm)*Math.min(1,dt*5);v.elapsed+=dt;v.done=v.s>total-7&&Math.abs(v.speed)<.65;}
export function recover(v,reverse=false){let ss=Math.max(6,Math.min(total-6,v.s+(reverse?4:-4))),p=sample(ss);Object.assign(v,p,{s:ss,heading:p.heading+(reverse?Math.PI:0)},{speed:0,steer:0,pitch:0,done:false,rpm:750,stability:100,off:false,grade:0});v.trailer=newTrailer(v);clearInput();}
