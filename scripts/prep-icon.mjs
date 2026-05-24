import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const SRC = 'logonew2.png';
const OUT_DIR = 'assets';
const ICON_SIZE = 1024;
const SPLASH_SIZE = 2732;
const BG = { r: 15, g: 23, b: 42, alpha: 1 }; // #0f172a

if (!existsSync(OUT_DIR)) await mkdir(OUT_DIR, { recursive: true });

// Logo'ning o'z ichidagi transparent chetlarini kesib, toza buffer olish
const trimmed = await sharp(SRC).trim().png().toBuffer();

// icon-only.png — logo to'liq kanvasni egallaydi
await sharp(trimmed)
  .resize(ICON_SIZE, ICON_SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toFile(`${OUT_DIR}/icon-only.png`);

// icon-foreground.png — adaptive foreground, logo 100% (trim qilingani uchun chetlar toza)
const FG_INNER = ICON_SIZE;
const fgInner = await sharp(trimmed)
  .resize(FG_INNER, FG_INNER, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toBuffer();

await sharp({
  create: { width: ICON_SIZE, height: ICON_SIZE, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
})
  .composite([{ input: fgInner, gravity: 'center' }])
  .png()
  .toFile(`${OUT_DIR}/icon-foreground.png`);

// icon-background.png — solid brand color
await sharp({
  create: { width: ICON_SIZE, height: ICON_SIZE, channels: 4, background: BG },
})
  .png()
  .toFile(`${OUT_DIR}/icon-background.png`);

// splash.png — logo katta (kanvasning ~70% i, trim'dan keyin toza chetlar)
const SPLASH_INNER = Math.round(SPLASH_SIZE * 0.7);
const splashInner = await sharp(trimmed)
  .resize(SPLASH_INNER, SPLASH_INNER, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toBuffer();

await sharp({
  create: { width: SPLASH_SIZE, height: SPLASH_SIZE, channels: 4, background: BG },
})
  .composite([{ input: splashInner, gravity: 'center' }])
  .png()
  .toFile(`${OUT_DIR}/splash.png`);

await sharp({
  create: { width: SPLASH_SIZE, height: SPLASH_SIZE, channels: 4, background: BG },
})
  .composite([{ input: splashInner, gravity: 'center' }])
  .png()
  .toFile(`${OUT_DIR}/splash-dark.png`);

console.log('Icon + splash assets generated in', OUT_DIR);
