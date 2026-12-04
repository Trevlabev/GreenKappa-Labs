import test from "node:test";
import assert from "node:assert/strict";
import {validateComponentScope,assertComponentOperations,OBJECT_KINDS,ART_ROLES} from "../artistic-scene.mjs";
test("semantic metadata and bounded scopes",()=>{assert.ok(OBJECT_KINDS.includes("mask"));assert.ok(ART_ROLES.includes("occlusion"));assert.deepEqual(validateComponentScope(["vf-a","vf-b"]),["vf-a","vf-b"]);for(const scope of [[],["vf-a","vf-a"],["bad"],Array.from({length:49},(_,i)=>"vf-"+i),null])assert.throws(()=>validateComponentScope(scope));});
test("component operations allow only explicit paint and material targets",()=>{assert.doesNotThrow(()=>assertComponentOperations([{target:"vf-a",action:"fill"},{target:"vf-b",action:"material"}],["vf-a","vf-b"]));for(const o of [{target:"vf-c",action:"fill"},{target:"vf-a",action:"path"},{target:"vf-a",action:"move"},{target:"vf-a",action:"delete"},{target:"",action:"add_path"}])assert.throws(()=>assertComponentOperations([o],["vf-a","vf-b"]));});
