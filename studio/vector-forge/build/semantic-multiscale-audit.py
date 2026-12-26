#!/usr/bin/env python3
"""Private exploratory grouping evaluation. Predict from geometry, score against annotations separately.
Reuses existing sanitized SVG loader, pinned acquisition and pairwise scoring. No private data written to Git.
"""
import argparse, base64, hashlib, json, pathlib, runpy, zipfile
from playwright.sync_api import sync_playwright

HERE=pathlib.Path(__file__).resolve().parent
spatial=runpy.run_path(str(HERE/"semantic-spatial-audit.py"))
baseline=runpy.run_path(str(HERE/"semantic-benchmark.py"))
PIN=spatial["PIN"]
THRESHOLDS=[.70,.60,.80]  # Prespecified UI options, not optimized on this corpus.
EVAL="""
async ({svg,source,thresholds})=>{
 const {measureSemanticSources,proposeSemanticGroups}=await import(source);
 const root=new DOMParser().parseFromString(svg,'image/svg+xml').documentElement;
 document.body.replaceChildren(document.importNode(root,true));
 const attached=document.body.firstElementChild;
 const els=[...attached.querySelectorAll('[id^="vf-"]')];
 const before=attached.outerHTML;
 const {records,excluded}=measureSemanticSources(attached,els);
 const outputs=thresholds.map(threshold=>proposeSemanticGroups(records,{threshold,method:"multi-scale"}));
 if(attached.outerHTML!==before)throw Error("Source SVG changed");
 return {measured:records.length,excluded:excluded.length,outputs};
}
"""
def run(path,chromium):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=PIN: raise ValueError("Unexpected acquisition archive")
    module=HERE.parent/"transform-tools.mjs"
    source="data:text/javascript;base64,"+base64.b64encode(module.read_bytes()).decode()
    totals={str(t):dict(tp=0,fp=0,fn=0,proposals=0,ambiguous=0,proposed_members=0,omitted_groups=0,exact_groups=0) for t in THRESHOLDS}
    cases=shapes=measured=excluded=truth_groups=0
    with zipfile.ZipFile(path) as z,sync_playwright() as pw:
        if z.testzip() is not None: raise ValueError("ZIP CRC mismatch")
        browser=pw.chromium.launch(executable_path=chromium,headless=True,args=["--disable-dev-shm-usage"])
        page=browser.new_page()
        page.route("**/*",lambda route:route.abort())
        page.set_content("<html><body></body></html>")
        for entry in sorted(p for p in z.namelist() if p.endswith(".tree.json") and "/trees/" in p):
            svg,n=spatial["safe_svg"](z.read(entry.replace("/trees/","/svg/").removesuffix(".tree.json")+".svg"))
            # No annotation data goes into the browser or predictor.
            result=page.evaluate(EVAL,dict(svg=svg,source=source,thresholds=THRESHOLDS))
            tree=json.loads(z.read(entry))
            truth=baseline["partition"]([g["paths"] for g in tree["root"]["children"]],n)
            if tree["paths"]!=list(range(n)) or result["measured"]+result["excluded"]!=n: raise ValueError("Source accounting mismatch")
            cases+=1;shapes+=n;measured+=result["measured"];excluded+=result["excluded"];truth_groups+=len(truth)
            truth_set={tuple(sorted(g)) for g in truth}
            for threshold,output in zip(THRESHOLDS,result["outputs"],strict=True):
                groups=[[int(i.removeprefix("vf-")) for i in g["members"]] for g in output["proposals"]]
                seen={i for g in groups for i in g}
                predicted=baseline["partition"](groups+[[i] for i in range(n) if i not in seen],n)
                tp,fp,fn=baseline["score"](predicted,truth)
                m=totals[str(threshold)];m["tp"]+=tp;m["fp"]+=fp;m["fn"]+=fn
                m["proposals"]+=len(groups);m["ambiguous"]+=sum(g["ambiguous"] for g in output["proposals"])
                m["proposed_members"]+=len(seen);m["omitted_groups"]+=output["omittedGroups"]
                m["exact_groups"]+=sum(tuple(sorted(g)) in truth_set for g in groups)
        version=browser.version;browser.close()
    if cases!=203 or shapes!=4029: raise ValueError("Unexpected corpus inventory")
    for m in totals.values():m.update(baseline["metrics"]([m["tp"],m["fp"],m["fn"]]))
    return {"archive_sha256":PIN,"module_sha256":hashlib.sha256(module.read_bytes()).hexdigest(),"chromium":version,
      "scope":"Exploratory in-corpus top-level micro pairwise diagnostic on sanitized raw SVG, not independent holdout or application import. Unassigned and excluded shapes are singleton predictions; no truth used during prediction. Exact groups counts only proposed multi-member groups matching entire annotated top-level object.",
      "cases":cases,"shapes":shapes,"measured":measured,"excluded":excluded,"truth_groups":truth_groups,"default_threshold":.70,"method":"multi-scale","results":totals}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("archive",type=pathlib.Path);p.add_argument("--chromium",default=None)
    args=p.parse_args();print(json.dumps(run(args.archive,args.chromium),indent=2))
