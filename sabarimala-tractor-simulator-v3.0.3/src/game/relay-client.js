const RELAY_RATE=8000, RELAY_SAMPLES=1280;
let relayCapture=null, relayReceiver=new Map(), relayGeneration=0;
function stopRelayCapture(){
  if(!relayCapture)return;
  for(const node of relayCapture.nodes)node.disconnect();
  relayCapture.processor.onaudioprocess=null;
  relayCapture=null;
}
function resetRelay(){
  stopRelayCapture();
  for(const state of relayReceiver.values()){
    state.gain.disconnect();
  }
  relayReceiver.clear();
  relayGeneration++;
}
function startRelayCapture(){
  const track=voiceTrack();
  if(!track?.enabled||context?.state!=='running'||!voice.stream){stopRelayCapture();return;}
  if(relayCapture?.track===track)return;
  stopRelayCapture();
  const source=context.createMediaStreamSource(voice.stream);
  // The compatibility capture path also works on phones without AudioWorklet.
  const processor=context.createScriptProcessor(2048,1,1),silent=context.createGain();
  silent.gain.value=0;
  source.connect(processor).connect(silent).connect(context.destination);
  relayCapture={track,processor,nodes:[source,processor,silent]};
  let pos=0,phase=0,sum=0,count=0,inflight=0;
  const bytes=new Uint8Array(RELAY_SAMPLES*2),view=new DataView(bytes.buffer);
  const auth=voiceAuth(),generation=relayGeneration;
  processor.onaudioprocess=e=>{
    if(generation!==relayGeneration||auth.id!==convoy.id||!track.enabled||!voice.enabled||document.hidden){
      pos=phase=sum=count=0;return;
    }
    const samples=e.inputBuffer.getChannelData(0);
    for(const sample of samples){
      sum+=sample;count++;phase+=RELAY_RATE;
      if(phase<context.sampleRate)continue;
      phase-=context.sampleRate;
      view.setInt16(pos*2,Math.round(Math.max(-1,Math.min(1,sum/count))*32767),true);
      pos++;sum=count=0;
      if(pos<RELAY_SAMPLES)continue;
      pos=0;
      if(inflight>=2)continue;
      const pcm=btoa(String.fromCharCode(...bytes));inflight++;
      roomRequest('audio',{...auth,pcm}).catch(()=>{}).finally(()=>inflight--);
    }
  };
}
function directAudioReady(p){
  return p && ['connected','completed'].includes(p.pc.iceConnectionState) &&
    (p.transceiver?.currentDirection==='sendrecv'||p.transceiver?.currentDirection==='recvonly') &&
    Boolean(p.audio.srcObject?.getAudioTracks().some(track=>track.readyState==='live'&&!track.muted)) && !p.blocked;
}
function relayWanted(){
  if(!voice.speaker)return [];
  return (voice.members||[]).filter(q=>!voice.muted.has(q.id)&&!directAudioReady(voice.peers.get(q.id)))
    .map(q=>q.id);
}
function updateRelayGains(driver){
  for(const [id,state] of relayReceiver){
    const peer=convoy.peers.find(q=>q.id===id);
    const range=voice.mode==='nearby'?(peer?Math.max(0,1-Math.hypot(peer.x-driver.x,peer.z-driver.z)/80):0):1;
    const active=voice.speaker&&!voice.muted.has(id)&&!directAudioReady(voice.peers.get(id))&&!document.hidden;
    state.gain.gain.value=active?voice.volume*range:0;
  }
}
function receiveRelay(frames,driver){
  if(context?.state!=='running'||!voice.speaker)return;
  for(const frame of frames||[]){
    if(voice.muted.has(frame.from)||directAudioReady(voice.peers.get(frame.from)))continue;
    let state=relayReceiver.get(frame.from);
    if(!state){
      const gain=context.createGain();gain.connect(context.destination);
      state={seq:0,next:0,gain};relayReceiver.set(frame.from,state);
    }
    if(frame.seq<=state.seq)continue;
    state.seq=frame.seq;
    const raw=atob(frame.pcm);
    if(raw.length!==RELAY_SAMPLES*2)continue;
    const buffer=context.createBuffer(1,RELAY_SAMPLES,RELAY_RATE),out=buffer.getChannelData(0);
    for(let i=0;i<out.length;i++){
      let v=raw.charCodeAt(i*2)|(raw.charCodeAt(i*2+1)<<8);
      out[i]=(v>=32768?v-65536:v)/32768;
    }
    if(state.next>context.currentTime+.8)continue;
    const node=context.createBufferSource();node.buffer=buffer;node.connect(state.gain);
    const when=Math.max(context.currentTime+.025,state.next);
    node.start(when);state.next=when+buffer.duration;
    node.onended=()=>node.disconnect();
  }
  updateRelayGains(driver);
}

