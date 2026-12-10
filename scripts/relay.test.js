import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

test('authenticated room audio travels both directions, only on request, with mute and room isolation',async()=>{
  const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'0'}});
  try{
    const [line]=await once(child.stdout,'data');
    const base='http://127.0.0.1:'+String(line).match(/:(\d+)/)[1];
    const post=async(action,payload)=>{
      const res=await fetch(base+'/api/'+action,{method:'POST',body:JSON.stringify(payload)});
      return {status:res.status,...await res.json()};
    };
    const phone=await post('create',{driver:'Phone'}), laptop=await post('join',{code:phone.code,driver:'Laptop'});
    const outside=await post('create',{driver:'Other room'});
    const chunkA=Buffer.alloc(2560,0x11).toString('base64'),chunkB=Buffer.alloc(2560,0x33).toString('base64');
    const poll=(p,other)=>post('voice',{...p,wantAudio:other?[other.id]:[]});
    await poll(outside,phone);
    await poll(phone,laptop);
    assert.equal((await poll(laptop,phone)).needAudio,true);
    assert.equal((await post('audio',{...phone,token:'bad',pcm:chunkA})).status,404);
    assert.equal((await post('audio',{...phone,pcm:chunkA})).status,200);
    assert.equal((await post('audio',{...laptop,pcm:chunkB})).status,200);
    assert.equal((await poll(laptop,phone)).audio[0].pcm,chunkA);
    assert.equal((await poll(phone,laptop)).audio[0].pcm,chunkB);
    assert.equal((await poll(outside,phone)).audio.length,0);
    assert.equal((await poll(phone,laptop)).audio.length,0);
    await poll(laptop,null);
    assert.equal((await poll(phone,laptop)).needAudio,false);
    await post('audio',{...phone,pcm:chunkA});
    assert.equal((await poll(laptop,phone)).audio.length,0);
    assert.equal((await post('audio',{...phone,pcm:'short'})).status,400);
  }finally{child.kill();}
});
