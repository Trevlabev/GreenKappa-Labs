#!/usr/bin/env python3
"""Private SOI-02 representation audit, not automatic recognition or renderer evaluation.
Run with the verified acquisition ZIP; prints aggregate metrics only. Python 3 + existing Node runtime.
"""
import hashlib, json, pathlib, subprocess, sys, zipfile

PIN = "807f53b2d6710f12c8faa92c7313479b34d78bc166cbb8d37488c76b8294c0dc"
JS = """
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const {validateLogicalGroups,encodeLogicalGroups,decodeLogicalGroups,reconcileLogicalGroups,logicalDescendantMembers,logicalGroupRows}=await import(process.argv[1]);
const cases=JSON.parse(readFileSync(0,'utf8'));
let nodes=0,shapes=0,nested=0,maxDepth=0,containers=0;
for(const {registry,expected,source} of cases){
 const validated=validateLogicalGroups(registry);
 const restored=decodeLogicalGroups(encodeLogicalGroups(validated));
 assert.deepEqual(restored,validated);
 assert.deepEqual(reconcileLogicalGroups(restored,source),validated);
 const rows=logicalGroupRows(restored);
 assert.equal(rows.length,expected.length);
 for(const {id,members,parentId,depth} of expected){
  const row=rows.find(g=>g.id===id);
  assert.equal(row.parentId,parentId);
  assert.equal(row.depth,depth);
  assert.deepEqual(logicalDescendantMembers(restored,id).sort(),[...members].sort());
  maxDepth=Math.max(maxDepth,depth+1);
  if(parentId!==null)nested++;
  if(!row.members.length)containers++;
 }
 nodes+=rows.length;shapes+=source.length;
}
console.log(JSON.stringify({cases:cases.length,lossless_round_trips:cases.length,source_shapes:shapes,semantic_nodes:nodes,nested_nodes:nested,max_depth:maxDepth,empty_direct_containers:containers,discrepancies:0}));
"""

def case(tree):
    source = tree["paths"]
    if source != list(range(len(source))) or any(type(i) is not int for i in source):
        raise ValueError("Invalid source ordinals")
    groups,expected = [],[]
    def visit(node,parent,depth):
        ids = node["paths"]
        members = set(ids)
        if not members or len(members)!=len(ids) or not members.issubset(source):
            raise ValueError("Invalid node membership")
        children = node.get("children",[])
        assigned = set()
        for child in children:
            part = set(child["paths"])
            if not part.issubset(members) or part & assigned:
                raise ValueError("Invalid child membership")
            assigned |= part
        ident = f"soi-{len(groups)}"
        direct = sorted(members-assigned)
        groups.append({"id":ident,"name":node["label"],"kind":"other","members":[f"vf-{i}" for i in direct],"parentId":parent})
        expected.append({"id":ident,"members":[f"vf-{i}" for i in ids],"parentId":parent,"depth":depth})
        for child in children:
            visit(child,ident,depth+1)
    top = []
    for node in tree["root"]["children"]:
        top.extend(node["paths"])
        visit(node,None,0)
    if sorted(top)!=source:
        raise ValueError("Top-level partition mismatch")
    return {"registry":{"version":2,"groups":groups},"expected":expected,"source":[f"vf-{i}" for i in source]}

def run(archive):
    if hashlib.sha256(archive.read_bytes()).hexdigest()!=PIN:
        raise ValueError("Unexpected acquisition archive")
    with zipfile.ZipFile(archive) as z:
        if z.testzip() is not None:
            raise ValueError("Invalid ZIP CRC")
        paths=sorted(p for p in z.namelist() if p.endswith(".tree.json") and "/trees/" in p)
        if len(paths)!=203 or len(paths)!=len(set(paths)):
            raise ValueError("Unexpected annotation inventory")
        cases=[case(json.loads(z.read(p))) for p in paths]
    module=(pathlib.Path(__file__).resolve().parent.parent/"artistic-scene.mjs").as_uri()
    proc=subprocess.run(["node","--input-type=module","-e",JS,module],input=json.dumps(cases),text=True,capture_output=True,timeout=60,check=True)
    return {"archive_sha256":PIN,"scope":"Oracle hierarchy mapped to stable source IDs; no prediction or rendering claims.",**json.loads(proc.stdout)}

if __name__=="__main__":
    if len(sys.argv)!=2:
        raise SystemExit("Usage: python semantic-hierarchy-audit.py <verified-acquisition.zip>")
    print(json.dumps(run(pathlib.Path(sys.argv[1])),indent=2))
