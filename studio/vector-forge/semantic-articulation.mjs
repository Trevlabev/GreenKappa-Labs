// The authored Illustration hierarchy is evidence, not permission to animate.
// Only complete source families with one unambiguous parent representative
// become reviewable attach links. Existing relationships are never replaced.
import {effectiveArtPolicy} from "./artwork-intelligence.mjs";
import {setLinks} from "./motion-links.mjs";
import {validateMotionScene} from "./motion-scene.mjs";
export function proposeSemanticArticulation(raw,families){
 const scene=validateMotionScene(raw),byId=new Map(scene.objects.map(o=>[o.id,o])),byObject=new Map(families.map(f=>[f.objectId,f])),old=scene.links?.items??[],occupied=new Set(old.map(l=>l.follower)),candidates=[];let withheld=0;
 for(const child of families){
  if(!child.parentObjectId)continue;const parent=byObject.get(child.parentObjectId);
  if(!parent||parent.members.length!==1){withheld+=child.members.length;continue;}
  const leader=parent.members[0].id,a=byId.get(leader);
  for(const m of child.members){const follower=m.id,b=byId.get(follower);
   if(!a||!b||a.kind!=="layer"||b.kind!=="layer"||leader===follower||a.parentId!==b.parentId||occupied.has(follower)||effectiveArtPolicy(scene,leader)!=="free"||effectiveArtPolicy(scene,follower)!=="free"){withheld++;continue;}
   const link={leader,follower,mode:"attach",delayMs:0,direction:"right"};
   try{setLinks(scene,[...old,...candidates,link]);candidates.push(link);occupied.add(follower);}catch{withheld++;}
  }
 }
 return {candidates,withheld};
}
export function applySemanticArticulation(raw,families,approved){
 const scene=validateMotionScene(raw),{candidates}=proposeSemanticArticulation(scene,families);
 if(!Array.isArray(approved)||!approved.length||approved.length>candidates.length)throw Error("Review at least one available relationship.");
 const keys=new Set(approved.map(l=>l.leader+"/"+l.follower));if(keys.size!==approved.length||approved.some(l=>!candidates.some(c=>JSON.stringify(c)===JSON.stringify(l))))throw Error("Outdated or altered articulation review.");
 return validateMotionScene(setLinks(scene,[...(scene.links?.items??[]),...approved]));
}
