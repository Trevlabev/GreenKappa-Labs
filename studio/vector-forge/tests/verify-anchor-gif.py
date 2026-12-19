"""Independently qualify the synthetic anchor browser export."""
import hashlib
import json
import sys
import zipfile
from pathlib import Path

from PIL import Image

root = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('/tmp')
scene = json.loads((root / 'nib.motion.json').read_text())
with zipfile.ZipFile(root / 'nib.zip') as z:
    assert z.testzip() is None, 'Invalid source ZIP CRC'
    for key, path in [('manifestSHA256', 'manifest.json'), ('artworkSHA256', 'artwork.json')]:
        assert hashlib.sha256(z.read(path)).hexdigest() == scene['source'][key], key
masks = json.loads((root / 'masks.json').read_text())
with Image.open(root / 'nib.gif') as im:
    assert im.size == (456, 480) and im.n_frames == 48
    assert len(masks) == im.n_frames
    frames = set()
    duration = 0
    for i, expected in enumerate(masks):
        im.seek(i)
        duration += im.info['duration']
        rgba = im.convert('RGBA')
        frames.add(hashlib.sha256(rgba.tobytes()).digest())
        assert im.disposal_method == 2, i
        assert hashlib.sha256(rgba.getchannel('A').tobytes()).hexdigest() == expected, i
    assert len(frames) > 10 and duration == scene['durationMs']
    print(f'{im.n_frames}/{im.n_frames} binary alpha masks match; {duration} ms; {len(frames)} distinct frames')
