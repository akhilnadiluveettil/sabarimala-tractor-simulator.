import {sample, total} from './world.js';
const TRACTOR_NAMES=['പമ്പാവാസൻ','കണ്ണൻവാസൻ','മണികണ്ഠൻ','ശരണഘോഷം','അയ്യപ്പൻ','മലവാസൻ','ഹരിഹരസുതൻ','ശബരീശൻ','മകരജ്യോതി','നീലിമല','പൊന്നമ്പലം','ധർമ്മശാസ്താവ്','വനവാസൻ'];
const TRAFFIC_CARGOS = ['supplies','food','materials','water','return','empty'];
const TRAFFIC_STEP = .05;

function trafficLane(s, dir, offset) {
  const p = sample(s);
  const side = -dir * offset;
  return {x:p.x + Math.cos(p.heading)*side, y:p.y+.06,
    z:p.z - Math.sin(p.heading)*side, heading:p.heading+(dir<0?Math.PI:0)};
}

function createTraffic() {
  return Array.from({length:12}, (_, i) => {
    const dir = i % 2 === 0 ? 1 : -1;
    const offset = i * (total-44)/12;
    const cruise = 2.6+(i%3)*.32;
    return {id:'traffic-'+i, i, dir, cruise, speed:cruise,
      s:dir>0?22+offset:total-22-offset, offset:1.95, spin:0,
      trailerSpin:0, steer:0, braking:false, cut:0};
  });
}

function trafficPose(car) {
  const {i, id, s, dir, speed, offset, spin, trailerSpin, steer, braking, cut} = car;
  const p = trafficLane(s,dir,offset);
  const axle = trafficLane(s-dir*5.35,dir,offset);
  const hx = p.x-Math.sin(p.heading)*1.7, hz = p.z-Math.cos(p.heading)*1.7;
  const yaw = Math.atan2(hx-axle.x,hz-axle.z);
  const pitch = Math.atan2((sample(s+2).y-sample(s-2).y)*dir,4);
  return {...p,id,s,speed,steer,spin,braking,cut,pitch,ai:true,attached:true,loaded:i%6!==5,
    tractorName:TRACTOR_NAMES[(i+1)%TRACTOR_NAMES.length],cargoType:TRAFFIC_CARGOS[i%6],
    trailer:{...axle,x:hx-Math.sin(yaw)*3.65,z:hz-Math.cos(yaw)*3.65,
      heading:yaw,pitch:Math.atan2(p.y-axle.y,5.35),spin:trailerSpin}};
}

function trafficTarget(car, obstacles) {
  let speed = car.cruise, yielding = false;
  for (const obstacle of obstacles) {
    if (Math.abs(obstacle.s-car.s)>29) continue;
    const road = sample(obstacle.s);
    const facing = obstacle.heading-road.heading;
    const motion = Math.abs(obstacle.speed)>.25 ? Math.sign(obstacle.speed) : 1;
    const opposing = Math.cos(facing)*motion*car.dir < -.25;
    for (const point of [obstacle, obstacle.trailer]) {
      if (!point) continue;
      const dx = point.x-road.x, dz = point.z-road.z;
      const ahead = (obstacle.s-car.s)*car.dir +
        (dx*Math.sin(road.heading)+dz*Math.cos(road.heading))*car.dir;
      if (ahead < -4 || ahead > 24) continue;
      const side = (dx*Math.cos(road.heading)-dz*Math.sin(road.heading))*car.dir;
      if (opposing) yielding = true;
      const collision = Math.abs(side+car.offset)<2.65;
      if (collision && ahead>=-3) {
        speed = Math.min(speed, ahead<7.35?0:(ahead-7)*.43);
      } else if (opposing) {
        speed = Math.min(speed, Math.max(.95,(ahead-8)*.22));
      }
    }
  }
  return {speed,offset:yielding?2.85:1.95};
}

function stepTraffic(fleet, obstacles, dt) {
  for (const car of fleet) {
    const old = car.speed>.001 ? trafficPose(car).trailer : null;
    const target = trafficTarget(car,obstacles);
    const nextSpeed = car.speed + Math.max(-4.2*dt,Math.min(1.35*dt,target.speed-car.speed));
    car.braking = target.speed < car.cruise-.15 && nextSpeed < car.speed+.01;
    car.speed = nextSpeed;
    const movement = car.dir*car.speed*dt;
    car.s += movement;
    if (car.s>total-22 || car.s<22) {
      car.s = car.dir>0?22:total-22;
      car.offset = 1.95;
      car.cut++;
      continue;
    }
    const shift = car.speed*Math.max(-.32,Math.min(.32,target.offset-car.offset))*dt;
    car.offset += shift;
    car.steer = Math.atan2(-shift,Math.max(.01,Math.abs(movement)));
    car.spin += Math.hypot(movement,shift)/.63;
    if (car.speed>.001) {
      if (old) {
        const next = trafficPose(car).trailer;
        car.trailerSpin += Math.hypot(next.x-old.x,next.z-old.z)/.63;
      } else car.trailerSpin += Math.abs(movement)/.63;
    }
  }
}

export {TRACTOR_NAMES, TRAFFIC_CARGOS, TRAFFIC_STEP, createTraffic, trafficPose, trafficTarget, stepTraffic};


