"""Independent, QA-only PSD decode. No private images, no provider requests."""
import base64, json, sys
from pathlib import Path
from PIL import Image
import numpy as np
from psd_tools import PSDImage

def check_pixels(expected, actual, limit, label, alpha_limit=0):
    a, b = bytes(expected), bytes(actual)
    assert len(a) == len(b), label + " length mismatch"
    a = np.frombuffer(a, dtype=np.uint8).reshape(-1,4).astype(np.int32)
    b = np.frombuffer(b, dtype=np.uint8).reshape(-1,4).astype(np.int32)
    max_alpha = int(np.max(np.abs(a[:,3]-b[:,3])))
    max_premul = float(np.max(np.abs(a[:,:3]*a[:,3:4]-b[:,:3]*b[:,3:4]))/255)
    assert max_alpha <= alpha_limit, (label, "alpha", max_alpha)
    assert max_premul <= limit, (label, "premultiplied RGB", max_premul)
    return {"alpha_max":max_alpha,"premul_max":max_premul}

def run(root):
    reports=[]
    fixtures=sorted(p for p in root.glob("*.json") if p.name!="independent-report.json")
    assert len(fixtures)==6, "Six fixture manifests required"
    for manifest in fixtures:
        f=json.loads(manifest.read_text()); psd=PSDImage.open(root/(f["id"]+".psd"))
        w,h=f["w"],f["h"]; assert psd.size==(w,h); assert len(psd)==f["expectedCount"]
        layers=list(psd); expected=f["layers"]
        assert [l.name for l in layers]==[l["name"] for l in expected], "Layer order or Unicode names differ"
        rebuilt=Image.new("RGBA",(w,h)); layer_reports=[]
        for l,e in zip(layers,expected):
            assert tuple(l.bbox)==(e["left"],e["top"],e["left"]+e["width"],e["top"]+e["height"]), "Layer bounds differ"
            im=l.topil().convert("RGBA"); assert im.size==(e["width"],e["height"])
            layer_reports.append({"name":l.name,**check_pixels(base64.b64decode(e["rgba"]),im.tobytes(),1.1,l.name)})
            rebuilt.alpha_composite(im,(e["left"],e["top"]))
        merged=base64.b64decode(f["merged"])
        recompose=check_pixels(merged,rebuilt.tobytes(),3.0,f["id"]+" rebuilt",alpha_limit=1)
        # Inspect the file's actual merged image, not a synthesized composite.
        preview=psd.topil().convert("RGBA")
        cached=check_pixels(merged,preview.tobytes(),2.1,f["id"]+" stored preview")
        rebuilt.save(root/(f["id"]+"-independent.png"))
        reports.append({"id":f["id"],"layer_count":len(layers),"layers":layer_reports,"recomposition":recompose,"merged_preview":cached})
    (root/"independent-report.json").write_text(json.dumps(reports,indent=2))
    print("INDEPENDENT PSD PASS:",len(reports),"files,",sum(r["layer_count"] for r in reports),"layers; bounds, names, order, alpha, pixels and recomposition.")
if __name__=="__main__":
    run(Path(sys.argv[1]))
