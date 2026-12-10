import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {createTraffic, stepTraffic, trafficPose} from '../src/game/traffic.js';
import {sample} from '../src/game/world.js';
import {receiveSnapshots, sampleSnapshots} from '../src/game/snapshots.js';

function driver(s, x=0) {
  const q=sample(s);
  return {...q,x:q.x+x,s,pitch:0,speed:3,steer:.2,spin:s/.63,
    attached:true,trailer:{...q,x:q.x+x,z:q.z-5.35,pitch:0,spin:s/.63}};
}

test('buffer smooths tractor, steering and trailer through yaw wrap, reverse and jitter',()=>{
  const tracks=new Map();
  const a={...driver(40),id:'remote',at:1000,heading:3.13,steer:-.4};
  const b={...driver(39),id:'remote',at:1110,heading:-3.13,steer:.4,speed:-3};
  receiveSnapshots(tracks,[a]);
  receiveSnapshots(tracks,[b]);
  receiveSnapshots(tracks,[a]);
  const [middle]=sampleSnapshots(tracks,1055);
  assert(Math.abs(Math.abs(middle.heading)-Math.PI)<.001);
  assert.equal(middle.z,(a.z+b.z)*.5);
  assert.equal(middle.steer,0);
  assert(middle.spin<a.spin && middle.spin>b.spin);
  assert(middle.trailer.spin<a.trailer.spin && middle.trailer.spin>b.trailer.spin);
  const hitchX=middle.x-Math.sin(middle.heading)*1.7;
  const hitchZ=middle.z-Math.cos(middle.heading)*1.7;
  assert(Math.abs(Math.hypot(middle.trailer.x-hitchX,middle.trailer.z-hitchZ)-3.65)<.001);
  assert.equal(sampleSnapshots(tracks,1350)[0].z,sampleSnapshots(tracks,1800)[0].z);
  receiveSnapshots(tracks,[{...b,at:1810,cut:1,z:120}]);
  assert.equal(sampleSnapshots(tracks,1780)[0].z,120);
  receiveSnapshots(tracks,[]);
  assert.deepEqual(sampleSnapshots(tracks,1850),[]);
});

test('opposing traffic yields, stops for a blocked lane and resumes with rolling tyres',()=>{
  const car=createTraffic()[1];
  car.s=98;

  for(let i=0;i<60;i++)stepTraffic([car],[driver(car.s-15)],.05);
  assert(car.offset>2.45);
  assert(car.speed<car.cruise);
  const obstruction=driver(car.s-8,2.85);
  for(let i=0;i<160;i++)stepTraffic([car],[obstruction],.05);
  assert(car.speed<.01);
  assert(car.braking);
  const stopped=trafficPose(car);
  for(let i=0;i<30;i++)stepTraffic([car],[obstruction],.05);
  assert.equal(car.spin,stopped.spin);
  assert.equal(car.trailerSpin,stopped.trailer.spin);
  for(let i=0;i<80;i++)stepTraffic([car],[],.05);
  assert(car.speed>=car.cruise-.01);
  assert(car.offset<2.25);
  assert(car.spin>stopped.spin);
  assert(car.trailerSpin>stopped.trailer.spin);
});

test('release and offline inline JavaScript parse and use the same game code',()=>{
  const read=name=>[...readFileSync(name,'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(r=>r[1]);
  const release=read('release/index.html'), offline=read('play-offline.html');
  assert.equal(release.length,2);
  assert.equal(offline.length,1);
  assert.equal(release[0],offline[0]);
  release.forEach(script=>new Script(script));
});

test('two room clients exchange timestamped tractor and trailer data with shared AI',async()=>{
  const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'0'}});
  try{
    const [banner]=await once(child.stdout,'data');
    const base='http://127.0.0.1:'+String(banner).match(/:(\d+)/)[1];
    async function post(action,body){
      const r=await fetch(base+'/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      assert.equal(r.status,200);
      return r.json();
    }
    const a=await post('create',{driver:'Driver A'});
    const b=await post('join',{code:a.code,driver:'Driver B'});
    const first=await post('sync',{...a,state:driver(30)});
    const second=await post('sync',{...b,state:driver(31)});
    assert.equal(second.count,2);
    assert.equal(second.peers[0].id,a.id);
    assert.equal(second.peers[0].at,first.now);
    assert.equal(second.peers[0].steer,.2);
    assert.equal(second.peers[0].trailer.spin,30/.63);
    assert(second.traffic.length>0);
    const shared=second.traffic[0];
    assert(first.traffic.some(q=>q.id===shared.id));
    await delay(115);
    const next=await post('sync',{...a,state:driver(31.3)});
    assert(next.peers.some(q=>q.id===b.id));
    assert(next.traffic.find(q=>q.id===shared.id).at>shared.at);
    await post('leave',b);
    await delay(70);
    assert.deepEqual((await post('sync',{...a,state:driver(32)})).peers,[]);
    for(const asset of ['/','/sw.js','/manifest.webmanifest','/icon-192.png','/icon-512.png']){
      assert.equal((await fetch(base+asset)).status,200);
    }
  }finally{child.kill();}
});

