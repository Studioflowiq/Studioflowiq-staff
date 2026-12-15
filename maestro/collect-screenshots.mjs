import {createHash} from 'node:crypto';
import {copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {basename, join} from 'node:path';

const prefix = process.env.MAESTRO_SCREENSHOT_PREFIX;
if (!/^Volleza-(iPhone|iPad)$/.test(prefix || '')) throw new Error('Unexpected screenshot prefix.');
const expected = ['01-member-home', '02-court-availability', '03-member-calendar', '04-club-activities'].map(name => `${prefix}-${name}.png`);
const paths = new Map(expected.map(name => [name, []]));
function visit(directory) {
  if (!existsSync(directory)) return;
  for (const item of readdirSync(directory, {withFileTypes: true})) {
    const file = join(directory, item.name);
    if (item.isDirectory() && !item.name.endsWith('.logarchive') && !['logs', 'screen-hierarchy'].includes(item.name)) visit(file);
    else if (item.isFile() && paths.has(item.name)) paths.get(item.name).push(file);
  }
}
// EAS sets MAESTRO_TESTS_DIR for the spawned Maestro process, not necessarily
// this hook. Current Maestro stores named screenshots below each flow's folder.
visit(process.env.MAESTRO_TESTS_DIR || join(homedir(), '.maestro', 'tests'));
const device = JSON.parse(readFileSync('review-artifacts/capture-device.json', 'utf8'));
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const screenshots = [];
for (const name of expected) {
  const matches = paths.get(name);
  if (matches.length !== 1) throw new Error(`Expected one authentic ${name}; found ${matches.length}. Inspect the Maestro artifact before proceeding.`);
  const bytes = readFileSync(matches[0]);
  if (bytes.length < 24 || !bytes.subarray(0, 8).equals(pngSignature) || bytes.toString('ascii', 12, 16) !== 'IHDR') throw new Error(`${name} is not a valid PNG capture.`);
  const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20);
  if (width !== device.expectedPixels.width || height !== device.expectedPixels.height) {
    throw new Error(`${name} is ${width}x${height}; expected ${device.expectedPixels.width}x${device.expectedPixels.height}. Keep the original; capture on the correct device instead of resizing.`);
  }
  // Copy the actual simulator output without any image transformation.
  copyFileSync(matches[0], join('review-artifacts', basename(name)));
  screenshots.push({file: name, width, height, sha256: createHash('sha256').update(bytes).digest('hex')});
}
writeFileSync('review-artifacts/capture-manifest.json', JSON.stringify({...device, screenshots}, null, 2) + '\n');
console.log('Verified original screenshot dimensions:', screenshots.map(({file, width, height}) => ({file, width, height})));
