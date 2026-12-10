// Only the offerer creates a transceiver. The answerer binds its microphone
// to the audio section negotiated by the remote offer.
async function bindMicrophone(peer, track) {
  if (!peer.transceiver) return;
  await peer.transceiver.sender.replaceTrack(track);
}

async function prepareVoiceOffer(peer, track) {
  peer.transceiver = peer.pc.addTransceiver('audio', {direction:'sendrecv'});
  await bindMicrophone(peer, track);
  await peer.pc.setLocalDescription(await peer.pc.createOffer());
}

async function applyVoiceDescription(peer, description, getTrack) {
  await peer.pc.setRemoteDescription(description);
  if (description.type === 'offer') {
    peer.transceiver = peer.pc.getTransceivers().find(t =>
      t.mid !== null && t.receiver.track.kind === 'audio');
    if (!peer.transceiver) throw Error('Voice offer did not include audio');
    peer.transceiver.direction = 'sendrecv';
    await bindMicrophone(peer, getTrack());
    await peer.pc.setLocalDescription(await peer.pc.createAnswer());
  }
  for (const candidate of peer.queue.splice(0)) {
    try { await peer.pc.addIceCandidate(candidate); } catch { /* Obsolete ICE generation. */ }
  }
}
export {bindMicrophone, prepareVoiceOffer, applyVoiceDescription};
