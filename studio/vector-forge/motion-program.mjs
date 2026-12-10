// Program operations preserve unrelated legacy tracks and source registration.
import {validateMotionScene,CHANNELS,detachProgram} from "./motion-scene.mjs";
import {wholeArtwork} from "./motion-presets.mjs";
import {validateProgram,compileProgramTracks,ownedTrackIds} from "./motion-language.mjs";
const id=t=>t.objectId+":"+t.channel;
export function programEdit(raw,blocks,{replace=false}={}){
 let s=validateMotionScene(raw);const old=ownedTrackIds(s.program),normalized=blocks.length?validateProgram({version:1,blocks},s):null,newIds=ownedTrackIds(normalized);
 const conflicts=s.tracks.filter(t=>newIds.has(id(t))&&!old.has(id(t)));
 if(conflicts.length&&!replace)throw Error("These blocks replace existing keyframes on the same properties. Confirm replacement.");
 s.tracks=s.tracks.filter(t=>!old.has(id(t))&&!newIds.has(id(t)));
 s=detachProgram(s);
 if(normalized){s.version=s.links?5:s.camera?4:s.artwork?3:2;s.program=normalized;s.tracks.push(...compileProgramTracks(normalized,s,CHANNELS));}
 return validateMotionScene(s);
}
export function programTarget(raw,target){
 if(target!=="whole")return {scene:validateMotionScene(raw),target};
 return wholeArtwork(raw);
}
export function retimeProgram(raw,durationMs){
 const s=validateMotionScene(raw);
 if(!Number.isInteger(durationMs)||durationMs<1000||durationMs>30000)throw Error("Choose 1–30 seconds.");
 const old=ownedTrackIds(s.program),ratio=durationMs/s.durationMs,blocks=s.program?.blocks.map(b=>{const startMs=Math.round(b.startMs*ratio);return {...b,startMs,durationMs:Math.round((b.startMs+b.durationMs)*ratio)-startMs};})||[];
 s.tracks=s.tracks.filter(t=>!old.has(id(t)));for(const t of s.tracks)for(const k of t.keys)k.ms=Math.round(k.ms*ratio);
 s.durationMs=durationMs;return programEdit(detachProgram(s),blocks,{replace:false});
}
