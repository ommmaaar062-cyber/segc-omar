// Generate PWA + Android launcher icons from Omar's SEGC logo at build time.
// Binary PNGs cannot be pushed through the GitHub connector, so the logo
// travels as base64 text (scripts/logo-base64.mjs) and icons are rendered
// here with sharp before every `vite build`.
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { LOGO_JPEG_BASE64 } from './logo-base64.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const logo = Buffer.from(LOGO_JPEG_BASE64, 'base64');
const iconsDir = join(root, 'public', 'icons');
const resDir = join(root, 'android-app', 'app', 'src', 'main', 'res');
await mkdir(iconsDir, { recursive: true });

const png = (size) => sharp(logo).resize(size, size).png().toBuffer();
async function save(buf, path) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, buf);
  console.log('icon', path.replace(root + '/', ''));
}

await save(await png(1024), join(iconsDir, 'logo.png'));
await save(await png(512), join(iconsDir, 'icon-512.png'));
await save(await png(192), join(iconsDir, 'icon-192.png'));
await save(await png(180), join(iconsDir, 'apple-touch-icon.png'));
await save(await png(64), join(iconsDir, 'favicon-64.png'));

// Maskable: logo inside the safe zone on white.
const maskInner = await png(410);
await save(
  await sharp({ create: { width: 512, height: 512, channels: 4, background: '#ffffff' } })
    .composite([{ input: maskInner, left: 51, top: 51 }]).png().toBuffer(),
  join(iconsDir, 'maskable-512.png'),
);

// Share image 1200x630.
const shareInner = await png(600);
await save(
  await sharp({ create: { width: 1200, height: 630, channels: 4, background: '#ffffff' } })
    .composite([{ input: shareInner, left: 300, top: 15 }]).png().toBuffer(),
  join(iconsDir, 'share.png'),
);

// Android legacy launcher PNGs (square + round) and adaptive foregrounds.
for (const [name, size] of Object.entries({ mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 })) {
  const square = await png(size);
  await save(square, join(resDir, `mipmap-${name}`, 'ic_launcher.png'));
  const circle = Buffer.from(
    `<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#fff"/></svg>`,
  );
  const round = await sharp(square)
    .composite([{ input: circle, blend: 'dest-in' }]).png().toBuffer();
  await save(round, join(resDir, `mipmap-${name}`, 'ic_launcher_round.png'));
}
for (const [name, size] of Object.entries({ mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432 })) {
  const inner = Math.round(size * 0.78);
  const off = Math.round((size - inner) / 2);
  const fg = await sharp({ create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: await png(inner), left: off, top: off }]).png().toBuffer();
  await save(fg, join(resDir, `drawable-${name}`, 'ic_launcher_foreground.png'));
}
console.log('icons done');
