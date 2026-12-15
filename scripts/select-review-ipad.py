"""Select an available 11-inch iPad and disclose its actual test runtime."""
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
        if "iPad" in name and "11-inch" in name:
            preference = (name == "iPad Air 11-inch (M3)", "Air" in name, version)
            candidates.append((preference, name, runtime, version, entry["udid"]))
if not candidates:
    raise SystemExit("No available 11-inch iPad simulator: " + str(list(devices)))
_, name, runtime, version, udid = max(candidates)
exact = name == "iPad Air 11-inch (M3)" and version == (27, 2, 1)
print(f"Testing {name} on {runtime}", flush=True)
print(f"Exact Apple review device/runtime match: {exact}", flush=True)
subprocess.run(["xcrun", "simctl", "rename", udid, "AV8 Review iPad"], check=True)
