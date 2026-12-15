"""Prefer Apple's reported iPhone model and disclose the actual simulator."""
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
    for entry in entries:
        name = entry["name"]
        if name.startswith("iPhone"):
            preference = (name == "iPhone 17 Pro Max", "Pro Max" in name, version)
            candidates.append((preference, name, runtime, entry["udid"]))
if not candidates:
    raise SystemExit("No available iPhone simulator: " + str(list(devices)))
_, name, runtime, udid = max(candidates)
print(f"Testing {name} on {runtime}", flush=True)
print(f"Apple's reported device model matched: {name == 'iPhone 17 Pro Max'}", flush=True)
print("Simulator evidence; this is not a physical-device deletion recording.", flush=True)
subprocess.run(["xcrun", "simctl", "rename", udid, "VayHaven Review iPhone"], check=True)
