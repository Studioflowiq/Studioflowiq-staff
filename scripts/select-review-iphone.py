"""Select an installed iPhone and record its actual hardware/runtime."""
import json
import re
import subprocess

devices = json.loads(subprocess.check_output(
    ["xcrun", "simctl", "list", "devices", "available", "--json"]
))["devices"]
candidates = []
for runtime, entries in devices.items():
    if ".iOS-" not in runtime:
        continue
    version = tuple(map(int, re.findall(r"\d+", runtime.split(".iOS-")[-1])))
    if version < (27,):
        continue
    for entry in entries:
        if entry["name"].startswith("iPhone"):
            candidates.append((version, entry["name"], runtime, entry["udid"]))
if not candidates:
    raise SystemExit("No available iPhone simulator on iOS 27 or newer: " + str(list(devices)))
_, name, runtime, udid = max(candidates)
print(f"Testing {name} on {runtime}", flush=True)
subprocess.run(["xcrun", "simctl", "rename", udid, "Members Review iPhone"], check=True)
