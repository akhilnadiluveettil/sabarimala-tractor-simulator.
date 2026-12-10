import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {sample,total,route} from '../src/game/world.js';
const html=readFileSync('release/index.html','utf8');
function section(first,last){return html.slice(html.indexOf(first),html.indexOf(last,html.indexOf(first)));}
test('extended road is continuous through fifteen hairpins and ends on a level unloading approach',()=>{
  assert(total>3100);
  let bends=0,dir=1;
  for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i];
    assert(Math.hypot(...b.map((v,k)=>v-a[k]))<2.7);
    const dz=b[2]-a[2];
    if(Math.abs(dz)>1&&Math.sign(dz)!==dir){dir=-dir;bends++;}
  }
  assert.equal(bends,15);assert.equal(sample(total).y,sample(total-12).y);
});
test('tiger and elephant patrols maintain separation from every sampled pilgrim',()=>{
  const ctx=vm.createContext({sample,total});
  const world=readFileSync('src/game/world.js','utf8').split('export {')[0];
  vm.runInContext(world+section('const roadSegments=','function mesh()')+section('function local(p,','function localBox(')+section('function pilgrimStates(','function makeAnimal(')+html.split('\n').find(l=>l.startsWith('function wildlifeStates(')),ctx);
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
