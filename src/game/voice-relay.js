// Narrowband PCM fallback for a room member who cannot establish a direct call.
// Queue live audio only for authenticated listeners who request this sender.
const RELAY_SAMPLES=1280;
const RELAY_RATE=8000;
function updateRelayListeners(player,room,wanted,now){
  player.relayWanted=new Set((Array.isArray(wanted)?wanted:[]).slice(0,8)
    .filter(id=>id!==player.id && room.players.has(id)));
  player.relaySeen=now;
}
function relayListeners(room,sender,now){
  return [...room.players.values()].filter(p=>now-p.relaySeen<2200&&p.relayWanted?.has(sender));
}
function distributeAudio(room,player,pcm,now){
  const length=Math.ceil(RELAY_SAMPLES*2/3)*4;
  if(typeof pcm!=='string'||pcm.length!==length||!/^[A-Za-z0-9+/]+={0,2}$/.test(pcm))return false;
  if(now-(player.audioWindow||0)>=1000){player.audioWindow=now;player.audioCount=0;}
  if(++player.audioCount>10)return false;
  player.frameSeq=(player.frameSeq||0)+1;
  const frame={from:player.id,seq:player.frameSeq,at:now,pcm};
  for(const listener of relayListeners(room,player.id,now)){
    const queue=listener.audioQueue||[];
    listener.audioQueue=queue.filter(f=>now-f.at<850).slice(-31);
    listener.audioQueue.push(frame);
  }
  return true;
}
function drainAudio(player,now){
  const result=(player.audioQueue||[]).filter(f=>now-f.at<850 && player.relayWanted?.has(f.from));
  player.audioQueue=[];
  return result;
}
export {RELAY_SAMPLES,RELAY_RATE,updateRelayListeners,relayListeners,distributeAudio,drainAudio};
