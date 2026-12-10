import {create} from 'zustand';import {newMission,readMission,saveMission,missionAction,recoverMission} from '../game/mission.js';import {clearInput,shiftGear} from '../game/drive.js';
type Mission=ReturnType<typeof newMission>;type State={mission:Mission;paused:boolean;started:boolean;camera:number;revision:number;status:string;saved:boolean;shiftMessage:string;shiftBlocked:boolean};
export const useGame=create<State>(()=>({mission:newMission(),paused:true,started:false,camera:0,revision:0,status:'',saved:!!readMission(),shiftMessage:'Tap + / − to shift',shiftBlocked:false}));
export function persist(){const s=useGame.getState();if(s.started){const ok=saveMission(s.mission);useGame.setState({saved:ok,status:ok?'Journey saved':'Browser storage unavailable'});}}
export function startJourney(id:string){clearInput();useGame.setState({mission:newMission(id),paused:false,started:true,shiftMessage:'Tap + / − to shift',shiftBlocked:false});persist();}
export function continueJourney(){const s=useGame.getState(),m=s.started?s.mission:readMission();if(m){clearInput(s.started);useGame.setState({mission:m,started:true,paused:m.phase==='complete'});}}
export function pause(){clearInput(true);const s=useGame.getState();if(!s.started)return;useGame.setState({paused:s.mission.phase==='complete'||!s.paused});if(!s.paused)persist();}
export function gear(n:number|'up'|'down'){const s=useGame.getState();if(s.paused||s.mission.phase!=='drive')return;const r=shiftGear(s.mission.drive,n);useGame.setState(s=>({revision:s.revision+1,shiftMessage:r.message,shiftBlocked:!r.ok}));}
export function camera(){useGame.setState(s=>({camera:(s.camera+1)%3}));}
export function action(a:string){const s=useGame.getState();if(missionAction(s.mission,a)){useGame.setState(t=>({revision:t.revision+1,paused:t.mission.phase==='complete'||t.paused}));persist();}}
export function recover(){recoverMission(useGame.getState().mission);persist();}
