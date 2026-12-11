import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {spawn} from 'node:child_process';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {bindMicrophone,prepareVoiceOffer,applyVoiceDescription} from '../src/game/voice-session.js';
import {receiveSnapshots,sampleSnapshots} from '../src/game/snapshots.js';

function fakePeer(){
  const sections=[];
  const audio=()=>({mid:null,receiver:{track:{kind:'audio'}},sender:{async replaceTrack(t){this.track=t;}}});
  const pc={
    getTransceivers:()=>sections,
    addTransceiver(){const t=audio();sections.push(t);return t;},
    async createOffer(){return {type:'offer'};},
    async createAnswer(){return {type:'answer'};},
    async setLocalDescription(s){this.localDescription=s;},
    async setRemoteDescription(s){if(s.type==='offer')sections.push({...audio(),mid:'0'});},
    async addIceCandidate(c){this.lastCandidate=c;}
  };
  return {pc,queue:[]};
}

test('both WebRTC roles send on the negotiated audio section, including late microphone enable',async()=>{
  const caller=fakePeer(),callee=fakePeer();
  const laptop={name:'laptop'},mobile={name:'phone'};
  await prepareVoiceOffer(caller,laptop);
  callee.queue.push('ice');
  await applyVoiceDescription(callee,caller.pc.localDescription,()=>null);
  assert.equal(callee.pc.getTransceivers().length,1);
  assert.equal(callee.pc.lastCandidate,'ice');
  assert.equal(callee.transceiver.direction,'sendrecv');
  await bindMicrophone(callee,mobile);
  await applyVoiceDescription(caller,callee.pc.localDescription,()=>laptop);
  assert.equal(caller.transceiver.sender.track,laptop);
  assert.equal(callee.transceiver.sender.track,mobile);
  await bindMicrophone(callee,null);
  await bindMicrophone(callee,mobile);
  assert.equal(callee.transceiver.sender.track,mobile);
});

const pose={x:0,y:0,z:0,pitch:0,heading:0,spin:0};
const state={...pose,s:8,speed:0,steer:0,hornCount:2,trailer:pose};
test('packet gaps hold the remote driver and explicit departures remove the vehicle',()=>{
  const tracks=new Map();
  receiveSnapshots(tracks,[{...state,id:'driver',at:1000}]);
  assert.equal(sampleSnapshots(tracks,6000)[0].id,'driver');
  receiveSnapshots(tracks,[]);
  assert.equal(sampleSnapshots(tracks,6000).length,0);
});
test('room assigns separate spawn positions and ignores delayed writes from the same phone',async()=>{
  const proc=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'0'}});
  try{
    const [line]=await once(proc.stdout,'data');
    const base='http://127.0.0.1:'+String(line).match(/:(\d+)/)[1];
    async function post(action,args){
      const res=await fetch(base+'/api/'+action,{method:'POST',body:JSON.stringify(args)});
      assert.equal(res.status,200);return res.json();
    }
    const a=await post('create',{driver:'Phone'}),b=await post('join',{code:a.code,driver:'Laptop'});
    assert.notEqual(a.spawn,b.spawn);
    await post('sync',{...a,seq:8,state:{...state,x:6,hornCount:9}});
    await post('sync',{...a,seq:7,state:{...state,x:3,hornCount:8}});
    const response=await post('sync',{...b,seq:1,state});
    assert.equal(response.peers[0].x,6);
    assert.equal(response.peers[0].hornCount,9);
  }finally{proc.kill();}
});

const html=readFileSync('release/index.html','utf8');
const between=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
test('bundled soft horn has audible PCM, a smooth envelope and two local/remote playback paths',()=>{
  const data=Buffer.from(html.match(/const BEEP_URL="data:audio\/wav;base64,([^"]+)"/)[1],'base64');
  assert.equal(data.toString('ascii',0,4),'RIFF');
  let peak=0;
  for(let i=44;i<data.length;i+=2)peak=Math.max(peak,Math.abs(data.readInt16LE(i)));
  assert(peak>7000&&peak<15000);
  const events=[];
  const sandbox=vm.createContext({Audio:class{play(){events.push(this.volume);return Promise.resolve();}},
    performance:{now:()=>500},preferences:{ui:.5},convoy:{heard:new Map()},unlockAudio:async()=>true});
  vm.runInContext(between('const BEEP_URL=','function updateAudio')+'\n'+between('function playHorn()','function toggleLights()'),sandbox);
  vm.runInContext("playHorn();playHorn();trackHorns([{id:'p',hornCount:3,at:10,x:0,z:0}],{x:0,z:0},10);trackHorns([{id:'p',hornCount:4,at:20,x:0,z:0}],{x:0,z:0},20);",sandbox);
  assert.deepEqual(events,[.5,.4]);
});
test('choices restore across sessions while microphone capture remains opt-in',()=>{
  const store=new Map(),els=new Map();
  const sandbox=vm.createContext({localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
    $:id=>{if(!els.has(id))els.set(id,{});return els.get(id);},voice:{enabled:false},paState:{},GOODS:[{id:'water'}],mode:0});
  store.set('sabarimala.choices',JSON.stringify({view:2,cargo:'water',range:'nearby',speaker:false,ptt:true,voiceVolume:.3,music:false,pa:false}));
  vm.runInContext(between('function loadChoices()','function ui()')+';restoreChoices();cycleCamera();',sandbox);
  assert.equal(els.get('#cargoChoice').value,'water');
  assert.equal(sandbox.voice.enabled,false);
  assert.equal(sandbox.voice.ptt,true);
  assert.equal(sandbox.voice.volume,.3);
  assert.equal(sandbox.paState.musicEnabled,false);
  assert.equal(JSON.parse(store.get('sabarimala.choices')).view,3);
});
