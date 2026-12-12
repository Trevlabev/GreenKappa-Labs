#!/usr/bin/env python3
"""Private diagnostic of SOI-03 measured neighborhoods, not a classifier.
Requires the existing research Python Playwright + Chromium environment.
No source SVGs, annotations or per-case results written to Git.
"""
import argparse, base64, hashlib, json, pathlib, xml.etree.ElementTree as ET, zipfile
from playwright.sync_api import sync_playwright

PIN = "807f53b2d6710f12c8faa92c7313479b34d78bc166cbb8d37488c76b8294c0dc"
SHAPES = set("path rect circle ellipse line polyline polygon".split())
BLOCKED = set("defs clipPath mask pattern symbol".split())
ATTR = set("d x y width height rx ry cx cy r x1 x2 y1 y2 points transform fill opacity visibility display mask clip-path filter viewBox preserveAspectRatio".split())
NS = "{http://www.w3.org/2000/svg}"

def safe_svg(data):
    original=ET.fromstring(data)
    n=0
    def visit(el):
        nonlocal n
        tag=el.tag.rsplit("}",1)[-1]
        if tag in BLOCKED: return None
        if tag not in SHAPES|{"svg","g"}:
            # Preserve shape ordinals within unsupported ancestors, but exclude their geometry.
            tag="g";unsupported=True
        else: unsupported=False
        attrs={k:v for k,v in el.attrib.items() if k in ATTR}
        # CSS and classes are not measured in this stripped, isolated audit.
        if unsupported or "style" in el.attrib or "class" in el.attrib:
            attrs["filter"]="unsupported"
        out=ET.Element(NS+tag,attrs)
        if tag in SHAPES:
            out.set("id",f"vf-{n}");n+=1
        for child in el:
            copy=visit(child)
            if copy is not None: out.append(copy)
        return out
    root=visit(original)
    return ET.tostring(root,encoding="unicode"),n

EVAL = """
async ({svg,source,truth})=>{
 const {measureSemanticSources,analyzeSemanticNeighborhood}=await import(source);
 const root=new DOMParser().parseFromString(svg,'image/svg+xml').documentElement;
 document.body.replaceChildren(document.importNode(root,true));
 const attached=document.body.firstElementChild;
 const els=[...attached.querySelectorAll('[id^="vf-"]')];
 const {records,excluded}=measureSemanticSources(attached,els);
 const owner=new Map(truth.flatMap((g,i)=>g.map(n=>['vf-'+n,i])));
 const sizes=new Map();
 for(const r of records)sizes.set(owner.get(r.id),(sizes.get(owner.get(r.id))||0)+1);
 let anchors=0,top1=0,top3=0,all=0,correct=0;
 for(const r of records){
  if(sizes.get(owner.get(r.id))<2)continue;
  anchors++;
  const result=analyzeSemanticNeighborhood(records,r.id,{limit:3});
  const hits=result.neighbors.map(n=>owner.get(n.id)===owner.get(r.id));
  top1+=Number(hits[0]===true);top3+=Number(hits.some(Boolean));all+=hits.length;correct+=hits.filter(Boolean).length;
 }
 const reasons={};for(const e of excluded)reasons[e.reason]=(reasons[e.reason]||0)+1;
 return {measured:records.length,excluded:excluded.length,anchors,top1,top3,neighbors:all,sameGroup:correct,reasons};
}
"""
def run(path,chromium):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=PIN: raise ValueError("Unexpected acquisition archive")
    module=pathlib.Path(__file__).resolve().parent.parent/"transform-tools.mjs"
    source="data:text/javascript;base64,"+base64.b64encode(module.read_bytes()).decode()
    totals=dict(cases=0,shapes=0,measured=0,excluded=0,anchors=0,top1=0,top3=0,neighbors=0,sameGroup=0)
    reasons={}
    with zipfile.ZipFile(path) as z,sync_playwright() as pw:
        if z.testzip(): raise ValueError("ZIP CRC mismatch")
        browser=pw.chromium.launch(executable_path=chromium,headless=True,args=["--disable-dev-shm-usage"])
        page=browser.new_page()
        page.route("**/*",lambda route:route.abort())
        page.set_content("<html><body></body></html>")
        for entry in sorted(p for p in z.namelist() if p.endswith(".tree.json") and "/trees/" in p):
            tree=json.loads(z.read(entry))
            svg,n=safe_svg(z.read(entry.replace("/trees/","/svg/").removesuffix(".tree.json")+".svg"))
            truth=[g["paths"] for g in tree["root"]["children"]]
            if tree["paths"]!=list(range(n)) or sorted(i for g in truth for i in g)!=list(range(n)): raise ValueError("Ordinal mismatch")
            result=page.evaluate(EVAL,dict(svg=svg,source=source,truth=truth))
            if result["measured"]+result["excluded"]!=n: raise ValueError("Measurement accounting mismatch")
            totals["cases"]+=1;totals["shapes"]+=n
            for k in result.keys()-{"reasons"}: totals[k]+=result[k]
            for k,v in result["reasons"].items(): reasons[k]=reasons.get(k,0)+v
        version=browser.version;browser.close()
    if totals["cases"]!=203: raise ValueError("Unexpected case count")
    return {"archive_sha256":PIN,"module_sha256":hashlib.sha256(module.read_bytes()).hexdigest(),"chromium":version,
      "scope":"Transformed AABB nearest-neighbor diagnostic on sanitized raw SVG, not application import or grouping prediction. CSS/classes and unsupported ancestors excluded. Anchor accuracy restricted to measurable anchors with at least one measurable same-group peer; not directly comparable to pairwise F1.",
      **totals,"excluded_reasons":reasons,"top1_same_group_rate":totals["top1"]/totals["anchors"] if totals["anchors"] else None,"top3_any_same_group_rate":totals["top3"]/totals["anchors"] if totals["anchors"] else None}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("archive",type=pathlib.Path);p.add_argument("--chromium",default=None)
    args=p.parse_args();print(json.dumps(run(args.archive,args.chromium),indent=2))
