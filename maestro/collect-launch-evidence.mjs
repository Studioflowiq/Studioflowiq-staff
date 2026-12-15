import {createHash} from 'node:crypto';
import {copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';

const prefix = process.env.MAESTRO_SCREENSHOT_PREFIX;
if (!/^Volleza-launch-(iPhone|iPad|Duo)$/.test(prefix || '')) throw new Error('Unexpected anonymous launch evidence prefix.');
const name = `${prefix}-login.png`, paths = [];
function visit(directory) {
  if (!existsSync(directory)) return;
  for (const item of readdirSync(directory, {withFileTypes: true})) {
    const path = join(directory, item.name);
    if (item.isDirectory() && !item.name.endsWith('.logarchive') && !['logs', 'screen-hierarchy'].includes(item.name)) visit(path);
    else if (item.isFile() && item.name === name) paths.push(path);
  }
}
visit(process.env.MAESTRO_TESTS_DIR || join(homedir(), '.maestro', 'tests'));
if (paths.length !== 1) throw new Error(`Expected one completed native launch capture ${name}; found ${paths.length}.`);
const device = JSON.parse(readFileSync('review-artifacts/capture-device.json', 'utf8'));
const bytes = readFileSync(paths[0]);
if (bytes.length < 24 || !bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) || bytes.toString('ascii', 12, 16) !== 'IHDR') throw new Error('Native launch evidence is not a PNG.');
const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20);
if (device.expectedPixels.width && (width !== device.expectedPixels.width || height !== device.expectedPixels.height)) throw new Error(`Actual native dimensions ${width}x${height} do not match the requested screenshot class.`);
copyFileSync(paths[0], join('review-artifacts', name));
const manifest = {...device, authenticated: false, appStoreScreenshot: false, screenshot: {file: name, width, height, sha256: createHash('sha256').update(bytes).digest('hex')}};
writeFileSync('review-artifacts/launch-manifest.json', JSON.stringify(manifest, null, 2) + '\n');
console.log('Verified anonymous native launch evidence:', {hardwareType: device.hardwareType, runtime: device.device.runtime, width, height, authenticated: false});
