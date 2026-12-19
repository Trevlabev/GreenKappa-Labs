import test from "node:test";
import assert from "node:assert/strict";
import {creativeDirection,materialGeometry,materialRegion} from "../finish-presets.mjs";
test("creative controls are allowlisted and bounded",()=>{const s=creativeDirection("dynamic",120,-5,45);assert.match(s,/forced perspective/);assert.match(s,/100\/100/);assert.match(s,/0\/100/);assert.match(s,/45\/100/);assert.match(creativeDirection("constructor"),/balanced/);});
test("material families have distinct depth and directional shadows",()=>{const a=materialGeometry("diecut",0),b=materialGeometry("layered",180);assert.equal(a.dx,-1);assert.equal(b.dx,1);assert.ok(b.depth>a.depth);assert.ok(materialGeometry("enamel",0,2).depth>materialGeometry("enamel",0,1).depth);assert.throws(()=>materialGeometry("unknown"));});
test("form analysis protects black and derives diagonal stitch orientation",()=>{const p=materialRegion([[0,0],[10,10],[20,20]],{width:20,height:20},"#202020");assert.ok(p.structuralBlack);assert.ok(Math.abs(p.angle-45)<1e-8);assert.equal(p.stitch,"satin");assert.equal(materialRegion([[0,0],[10,0],[10,10],[0,10]],{width:10,height:10},"#aa2255").stitch,"tatami");});
