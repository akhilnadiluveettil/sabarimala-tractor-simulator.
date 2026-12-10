import {newDrive,step,clearInput,recover,input} from './drive.js';
import {total,SHOP_STOPS,sample} from './world.js';
export const GOODS=[{id:'supplies',name:'Supply boxes',mass:1200},{id:'food',name:'Food packages',mass:850},{id:'materials',name:'Construction materials',mass:1600},{id:'return',name:'Return to Pamba · empty crates',mass:150,destination:6,stop:'Pamba'},...SHOP_STOPS.map((t,i)=>({id:'shop'+i,name:['Tea shop supplies','Water stall supplies','Annadanam food supplies','General store supplies'][i],mass:[600,900,1000,750][i],destination:t.s,stop:t.name}))];
export function missionGoal(m){return GOODS.find(g=>g.id===m.goods)?.destination??total;}
export function missionDestination(m){return GOODS.find(g=>g.id===m.goods)?.stop??'Sannidhanam';}
export function missionDistance(m){return Math.abs(missionGoal(m)-m.drive.s);}
export function canRefuelAtPamba(m){return m.drive.s<25&&Math.abs(m.drive.speed)<.65&&m.fuel<17.99;}
export function missionProgress(m){const start=m.goods==='return'?total-12:6;return Math.max(0,Math.min(1,1-missionDistance(m)/Math.max(1,Math.abs(missionGoal(m)-start))));}
export const SAVE_KEY='sabarimala.mission.v5';
export const PHASES={attach:'Attach the trailer',load:'Load the cargo',drive:'Drive the route',unload:'Unload at the destination',complete:'Delivery complete'};
export function newMission(id='supplies'){const d=id==='return'?newDrive(total-12,true):newDrive(),goods=GOODS.find(g=>g.id===id)||GOODS[0];d.load=0;return {version:1,phase:'attach',goods:goods.id,drive:d,fuel:18,stabilitySum:0,stabilityTime:0,recoveries:0};}
export function beginReturnCargo(m){if(m.phase!=='complete'||missionGoal(m)!==total)return null;let next=newMission('return');next.fuel=m.fuel;return next;}
export function missionAction(m,action){const d=m.drive;if(Math.abs(d.speed)>.65)return false;
 if(action==='attach'&&m.phase==='attach'){m.phase='load';return true;}
 if(action==='detach'&&m.phase==='load'){m.phase='attach';return true;}
 if(action==='load'&&m.phase==='load'){d.load=GOODS.find(g=>g.id===m.goods).mass;m.phase='drive';clearInput();return true;}
 if(action==='unload'&&m.phase==='unload'&&missionDistance(m)<8){d.load=0;m.phase='complete';clearInput();return true;}
 if(action==='refuel'&&canRefuelAtPamba(m)){m.fuel=18;return true;}
 return false;}
export function tickMission(m,dt){if(m.phase!=='drive'||!Number.isFinite(dt)||dt<=0)return;dt=Math.min(.05,dt);const d=m.drive;if(m.fuel<=0)input.gas=false;const throttle=input.gas&&!input.handbrake&&!input.brake;step(d,dt);m.fuel=Math.max(0,m.fuel-dt*(.0025+(throttle?.0045:0)+Math.abs(d.speed)*.0005));m.stabilitySum+=d.stability*dt;m.stabilityTime+=dt;if(d.done&&missionGoal(m)===total||missionDistance(m)<7&&Math.abs(d.speed)<.65){m.phase='unload';clearInput();}else if(d.done){d.done=false;}}
export function recoverMission(m){if(m.phase!=='drive')return false;recover(m.drive,m.goods==='return');m.recoveries++;return true;}
export function missionResult(m){const d=m.drive,stability=m.stabilityTime?m.stabilitySum/m.stabilityTime:100;return {cargo:Math.round(d.cargo),stability:Math.round(stability),seconds:Math.round(d.elapsed),score:Math.round(Math.max(0,d.cargo*.75+stability*.25-m.recoveries*3)),recoveries:m.recoveries};}
export function saveMission(m,storage){try{(storage||localStorage).setItem(SAVE_KEY,JSON.stringify(m));return true;}catch{return false;}}
export function readMission(storage){try{const m=JSON.parse((storage||localStorage).getItem(SAVE_KEY)||'null');if(!m||m.version!==1||!Object.hasOwn(PHASES,m.phase)||!GOODS.some(g=>g.id===m.goods))return null;const d=m.drive;if(!d||!d.trailer||![d.x,d.y,d.z,d.s,d.heading,d.speed,d.steer,d.pitch,d.spin,d.rpm,d.load,d.elapsed,d.cargo,d.stability,d.grade,d.trailer.x,d.trailer.y,d.trailer.z,d.trailer.heading,d.trailer.pitch,d.trailer.angle,d.trailer.spin,m.fuel,m.stabilitySum,m.stabilityTime,m.recoveries].every(Number.isFinite)||d.s<0||d.s>total||m.fuel<0||m.fuel>18||d.cargo<0||d.cargo>100||!Number.isInteger(d.gear)||d.gear< -1||d.gear>5)return null;d.speed=0;d.steer=0;return m;}catch{return null;}}
export function missionVisual(m){const d=m.drive;return {...d,loaded:d.load>0,trailer:m.phase==='attach'?{...d.trailer,x:d.trailer.x-Math.sin(d.heading)*.55,z:d.trailer.z-Math.cos(d.heading)*.55}:d.trailer};}
