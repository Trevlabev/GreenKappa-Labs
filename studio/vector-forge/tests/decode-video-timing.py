"""CI-only independent native frame decoder; never distributed with the Worker."""
import json
import math
import sys
import av

with av.open(sys.argv[1], mode="r") as container:
    stream = container.streams.video[0]
    times = []
    for frame in container.decode(stream):
        if frame.pts is None or frame.time_base is None:
            raise ValueError("Missing decoded frame presentation timestamp")
        time = float(frame.pts * frame.time_base)
        if not math.isfinite(time):
            raise ValueError("Nonfinite decoded frame timestamp")
        times.append(time)
    if not times:
        raise ValueError("No decoded video frames")
    print(json.dumps(times, allow_nan=False))
