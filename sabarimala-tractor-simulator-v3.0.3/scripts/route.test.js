import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {sample,total,route} from '../src/game/world.js';
const html=readFileSync('release/index.html','utf8');
function section(first,last){return html.slice(html.indexOf(first),html.indexOf(last,html.indexOf(first)));}
test('extended road is continuous through nine hairpins and ends on a level unloading approach',()=>{
  assert(Math.abs(total-2000)<1e-7);
  let bends=0,dir=1;
  for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i];
    assert(Math.hypot(...b.map((v,k)=>v-a[k]))<3.2);
    const dz=b[2]-a[2];
    if(Math.abs(dz)>1&&Math.sign(dz)!==dir){dir=-dir;bends++;}
  }
  assert.equal(bends,9);assert.equal(sample(total).y,sample(total-12).y);
});
test('tiger and elephant patrols maintain separation from every sampled pilgrim',()=>{
  const ctx=vm.createContext({sample,total,convoy:{room:false},offlineCrossings:[]});
  const world=readFileSync('src/game/world.js','utf8').split('export {')[0];
  vm.runInContext(world+section('const roadSegments=','function mesh()')+section('function local(p,','function localBox(')+section('function crossingPeople(','function makeAnimal(')+html.split('\n').find(l=>l.startsWith('function wildlifeStates(')),ctx);
  const seen=new Set();
  for(let t=0;t<360;t+=3){
    const animals=vm.runInContext('wildlifeStates('+t+', "high",145)',ctx);
    const people=vm.runInContext('pilgrimStates('+t+', "high",145)',ctx);
    for(const a of animals.filter(a=>['tiger','calf','elephant'].includes(a.kind))){
      seen.add(a.kind);
      for(const p of people)assert(Math.hypot(p.x-a.x,p.z-a.z)>(a.kind==='tiger'?60:40));
    }
  }
  assert.equal(seen.size,3);
});
test('terrain triangles ground props and leave the temple courtyard level',()=>{
  const ctx=vm.createContext({});
  const world=readFileSync('src/game/world.js','utf8').split('export {')[0];
  vm.runInContext(world+section('const roadSegments=','function mesh()'),ctx);
  const result=vm.runInContext(`(()=>{
    let error=0,clip=-Infinity,triangles=0;
    function verify(m,a,b,c,d){
      for(const [p,q,r] of [[a,b,c],[a,c,d]]){
        const x=(p[0]+q[0]+r[0])/3,z=(p[2]+q[2]+r[2])/3;
        if(p[0]<-96||r[0]>roadX+96||p[2]<-72||r[2]>312)continue;
        error=Math.max(error,Math.abs(ground(x,z)-(p[1]+q[1]+r[1])/3));triangles++;
      }
    }
    globalThis.quad=verify;landscape({});
    for(let s=0;s<=total;s+=2){let p=sample(s);for(let d of [-3.8,0,3.8]){
      clip=Math.max(clip,ground(p.x+Math.cos(p.heading)*d,p.z-Math.sin(p.heading)*d)-p.y);
    }}
    return {error,clip,triangles,terrace:Math.abs(ground(summitSite.x+26,summitSite.z)-summitSite.y)};
  })()`,ctx);
  assert.ok(result.triangles>10000);assert.ok(result.error<1e-6,JSON.stringify(result));
  assert.ok(result.clip<.03,JSON.stringify(result));assert.ok(result.terrace<.3);
});
test('loaded tractor follows all nine bends and stops within the unloading bay',()=>{
  const ctx=vm.createContext({preferences:{steering:1},input:{},currentWeather:()=>'day'});
  const world=readFileSync('src/game/world.js','utf8').split('export {')[0];
  vm.runInContext(world+section('const roadSegments=','function mesh()')+section('function roadRoughness(','function roadSurface(')+section('const VEHICLE=','function recover('),ctx);
  const result=vm.runInContext(`(()=>{
    const d=newDrive();d.gear=2;d.load=1600;let maxOffset=0,trailerOffset=0;
    for(let i=0;i<50000;i++){
      const dest=sample(d.s+4),error=angle(Math.atan2(dest.x-d.x,dest.z-d.z)-d.heading);
      input.left=error>.03;input.right=error<-.03;input.brake=d.s>total-5;input.gas=!input.brake;
      step(d,1/60);maxOffset=Math.max(maxOffset,nearest(d.x,d.z).d);
      trailerOffset=Math.max(trailerOffset,nearest(d.trailer.x,d.trailer.z).d);
      if(d.done)break;
    }return {s:d.s,done:d.done,maxOffset,trailerOffset};
  })()`,ctx);
  assert.ok(result.done&&result.s>1993&&result.maxOffset<3&&result.trailerOffset<4,JSON.stringify(result));
});
import {advanceCrossings} from '../src/game/crossings.js';
test('a crossing group waits for vehicles and observes its cooldown',()=>{
  const times=[0,0,0];
  advanceCrossings(times,100000,[{s:565,speed:6}],2000);
  assert.deepEqual(times,[0,100000,100000]);
  advanceCrossings(times,101000,[],2000);
  assert.deepEqual(times,[101000,100000,100000]);
});
test('tractor and trailer contacts fail the safety objective, a close pass clears it and retry restores cargo',()=>{
  const ctx=vm.createContext({total:2000,input:{},clearInput(){},newDrive:s=>({s}),crossingPeople:()=>ctx.people,nearest:()=>({d:0})});
  vm.runInContext(section('function insideBody(','function tickMission(')+section('function missionAction(','function pedestrianBrake('),ctx);
  for(const x of [0,8,10]){
    const drive={s:580,x:0,z:0,heading:0,speed:3,load:1000,elapsed:34,cargo:93,trailer:{x:8,z:0,heading:0}};
    ctx.m={drive,phase:'drive',goods:'safe',checkpoint:250};ctx.people=[{x,z:0}];
    vm.runInContext('pedestrianObjective(m)',ctx);
    if(x===10){assert.equal(ctx.m.phase,'drive');continue;}
    assert.equal(ctx.m.phase,'failed');assert.equal(ctx.m.drive.speed,0);
    assert.equal(vm.runInContext("missionAction(m,'failed')",ctx),true);
    assert.equal(ctx.m.phase,'drive');assert.equal(ctx.m.drive.s,250);assert.equal(ctx.m.drive.cargo,93);
  }
});
test('river mesh is bounded by its shoreline and stays outside the road',()=>{
  const ctx=vm.createContext({});
  const world=readFileSync('src/game/world.js','utf8').split('export {')[0];
  vm.runInContext(world+section('const roadSegments=','function mesh()')+
    section('function mesh()','function box(')+section('function pambaWater(m){','function pilgrimageScenery('),ctx);
  const data=vm.runInContext(`(()=>{
    const water=mesh();pambaWater(water);
    let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
    let minY=Infinity,maxY=-Infinity,minRoad=Infinity,maxRadius=0;
    for(let i=0;i<water.p.length;i+=3){
      const [x,y,z]=water.p.slice(i,i+3);
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);
      minY=Math.min(minY,y);maxY=Math.max(maxY,y);minRoad=Math.min(minRoad,nearest(x,z).d);maxRadius=Math.max(maxRadius,riverRadius(x,z));
    }
    return {triangles:water.p.length/9,minX,maxX,minZ,maxZ,minY,maxY,minRoad,maxRadius};
  })()`,ctx);
  assert.ok(data.triangles>10&&data.maxX-data.minX<22&&data.maxZ-data.minZ<50,JSON.stringify(data));
  assert.ok(Math.abs(data.minY+2)<1e-8&&Math.abs(data.maxY+2)<1e-8,JSON.stringify(data));
  assert.ok(data.minRoad>10&&data.maxRadius<1.4,JSON.stringify(data));
});
test('the elephant warning sign renders every letter',()=>{
  const match=html.match(/glyphs=\{([^}]+)\}/);
  assert.ok(match);
  const glyphs=[...match[1].matchAll(/([A-Z]):\[/g)].map(m=>m[1]);
  for(const letter of 'ELEPHANT')assert.ok(glyphs.includes(letter),letter);
});

