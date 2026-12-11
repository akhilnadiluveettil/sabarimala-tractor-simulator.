import {advanceCrossings} from './src/game/crossings.js';
import http from 'node:http';
import {updateRelayListeners,relayListeners,distributeAudio,drainAudio} from './src/game/voice-relay.js';
import {randomBytes,randomInt} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {TRACTOR_NAMES, createTraffic, stepTraffic, trafficPose, TRAFFIC_STEP} from './src/game/traffic.js';
import {total} from './src/game/world.js';
const rooms=new Map(),TTL=45000,MAX=8, alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const port=Number(process.env.PORT||8080),root=new URL('./release/',import.meta.url);
const game=await readFile(new URL('index.html',root));
const compressedGame=gzipSync(game,{level:5});
function prune(){let now=Date.now();for(let [code,r] of rooms){for(let [id,p] of r.players)if(now-p.seen>TTL)r.players.delete(id);if(!r.players.size)rooms.delete(code);}}
const cleaner=setInterval(prune,10000);cleaner.unref();
function json(res,status,obj){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(obj));}
function fail(status,message){throw Object.assign(Error(message),{status});}
async function readBody(req){let chunks=[],n=0;for await(let c of req){n+=c.length;if(n>12000)fail(413,'Request too large');chunks.push(c);}try{return JSON.parse(Buffer.concat(chunks));}catch{fail(400,'Invalid JSON');}}
function sanitizeName(name){if(typeof name!=='string')fail(400,'Enter a driver name');let v=name.trim().replace(/[\u0000-\u001f\u007f]/g,'').slice(0,28);if(!v)fail(400,'Enter a driver name');return v;}
const coords=['x','y','z','heading','pitch','spin'];function numbers(src,keys){let o={};for(let k of keys){let v=src?.[k];if(typeof v!=='number'||!Number.isFinite(v)||Math.abs(v)>1e7)fail(400,'Invalid vehicle position');o[k]=v;}if(Math.abs(o.x)>2000||Math.abs(o.z)>2000||Math.abs(o.y)>1000)fail(400,'Position out of bounds');return o;}
function cleanState(s){let q=numbers(s,[...coords,'s','speed','steer']);if(q.s<0||q.s>total+.1||Math.abs(q.speed)>30)fail(400,'Invalid vehicle state');let cargo=typeof s.cargoType==='string'?s.cargoType.slice(0,24):'supplies';return {...q,trailer:numbers(s.trailer,coords),attached:s.attached===true,loaded:s.loaded===true,lights:s.lights===true,phase:["attach","load","drive","failed","unload","complete"].includes(s.phase)?s.phase:"drive",checkpoint:Number.isFinite(s.checkpoint)?Math.max(0,Math.min(total,s.checkpoint)):0,cargoType:cargo,braking:s.braking===true,hornCount:Number.isSafeInteger(s.hornCount)?s.hornCount:0,cut:Number.isSafeInteger(s.cut)?s.cut:0};}
const safeAssets={'/manifest.webmanifest':['manifest.webmanifest','application/manifest+json'],'/sw.js':['sw.js','text/javascript'],'/icon-192.png':['icon-192.png','image/png'],'/icon-512.png':['icon-512.png','image/png']};
const server=http.createServer(async(req,res)=>{try{const path=new URL(req.url,'http://localhost').pathname;if(req.method==='GET'&&(path==='/'||path==='/index.html')){const acceptsGzip=/(?:^|,)\s*gzip\s*(?:,|$)/i.test(req.headers['accept-encoding']||'');const payload=acceptsGzip?compressedGame:game;res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':payload.length,'Cache-Control':'no-cache','Vary':'Accept-Encoding',...(acceptsGzip?{'Content-Encoding':'gzip'}:{})});return res.end(payload);}if(req.method==='GET'&&safeAssets[path]){let [file,type]=safeAssets[path];let data=await readFile(new URL(file,root));res.writeHead(200,{'Content-Type':type});return res.end(data);}if(req.method!=='POST'||!path.startsWith('/api/'))return json(res,404,{error:'Not found'});if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)fail(403,'Use the game server address to connect');const b=await readBody(req);prune();let action=path.slice(5),code=String(b.code||'').trim().toUpperCase(),r;
if(action==='create'||action==='join'){let driver=sanitizeName(b.driver),tractorName=TRACTOR_NAMES.includes(b.tractorName)?b.tractorName:TRACTOR_NAMES[0];if(action==='create'){if(rooms.size>=200)fail(503,'Server room limit reached');do{code=Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('');}while(rooms.has(code));r={epoch:Date.now(),players:new Map(),fleet:createTraffic(),trafficAt:Date.now()};rooms.set(code,r);}else {r=rooms.get(code);if(!r)fail(404,'Room not found or expired');}if(r.players.size>=MAX)fail(409,'Room is full (8 drivers)');let id=randomBytes(8).toString('hex'),token=randomBytes(24).toString('hex');const occupied=new Set([...r.players.values()].map(player=>player.spawn));let spawn=0;while(occupied.has(spawn))spawn++;r.players.set(id,{id,token,driver,tractorName,spawn,seen:Date.now(),state:null});return json(res,200,{code,id,token,spawn,epoch:r.epoch,now:Date.now()});}
r=rooms.get(code);let p=r?.players.get(b.id);if(!p||p.token!==b.token)fail(404,'Room disconnected or expired. Rejoin.');if(action==='leave'){r.players.delete(p.id);if(!r.players.size)rooms.delete(code);return json(res,200,{ok:true});}if(action==='audio'){
  if(!distributeAudio(r,p,b.pcm,Date.now()))fail(400,'Invalid audio frame or rate');
  return json(res,200,{ok:true});
}
if(action==='voice'){let now=Date.now();p.voiceTimes=(p.voiceTimes||[]).filter(t=>now-t<1000);if(p.voiceTimes.length>=40)fail(429,'Voice rate limit');p.voiceTimes.push(now);if(b.to){let target=r.players.get(b.to);if(!target||target===p)fail(404,'Voice peer unavailable');let sig=b.signal;if(!sig||typeof sig!=='object'||JSON.stringify(sig).length>10000)fail(400,'Invalid voice signal');if(sig.description){if(!['offer','answer'].includes(sig.description.type)||typeof sig.description.sdp!=='string')fail(400,'Invalid description');sig={description:sig.description};}else if(sig.candidate&&typeof sig.candidate.candidate==='string'){sig={candidate:sig.candidate};}else fail(400,'Invalid signal');target.voiceQueue=target.voiceQueue||[];if(target.voiceQueue.length>=128)fail(429,'Voice queue full');target.voiceQueue.push({from:p.id,signal:sig});return json(res,200,{ok:true});}let ice=[{urls:'stun:stun.l.google.com:19302'}];if(process.env.TURN_URL&&process.env.TURN_USERNAME&&process.env.TURN_CREDENTIAL)ice.push({urls:process.env.TURN_URL,username:process.env.TURN_USERNAME,credential:process.env.TURN_CREDENTIAL});let messages=p.voiceQueue||[];p.voiceQueue=[];updateRelayListeners(p,r,b.wantAudio,now);return json(res,200,{messages,ice,audio:drainAudio(p,now),needAudio:relayListeners(r,p.id,now).length>0,peers:[...r.players.values()].filter(q=>q!==p).map(q=>({id:q.id,driver:q.driver}))});}if(action!=='sync')fail(404,'Unknown action');const now=Date.now();
if(!p.windowStart||now-p.windowStart>=1000){p.windowStart=now;p.updates=0;}
if(++p.updates>24)fail(429,'Too many updates');
const ordered=Number.isSafeInteger(b.seq)&&b.seq>0;
if(!ordered&&now-p.seen<60&&p.state)fail(429,'Too many updates');
if(!ordered||b.seq>(p.seq||0)){
  const state=cleanState(b.state);
  p.at=Number.isFinite(b.sampleAt)?Math.max((p.at||0)+1,now-1200,Math.min(now,b.sampleAt)):now;
  p.state=state;
  p.seen=now;
  if(ordered)p.seq=b.seq;
}
const active=[...r.players.values()].filter(q=>q.state);
const obstacles=active.filter(q=>now-q.seen<3500).map(q=>q.state);
const crossings=advanceCrossings(r.crossings??=[0,0,0],now,[...obstacles,...r.fleet],total);
const stepMs=TRAFFIC_STEP*1000;
r.trafficAt=Math.max(r.trafficAt,now-500);
while(r.trafficAt+stepMs<=now){
  stepTraffic(r.fleet,obstacles,TRAFFIC_STEP);
  r.trafficAt+=stepMs;
}
const peers=active.filter(q=>q!==p).map(q=>({...q.state,id:q.id,driver:q.driver,
  tractorName:q.tractorName,ai:false,at:q.at}));
const traffic=r.fleet.filter(car=>Math.abs(car.s-p.state.s)<185).map(car=>({...trafficPose(car),at:r.trafficAt}));
return json(res,200,{peers,traffic,crossings,count:r.players.size,now});}catch(e){return json(res,e.status||500,{error:e.status?e.message:'Server error'});}});
server.listen(port,'0.0.0.0',()=>console.log('Sabarimala multiplayer: http://localhost:'+server.address().port));
