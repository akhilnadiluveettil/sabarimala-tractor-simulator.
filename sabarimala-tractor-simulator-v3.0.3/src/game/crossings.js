const crossingFractions=[.29,.55,.81];
function advanceCrossings(starts,now,vehicles,total){
  for(let i=0;i<crossingFractions.length;i++){
    const s=total*crossingFractions[i];
    if(now-(starts[i]||0)<45000+i*3500)continue;
    const busy=vehicles.some(v=>Math.abs(v.s-s)<12+Math.min(40,Math.abs(v.speed||0)*3));
    if(!busy)starts[i]=now;
  }
  return starts;
}
export {crossingFractions,advanceCrossings};
