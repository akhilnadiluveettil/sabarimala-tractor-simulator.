const cameraRig={mode:-1,yaw:0,pitch:.24,radius:16,position:null};
const cameraKeys=new Set();
const cameraClamp=(v,a,b)=>Math.max(a,Math.min(b,v));

function exploreView(v,mode){
  if(cameraRig.mode!==mode){
    cameraRig.mode=mode;
    cameraRig.yaw=v.heading;
    cameraRig.pitch=mode===3?.25:-.12;
    cameraRig.position=[v.x-12*Math.sin(v.heading),v.y+5,v.z-12*Math.cos(v.heading)];
  }
  if(mode<3)return null;
  const r=cameraRig,cos=Math.cos(r.pitch);
  const direction=[Math.sin(r.yaw)*cos,Math.sin(r.pitch),Math.cos(r.yaw)*cos];
  if(mode===3){
    const target=[v.x,v.y+1.65,v.z];
    const eye=[target[0]-direction[0]*r.radius,target[1]+direction[1]*r.radius,target[2]-direction[2]*r.radius];
    eye[1]=Math.max(eye[1],ground(eye[0],eye[2])+1);
    return {eye,target};
  }
  const eye=r.position;
  eye[0]=cameraClamp(eye[0],-80,roadX+75);
  eye[2]=cameraClamp(eye[2],-55,280);
  const floor=ground(eye[0],eye[2]);
  eye[1]=cameraClamp(eye[1],floor+1,floor+110);
  return {eye:[...eye],target:eye.map((x,i)=>x+direction[i]*12)};
}

function flyCamera(side,forward,up){
  const r=cameraRig;
  if(!r.position||r.mode!==4)return;
  r.position[0]+=side*Math.cos(r.yaw)+forward*Math.sin(r.yaw);
  r.position[2]+=forward*Math.cos(r.yaw)-side*Math.sin(r.yaw);
  r.position[1]+=up;
}

function bindCamera(canvas){
  const touches=new Map();
  function pair(){
    const [a,b]=touches.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.hypot(a.x-b.x,a.y-b.y)};
  }
  canvas.oncontextmenu=e=>{if(mode>=3)e.preventDefault();};
  canvas.onpointerdown=e=>{
    if(paused||mode<3||touches.size>=2)return;
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
    canvas.setPointerCapture(e.pointerId);
    e.preventDefault();
  };
  canvas.onpointermove=e=>{
    const prev=touches.get(e.pointerId);
    if(!prev||mode<3||paused)return;
    const before=touches.size===2?pair():null,dx=e.clientX-prev.x,dy=e.clientY-prev.y;
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(before){
      const after=pair(),scale=after.span-before.span;
      if(mode===3)cameraRig.radius=cameraClamp(cameraRig.radius*Math.exp(-scale*.008),3,85);
      else flyCamera((after.x-before.x)*.13,(before.y-after.y)*.13,scale*.10);
    }else if(mode===4&&e.buttons===2)flyCamera(dx*.13,-dy*.13,0);
    else{
      cameraRig.yaw+=(mode===3?-1:1)*dx*.007*preferences.camera;
      cameraRig.pitch=cameraClamp(cameraRig.pitch-dy*.006*preferences.camera,-1.25,1.35);
    }
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>touches.delete(e.pointerId);
  canvas.addEventListener('wheel',e=>{
    if(mode<3||paused)return;
    e.preventDefault();
    const d=cameraClamp(e.deltaY,-150,150);
    if(mode===3)cameraRig.radius=cameraClamp(cameraRig.radius*Math.exp(d*.002),3,85);
    else flyCamera(0,-d*.05,0);
  },{passive:false});
  const codes=['KeyI','KeyJ','KeyK','KeyL','KeyU','KeyO'];
  window.addEventListener('keydown',e=>{
    if(mode===4&&!paused&&codes.includes(e.code)&&!['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)){
      e.preventDefault();cameraKeys.add(e.code);
    }
  });
  window.addEventListener('keyup',e=>cameraKeys.delete(e.code));
  window.addEventListener('blur',()=>{cameraKeys.clear();touches.clear();});
}
function moveCameraFrame(dt){
  if(paused||mode!==4){cameraKeys.clear();return;}
  const axis=(a,b)=>Number(cameraKeys.has(a))-Number(cameraKeys.has(b));
  flyCamera(axis('KeyL','KeyJ')*dt*18,axis('KeyI','KeyK')*dt*18,axis('KeyU','KeyO')*dt*12);
}
