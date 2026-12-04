import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'frontend', 'public', 'images', 'products', 'catalog');
const sourcePath = path.join(root, 'scripts', 'product-photo-sources.json');
const sources = JSON.parse(await readFile(sourcePath, 'utf8'));
await mkdir(output, { recursive: true });

const rows = Object.values(sources).flat();
const seen = new Set();
for (const item of rows) {
  if (seen.has(item.photoId)) throw new Error(`Duplicate Unsplash photo id: ${item.photoId}`);
  seen.add(item.photoId);
}

const attribution = [
  '# Product photo credits',
  '',
  'The local WebP product photographs below were downloaded from Unsplash. The referenced Unsplash photo pages publish them under the Unsplash License: https://unsplash.com/license.',
  'The catalog uses demo product names and prices; the photos are illustrative category photography, not manufacturer-endorsed product media.',
  '',
  ...rows.map((item) => `- \`${item.file}\` — ${item.alt}. [Photo source](<${item.source}>).`),
  '',
].join('\n');

for (const item of rows) {
  const url = `https://images.unsplash.com/photo-${item.photoId}?fit=crop&crop=entropy&w=1000&h=1000&q=82&fm=webp`;
  const response = await fetch(url, { headers: { 'User-Agent': 'NexaMart demo catalog asset downloader' } });
  if (!response.ok) throw new Error(`${item.file}: image returned HTTP ${response.status}`);
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.startsWith('image/')) throw new Error(`${item.file}: unexpected content type ${contentType}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 2048 || bytes.subarray(0, 4).toString() !== 'RIFF' || bytes.subarray(8, 12).toString() !== 'WEBP') {
    throw new Error(`${item.file}: response is not a valid WebP image`);
  }
  await writeFile(path.join(output, item.file), bytes);
  process.stdout.write(`${item.file} ${bytes.length}\n`);
}
await writeFile(path.join(output, 'ATTRIBUTION.md'), attribution, 'utf8');
