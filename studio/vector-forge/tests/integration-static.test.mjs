import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,readdirSync,existsSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {join} from "node:path";
const root=fileURLToPath(new URL("../",import.meta.url)),read=p=>readFileSync(join(root,p),"utf8");
test("all direct control references exist and identifiers are unique",()=>{const html=read("index.html"),app=read("app.mjs"),ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);assert.deepEqual([...new Set([...app.matchAll(/\$\("([^"]+)"\)/g)].map(m=>m[1]).filter(id=>!ids.includes(id)))],[]);});
test("runtime local module imports are present and included in prepared assets",()=>{const prep=read("worker/prepare.mjs");const runtime=prep.match(/for\(const file of \[([^\]]+)\]\)await copyFile/);assert.ok(runtime,"runtime allowlist");const listed=new Set([...runtime[1].matchAll(/"([^"]+\.mjs)"/g)].map(m=>m[1]));for(const name of listed){assert.ok(existsSync(join(root,name)),name);const c=read(name);for(const m of c.matchAll(/(?:from\s+|import\s*)"\.\/([^"]+\.mjs)"/g)){assert.ok(listed.has(m[1]),name+" -> "+m[1]);}}});
test("brand references resolve to approved kit files",()=>{const kit=JSON.parse(read("inklith-identity-v1.json")),paths=new Set(kit.files.map(f=>f.path));assert.equal(paths.size,kit.files.length);for(const m of read("index.html").matchAll(/(?:src|href)="brand\/([^"]+)"/g))assert.ok(paths.has(m[1]),m[1]);});
