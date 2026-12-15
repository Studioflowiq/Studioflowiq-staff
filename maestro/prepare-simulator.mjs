import {execFileSync} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';

const simctl = (...args) => execFileSync('xcrun', ['simctl', ...args], {encoding: 'utf8'}).trim();
const deviceName = process.env.VOLLEZA_CAPTURE_DEVICE;
const simulatorName = process.env.VOLLEZA_CAPTURE_SIMULATOR;
const requestedRuntime = process.env.VOLLEZA_CAPTURE_RUNTIME;
const launchOnly = (process.argv || []).includes('--launch-only');
if (!deviceName || !simulatorName) throw new Error('Set VOLLEZA_CAPTURE_DEVICE and VOLLEZA_CAPTURE_SIMULATOR.');

const inventory = {
  deviceTypes: JSON.parse(simctl('list', 'devicetypes', '--json')).devicetypes,
  runtimes: JSON.parse(simctl('list', 'runtimes', '--json')).runtimes,
  devices: JSON.parse(simctl('list', 'devices', '--json')).devices,
};
mkdirSync('review-artifacts', {recursive: true});
writeFileSync('review-artifacts/simulator-inventory.json', JSON.stringify(inventory, null, 2) + '\n');
console.log('Installed iPhone/iPad hardware types:', inventory.deviceTypes.filter(d => /^iPhone|^iPad/.test(d.name)).map(d => d.name));
console.log('Installed iOS runtimes:', inventory.runtimes.filter(r => r.identifier.includes('.iOS-')).map(r => ({name: r.name, identifier: r.identifier, available: r.isAvailable})));
console.log('Available simulator names:', Object.values(inventory.devices).flat().filter(d => d.isAvailable).map(d => d.name));

// Anonymous native checks do not read or use review credentials.
if (!launchOnly) {
// Report only names and presence; never print credential values or lengths.
const required = ['MAESTRO_REVIEW_EMAIL', 'MAESTRO_REVIEW_PASSWORD'];
const missing = required.filter(name => !process.env[name]?.trim());
const placeholder = /^(?:<redacted>|\[redacted\]|redacted|\*{3,}|[•●]{3,})$/i;
const masked = required.filter(name => placeholder.test(process.env[name]?.trim() || ''));
for (const name of required) console.log(`${name}: ${missing.includes(name) ? 'MISSING' : masked.includes(name) ? 'PLACEHOLDER' : 'configured'}`);
if (missing.length || masked.length) throw new Error(`Enter the existing App Review account's actual ${[...missing, ...masked].join(' and ')} securely in this Expo project's production environment. Masked display text is not a credential. No app rebuild is required for an environment correction.`);
} else console.log('Anonymous launch check: review credentials are not used.');

const type = inventory.deviceTypes.find(d => d.name === deviceName);
if (!type) throw new Error(`The installed Xcode does not support hardware type ${deviceName}. Choose a supported type from the inventory; do not resize another device's captures.`);
const versionNumber = version => {
  const [major = 0, minor = 0, patch = 0] = version.split('.').map(Number);
  return major * 65536 + minor * 256 + patch;
};
const compatible = inventory.runtimes.filter(r => {
  const version = versionNumber(r.version);
  return r.isAvailable && r.identifier.includes('.iOS-') &&
    (!requestedRuntime || version === versionNumber(requestedRuntime)) &&
    version >= (type.minRuntimeVersion ?? 0) && version <= (type.maxRuntimeVersion ?? Infinity) &&
    (!r.supportedDeviceTypes || r.supportedDeviceTypes.some(d => d.identifier === type.identifier));
}).sort((a, b) => versionNumber(b.version) - versionNumber(a.version));
if (!compatible.length) throw new Error(`No installed, available iOS ${requestedRuntime || ''} runtime supports ${deviceName}. See simulator-inventory.json.`);
const matches = Object.entries(inventory.devices).flatMap(([runtime, devices]) =>
  devices.filter(d => d.name === simulatorName && d.isAvailable).map(d => ({...d, runtime})));
if (matches.length > 1) throw new Error(`The dedicated simulator name ${simulatorName} is ambiguous. Use a unique capture simulator name.`);
let device = matches[0];
if (device && (device.deviceTypeIdentifier !== type.identifier || !compatible.some(r => r.identifier === device.runtime))) {
  throw new Error(`The existing ${simulatorName} has a different hardware type or incompatible runtime.`);
}
if (!device) {
  const runtime = compatible[0].identifier;
  const udid = simctl('create', simulatorName, type.identifier, runtime);
  device = {name: simulatorName, udid, deviceTypeIdentifier: type.identifier, runtime};
  console.log(`Created ${deviceName} on ${runtime} as ${simulatorName}.`);
}
const metadata = {
  purpose: launchOnly ? 'anonymous native launch validation, not App Store screenshots' : 'authenticated assigned-portal capture',
  buildId: process.env.VOLLEZA_CAPTURE_BUILD_ID,
  workflowCommit: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(),
  hardwareType: type.name,
  device,
  expectedPixels: {width: Number(process.env.VOLLEZA_CAPTURE_WIDTH), height: Number(process.env.VOLLEZA_CAPTURE_HEIGHT)},
};
writeFileSync('review-artifacts/capture-device.json', JSON.stringify(metadata, null, 2) + '\n');
console.log('Prepared capture device:', metadata);
