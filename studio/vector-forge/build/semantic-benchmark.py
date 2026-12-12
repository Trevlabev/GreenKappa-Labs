#!/usr/bin/env python3
"""Private held-out semantic SVG grouping evaluation; no corpus or outputs in Git."""
import argparse, hashlib, itertools, json, pathlib, xml.etree.ElementTree as ET, zipfile
SHAPES = set("path rect circle ellipse line polyline polygon".split())
BLOCKED = set("defs clipPath mask pattern symbol".split())
PIN = "807f53b2d6710f12c8faa92c7313479b34d78bc166cbb8d37488c76b8294c0dc"

def partition(groups, n):
    if not isinstance(groups,list) or not groups or any(not isinstance(g,list) or not g for g in groups):
        raise ValueError("Expected nonempty groups")
    ids = [i for g in groups for i in g]
    if any(type(i) is not int for i in ids) or sorted(ids) != list(range(n)):
        raise ValueError("Groups must partition source shape ordinals exactly once")
    return groups

def pairs(groups):
    return {tuple(sorted(p)) for g in groups for p in itertools.combinations(g,2)}

def score(predicted, truth):
    p,t = pairs(predicted),pairs(truth)
    return len(p&t),len(p-t),len(t-p)

def metrics(counts):
    tp,fp,fn = counts
    return {"tp":tp,"fp":fp,"fn":fn,"precision":tp/(tp+fp) if tp+fp else None,
            "recall":tp/(tp+fn) if tp+fn else None,"f1":2*tp/(2*tp+fp+fn) if 2*tp+fp+fn else None}

def physical_groups(svg):
    root = ET.fromstring(svg)
    by_parent,n = {},0
    def visit(el,owner=None):
        nonlocal n
        tag = el.tag.rsplit("}",1)[-1]
        if tag in BLOCKED:
            return
        if tag == "g":
            owner = id(el)
        if tag in SHAPES:
            by_parent.setdefault(("g",owner) if owner is not None else ("shape",n),[]).append(n)
            n += 1
        for child in el:
            visit(child,owner)
    visit(root)
    return list(by_parent.values()),n

def run(path,predictions=None):
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    if digest != PIN:
        raise ValueError("Unexpected acquisition ZIP SHA-256")
    totals = {k:[0,0,0] for k in ("singletons","all_one","physical_svg_groups")}
    if predictions is not None:
        totals["submitted"] = [0,0,0]
    n_files = n_shapes = 0
    with zipfile.ZipFile(path) as z:
        if z.testzip() is not None:
            raise ValueError("Invalid ZIP CRC")
        names = z.namelist()
        if len(names)!=len(set(names)):
            raise ValueError("Duplicate ZIP paths")
        trees = sorted(p for p in names if p.endswith(".tree.json") and "/trees/" in p)
        if len(trees)!=203:
            raise ValueError("Unexpected dataset size")
        seen=set()
        for path in trees:
            stem=pathlib.PurePosixPath(path).name.removesuffix(".tree.json")
            if stem in seen:
                raise ValueError("Duplicate case")
            seen.add(stem)
            tree=json.loads(z.read(path))
            physical,n=physical_groups(z.read(path.replace("/trees/","/svg/").removesuffix(".tree.json")+".svg"))
            if tree["paths"]!=list(range(n)):
                raise ValueError("SVG shape ordinals differ from annotation")
            truth=partition([g["paths"] for g in tree["root"]["children"]],n)
            candidates={"singletons":[[i] for i in range(n)],"all_one":[list(range(n))],"physical_svg_groups":physical}
            if predictions is not None:
                candidates["submitted"]=predictions[stem]
            for name,groups in candidates.items():
                totals[name]=[a+b for a,b in zip(totals[name],score(partition(groups,n),truth))]
            n_files+=1
            n_shapes+=n
        if predictions is not None and set(predictions)!=seen:
            raise ValueError("Predictions must cover exactly the benchmark cases")
    return {"archive_sha256":digest,"cases":n_files,"shapes":n_shapes,
            "scope":"Top-level partition only; micro pairwise scores. Baselines are not INKLITH automatic grouping. Null = undefined.",
            "results":{k:metrics(v) for k,v in totals.items()}}

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive",type=pathlib.Path)
    parser.add_argument("--predictions",type=pathlib.Path,help="Private JSON mapping case stem to disjoint shape-ordinal groups")
    args=parser.parse_args()
    print(json.dumps(run(args.archive,json.loads(args.predictions.read_text(encoding="utf-8")) if args.predictions else None),indent=2))
