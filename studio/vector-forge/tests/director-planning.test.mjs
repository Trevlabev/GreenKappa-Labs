import test from "node:test";
import assert from "node:assert/strict";
import {approvedPlanPrompt,validateFinish} from "../finish-presets.mjs";
test("plan augmentation preserves original brief, requires approval content and is bounded",()=>{assert.match(approvedPlanPrompt("Original subject","Dynamic diagonal"),/^Original subject\n\nArtist-approved composition plan/);assert.throws(()=>approvedPlanPrompt("","plan"));assert.throws(()=>approvedPlanPrompt("brief",""));assert.throws(()=>approvedPlanPrompt("brief","a".repeat(3001)));assert.throws(()=>validateFinish("chrome","procedural","plan"));});
