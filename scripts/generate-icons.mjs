// Generates the extension icons (16/48/128 px) from media/brand-mark.svg.
// Run with: npm run icons
import sharp from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const outDir = 'public/icons';
const brandSvg = await readFile('media/brand-mark.svg');

await mkdir(outDir, { recursive: true });

for (const size of [16, 48, 128]) {
  await sharp(brandSvg).resize(size, size).png().toFile(`${outDir}/icon${size}.png`);
  console.log(`✓ generated ${outDir}/icon${size}.png`);
}

// Website icons (site/public/ is copied verbatim into site-dist/ by astro build):
//  - favicon.ico  — multi-size ICO (PNG-compressed entries); /favicon.ico is
//    fetched by browsers, crawlers, and feed readers regardless of <link> tags
//  - apple-touch-icon.png — requested by iOS for Add to Home Screen
const webDir = 'site/public';
await mkdir(webDir, { recursive: true });

const icoSizes = [16, 32, 48];
const pngs = await Promise.all(
  icoSizes.map((size) => sharp(brandSvg).resize(size, size).png().toBuffer()),
);

// ICO container: header + per-image directory + PNG payloads.
const headerSize = 6;
const dirSize = 16 * pngs.length;
let offset = headerSize + dirSize;
const dir = Buffer.alloc(dirSize);
const parts = [];
for (let i = 0; i < pngs.length; i++) {
  const d = dir.subarray(i * 16, i * 16 + 16);
  d.writeUInt8(icoSizes[i] < 256 ? icoSizes[i] : 0, 0); // width
  d.writeUInt8(icoSizes[i] < 256 ? icoSizes[i] : 0, 1); // height
  d.writeUInt8(0, 2); // palette
  d.writeUInt8(0, 3); // reserved
  d.writeUInt16LE(1, 4); // color planes
  d.writeUInt16LE(32, 6); // bits per pixel
  d.writeUInt32LE(pngs[i].length, 8); // payload size
  d.writeUInt32LE(offset, 12); // payload offset
  offset += pngs[i].length;
  parts.push(pngs[i]);
}
const header = Buffer.alloc(headerSize);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // type = icon
header.writeUInt16LE(pngs.length, 4); // image count
await writeFile(`${webDir}/favicon.ico`, Buffer.concat([header, dir, ...parts]));
console.log(`✓ generated ${webDir}/favicon.ico`);

await sharp(brandSvg).resize(180, 180).png().toFile(`${webDir}/apple-touch-icon.png`);
console.log(`✓ generated ${webDir}/apple-touch-icon.png`);

// site.webmanifest icons — Android's "Add to Home Screen" and Base.astro's
// <link rel="manifest">.
for (const size of [192, 512]) {
  await sharp(brandSvg).resize(size, size).png().toFile(`${webDir}/icon-${size}.png`);
  console.log(`✓ generated ${webDir}/icon-${size}.png`);
}

const manifest = {
  name: 'One Frame',
  short_name: 'One Frame',
  start_url: '/',
  display: 'standalone',
  background_color: '#ffffff',
  theme_color: '#0A84FF',
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
  ],
};
await writeFile(`${webDir}/site.webmanifest`, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`✓ generated ${webDir}/site.webmanifest`);

console.log('Icons generated.');
