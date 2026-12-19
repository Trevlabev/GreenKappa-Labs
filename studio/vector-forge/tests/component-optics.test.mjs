import test from "node:test";
import assert from "node:assert/strict";
import {componentOptics,COMPONENT_OPTICS,surfaceSettings,surfacePaint,materialSettings,relightSurfaceEffects} from "../core.mjs";
test("optical profiles are opt-in and preserved through serialization and relighting",()=>{
 const legacy=surfaceSettings({recipe:"glass",translucency:.5});assert.equal(legacy.optics,undefined);
 for(const profile of Object.keys(COMPONENT_OPTICS)){
  const s=surfaceSettings({...legacy,optics:{profile,environment:"neon",reflection:.8,direction:37,phase:90,edge:.6}});
  assert.deepEqual(materialSettings(JSON.parse(JSON.stringify(s))),s);
  assert.deepEqual(relightSurfaceEffects({a:s},{lightAngle:0,intensity:.65,rig:{temperature:3000}}).a.optics,s.optics);
 }
 assert.equal(componentOptics({profile:"__proto__"}),null);
 assert.deepEqual(componentOptics({profile:"glass",environment:"__proto__",reflection:5,direction:-999,phase:999,edge:-3}),{profile:"glass",environment:"softbox",reflection:1,direction:-180,phase:360,edge:0});
});
test("all six optical profiles produce distinct, bounded, ordered gradient stops",()=>{
 const seen=new Set();
 for(const profile of Object.keys(COMPONENT_OPTICS)){
  seen.add(JSON.stringify(surfacePaint({recipe:"custom",optics:{profile}}).stops));
  for(const roughness of [0,.5,1])for(const metallic of [0,.5,1])for(const translucency of [0,.55,.85])for(const reflection of [0,.5,1])for(const phase of [0,180,360]){
   const p=surfacePaint({recipe:"custom",roughness,metallic,translucency,optics:{profile,reflection,phase}});
   assert.ok(p.stops.length>=2&&p.stops.length<=13);
   assert.ok(p.stops.every((s,i)=>s.at>=0&&s.at<=1&&s.alpha>=0&&s.alpha<=1&&/^#[0-9a-f]{6}$/.test(s.color)&&(i===0||s.at>=p.stops[i-1].at)));
  }
 }
 assert.equal(seen.size,6);
});
test("optical controls affect actual paint",()=>{
 const s={recipe:"metal",optics:{profile:"brushed",environment:"softbox",direction:0,reflection:.8}};
 assert.notDeepEqual(surfacePaint(s).axis,surfacePaint({...s,optics:{...s.optics,direction:70}}).axis);
 assert.notDeepEqual(surfacePaint(s).stops,surfacePaint({...s,roughness:.9}).stops);
 assert.notDeepEqual(surfacePaint(s).stops,surfacePaint({...s,optics:{...s.optics,environment:"neon"}}).stops);
 for(const profile of ["iridescent","holographic"]){const v={...s,optics:{...s.optics,profile}};assert.notDeepEqual(surfacePaint(v).stops,surfacePaint({...v,optics:{...v.optics,phase:130}}).stops);}
});
test("glass preserves alpha in one paint and zero reflection returns the base color",()=>{
 const s={recipe:"glass",translucency:.7,optics:{profile:"glass",edge:1}};
 const p=surfacePaint(s);assert.ok(p.stops.every(x=>x.alpha>=.3-1e-6&&x.alpha<=1));assert.ok(p.stops[0].alpha>p.stops[3].alpha);
 assert.ok(surfacePaint({...s,translucency:0}).stops.every(x=>x.alpha===1));
 const flat=surfacePaint({...s,optics:{profile:"glass",reflection:0}});assert.equal(flat.stops.length,2);
 assert.ok(flat.stops.every(x=>x.color===surfaceSettings(s).color&&Math.abs(x.alpha-.3)<1e-6));
});
