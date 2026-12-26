import test from "node:test";
import {distanceTransform,compileMorph,validateTransformPlan,sampleTransformClip,sampleTransformEvent} from "../motion-transform.mjs";
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
function tests(){
 const eq=(a,b,msg)=>check(JSON.stringify(a)===JSON.stringify(b),msg);
 const mask=new Uint8Array(35);mask[1]=mask[19]=mask[33]=1;
 const dt=distanceTransform(mask,7,5);for(let y=0;y<5;y++)for(let x=0;x<7;x++){let best=Infinity;for(let j=0;j<35;j++)if(mask[j])best=Math.min(best,(x-j%7)**2+(y-Math.floor(j/7))**2);const i=y*7+x;eq(dt.distance[i],best,"EDT oracle");check(mask[dt.indices[i]]===1,"Nearest feature");}
 const w=16,h=16;
 const make=(predicate,color)=>{const data=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(predicate(x,y))data.set([...color,255],(y*w+x)*4);return {width:w,height:h,data};};
 const A=make((x,y)=>(x-7)**2+(y-7)**2<25,[10,100,90]),B=make((x,y)=>x>2&&x<13&&y>3&&y<12,[230,220,190]),m=compileMorph(A,B);
 eq([...m.render(0).data],[...A.data],"Exact start");eq([...m.render(1).data],[...B.data],"Exact end");check(m.render(.5).data.some((v,i)=>i%4===3&&v>0),"Intermediate visible");
 const mid=m.render(.5).data;check(mid.some((v,i)=>i%4===3&&v!==A.data[i])&&mid.some((v,i)=>i%4===3&&v!==B.data[i]),"Intermediate alpha differs from both endpoints");
 eq([...mid],[...m.render(.5).data],"Deterministic");m.render(0).data.fill(0);eq([...m.render(0).data],[...A.data],"Immutable endpoint");
 const fail=(fn,msg)=>{let threw=false;try{fn()}catch{threw=true;}check(threw,msg)};
 fail(()=>compileMorph(make(()=>false,[0,0,0]),B),"Reject empty");
 fail(()=>m.render(NaN),"Reject invalid progress");fail(()=>compileMorph({...A,width:513},B),"Reject oversized");
 const full=make(()=>true,[11,22,33]);check(compileMorph(full,B).render(.5).data.some(v=>v>0),"Full opaque supported");
 const src={artworkSHA256:"a".repeat(64),manifestSHA256:"b".repeat(64),width:16,height:16},dst={...src,artworkSHA256:"c".repeat(64)};
 const S={source:src,objects:[{id:"a",kind:"layer"},{id:"b",kind:"layer"}]},D={source:dst,objects:[{id:"x",kind:"layer"}]};
 const clip={id:"c1",sourceIds:["a","b"],targetIds:["x"],startMs:100,endMs:1100,ease:"smooth",arc:[-20,10],rotation:12};
 const p={format:"inklith.motion-transform",version:1,source:src,target:dst,durationMs:1500,fps:30,clips:[clip]};
 eq(validateTransformPlan(p,S,D),p,"Plan roundtrip");eq(sampleTransformClip(clip,100),{progress:0,offset:[0,0],rotation:0},"Start pose");eq(sampleTransformClip(clip,600),{progress:.5,offset:[-20,10],rotation:12},"Mid pose");eq(sampleTransformClip(clip,1200),{progress:1,offset:[0,0],rotation:0},"End pose");
 fail(()=>validateTransformPlan({...p,target:src},S,D),"Source hash mismatch");
 fail(()=>validateTransformPlan({...p,clips:[clip,{...clip,id:"c2"}]},S,D),"Reject overlapping mappings");
 fail(()=>validateTransformPlan({...p,clips:[{...clip,sourceIds:["missing"]}]},S,D),"Reject missing layer");
 fail(()=>validateTransformPlan({...p,clips:[{...clip,endMs:1600}]},S,D),"Reject out-of-range timing");
 const target={...D,objects:[...D.objects,{id:"y",kind:"layer"}]};
 const event={id:"e1",side:"target",layerId:"y",startMs:1200,endMs:1450,effect:"slide",ease:"linear",offset:[0,40]};
 const v2={...p,version:2,events:[event]};eq(validateTransformPlan(v2,S,target),v2,"V2 event roundtrip");
 eq(sampleTransformEvent(event,1000),{visible:0,opacity:0,offset:[0,40]},"Before reveal");
 eq(sampleTransformEvent(event,1325),{visible:.5,opacity:.5,offset:[0,20]},"Reveal midpoint");
 eq(sampleTransformEvent(event,1500),{visible:1,opacity:1,offset:[0,0]},"Reveal end");
 eq(sampleTransformEvent({...event,side:"source",effect:"wipe-right"},1325),{visible:.5,opacity:1,offset:[0,0]},"Wipe exit");
 fail(()=>validateTransformPlan({...v2,events:[{...event,layerId:"x"}]},S,target),"Mapped layer cannot reveal independently");
 fail(()=>validateTransformPlan({...v2,events:[event,{...event,id:"e2"}]},S,target),"Duplicate event ownership");
 fail(()=>validateTransformPlan({...v2,events:[{...event,endMs:1501}]},S,target),"Event duration overflow");
 fail(()=>validateTransformPlan({...p,events:[event]},S,target),"V1 cannot silently accept events");
 return "EDT oracle, endpoints, interpolation, determinism, immutability, bounds, full/empty masks, plan binding, timing, ownership and reveal events passed.";
}
test("local transformation kernel and source-bound plan",()=>tests());

test("correspondence proposes exact registered identities only, respects existing mappings and ambiguity",async()=>{
 const {suggestTransformCorrespondence,applyTransformCorrespondence}=await import("../motion-transform.mjs");
 const assert=(await import("node:assert/strict")).default,source={artworkSHA256:"a".repeat(64),manifestSHA256:"b".repeat(64),width:100,height:100},target={...source,artworkSHA256:"c".repeat(64)};
 const scene=(s,ids)=>({source:s,objects:ids.map(id=>({id,kind:"layer"}))}),S=scene(source,["a","b","c"]),T=scene(target,["x","y","z"]),family=(objectId,id,region)=>({objectId,name:"Same display name",count:1,members:[{id,region}]});
 const A=[family("soi-a","a","vf-a"),family("soi-b","b","vf-b"),family("soi-c","c","vf-c")],B=[family("soi-b","x","vf-b"),family("soi-a","y","vf-a"),family("soi-d","z","vf-c")];
 const review=suggestTransformCorrespondence(S,T,A,B);
 assert.deepEqual(review.candidates.map(x=>[x.sourceId,x.targetId]),[["a","y"],["b","x"]]);assert.equal(review.unmatchedSource,1);assert.equal(review.unmatchedTarget,1);
 const plan=applyTransformCorrespondence(null,S,T,review,[review.candidates[0].key],{durationMs:1000,startMs:0,endMs:1000});assert.equal(plan.clips.length,1);assert.deepEqual(plan.clips[0].targetIds,["y"]);
 const remaining=suggestTransformCorrespondence(S,T,A,B,plan);assert.equal(remaining.remaining,15);assert.deepEqual(remaining.candidates.map(x=>x.sourceId),["b"]);
 assert.throws(()=>applyTransformCorrespondence(plan,S,T,remaining,["bad"],{durationMs:1000,startMs:0,endMs:1000}),/changed/);
 const ambiguous=suggestTransformCorrespondence(S,T,[...A,family("soi-a","c","vf-a")],B);assert.deepEqual(ambiguous.candidates.map(x=>x.sourceId),["b"]);
 assert.throws(()=>applyTransformCorrespondence(null,S,T,review,[review.candidates[0].key,review.candidates[0].key],{durationMs:1000,startMs:0,endMs:1000}),/budget/);
});

test("changed complete contiguous semantic families can be reviewed as one-to-many; noncontiguous families cannot",async()=>{
 const {suggestTransformCorrespondence}=await import("../motion-transform.mjs"),assert=(await import("node:assert/strict")).default;
 const scene=ids=>({objects:ids.map(id=>({id,kind:"layer"}))}),family=(ids,regions)=>({objectId:"soi-flower",name:"Flower",count:ids.length,members:ids.map((id,i)=>({id,region:regions[i]}))});
 const S=scene(["a","b"]),T=scene(["x","y","z"]),A=[family(["a"],["vf-a"])],B=[family(["x","y"],["vf-new","vf-second"])];
 const r=suggestTransformCorrespondence(S,T,A,B);assert.equal(r.candidates.length,1);assert.deepEqual(r.candidates[0].sourceIds,["a"]);assert.deepEqual(r.candidates[0].targetIds,["x","y"]);assert.equal(r.candidates[0].mode,"whole-object");
 assert.equal(suggestTransformCorrespondence(S,scene(["x","z","y"]),A,B).candidates.length,0);
 assert.equal(suggestTransformCorrespondence(S,T,A,B,{clips:[{sourceIds:["a"],targetIds:["z"]}]}).candidates.length,0);
});

test("bounded native contour interpolation preserves exact commands and rejects incompatible topology",async()=>{
 const {parseMorphPath,compileVectorPathMorph}=await import("../motion-transform.mjs"),assert=(await import("node:assert/strict")).default;
 const a=parseMorphPath("M10 20 Q20 5 40 20 Q40 50 10 20Z","#bd553d"),b=parseMorphPath("M20 30 Q40 0 70 30 Q70 65 20 30Z","#527bd5");
 const m=compileVectorPathMorph(a,b);assert.ok(m);assert.equal(m.sample(0).d,a.d);assert.equal(m.sample(1).d,b.d);assert.notEqual(m.sample(.5).d,a.d);assert.equal(m.sample(.5).fill,"#886889");
 assert.equal(parseMorphPath("M0 0 L10 0 L10 10Z","url(#gradient)"),null);
 assert.equal(compileVectorPathMorph(a,parseMorphPath("M0 0 L10 0 L10 10Z","#527bd5")),null);
 assert.equal(compileVectorPathMorph(parseMorphPath("M0 0 L10 0 L10 10 L0 10Z","#bd553d"),parseMorphPath("M0 0 L0 10 L10 10 L10 0Z","#527bd5")),null);
});

test("registered unequal contours align cyclically and retain exact native curved endpoints",async()=>{
 const {parseMorphPath,compileAlignedVectorMorph}=await import("../motion-transform.mjs"),assert=(await import("node:assert/strict")).default;
 const a=parseMorphPath("M20 50 Q35 10 60 18 Q90 35 70 68 Q35 85 20 50Z","#277c64");
 const b=parseMorphPath("M90 35 C95 55 75 78 53 75 Q32 73 24 48 Q33 22 55 16 Q76 17 90 35Z","#c78a38");
 const m=compileAlignedVectorMorph(a,b);assert.ok(m);assert.equal(m.sample(0).d,a.d);assert.equal(m.sample(1).d,b.d);assert.match(m.sample(.5).d,/ C/);assert.equal(m.sample(.5).d,m.sample(.5).d);
 const polygon=parseMorphPath("M0 0 L20 0 L20 20 L0 20Z","#ffffff");
 const reordered=parseMorphPath("M20 20 L20 0 L0 0 L0 20Z","#ffffff");
 const same=compileAlignedVectorMorph(polygon,reordered);assert.ok(same);assert.equal(same.sample(1).d,reordered.d);
 assert.equal(compileAlignedVectorMorph(polygon,parseMorphPath("M0 0 L20 20 L20 0 L0 20Z","#ffffff")),null);
 assert.throws(()=>m.sample(NaN));
});
