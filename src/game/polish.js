// Shared environment and settings, used by the React and offline editions.
export const WEATHER={day:{name:'Sunny day',sky:[.66,.76,.72],fog:[45,220],light:1},cloud:{name:'Cloudy',sky:[.52,.59,.60],fog:[32,155],light:.72},rain:{name:'Monsoon rain',sky:[.35,.43,.44],fog:[19,105],light:.54},fog:{name:'Mountain fog',sky:[.72,.76,.74],fog:[8,58],light:.8},night:{name:'Night',sky:[.035,.06,.11],fog:[15,105],light:.19}};
export const QUALITY={low:.75,medium:1,high:1.5};
export const DEFAULT_SETTINGS={weather:'day',quality:'medium',engine:.55,environment:.35,ui:.4,steering:1,camera:1,headlights:false};
export const SETTINGS_KEY='sabarimala.settings.v5';
export function sanitizeSettings(value={}){let result={...DEFAULT_SETTINGS};for(let key of ['weather','quality'])if(Object.hasOwn(key==='weather'?WEATHER:QUALITY,value?.[key]))result[key]=value[key];for(let k of ['engine','environment','ui','steering','camera'])if(Number.isFinite(value?.[k]))result[k]=Math.max((k==='steering'||k==='camera') ? .5 : 0,Math.min((k==='steering'||k==='camera') ? 1.5 : 1,value[k]));if(typeof value?.headlights==='boolean')result.headlights=value.headlights;return result;}
export function readSettings(storage){try{return sanitizeSettings(JSON.parse((storage||localStorage).getItem(SETTINGS_KEY)||'{}'));}catch{return {...DEFAULT_SETTINGS};}}
export const preferences=readSettings();
export function setPreference(k,v,storage){Object.assign(preferences,sanitizeSettings({...preferences,[k]:v}));try{(storage||localStorage).setItem(SETTINGS_KEY,JSON.stringify(preferences));}catch{}return preferences;}
export function weatherColor(w){return '#'+w.sky.map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');}
