// android/ dan generatsiya qilingan icon va splash fayllarini android-kiosk/ ga ko'chiradi.
import { cp, readdir, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const srcRes = resolve(root, 'android/app/src/main/res');
const dstRes = resolve(root, 'android-kiosk/app/src/main/res');

const dirs = await readdir(srcRes);
let copied = 0;

for (const d of dirs) {
  const isMipmap = d.startsWith('mipmap-') || d === 'mipmap-anydpi-v26';
  const isDrawableSplash = d.startsWith('drawable-port-') || d.startsWith('drawable-land-') || d === 'drawable';
  if (!isMipmap && !isDrawableSplash) continue;

  const srcDir = resolve(srcRes, d);
  const dstDir = resolve(dstRes, d);
  const files = await readdir(srcDir).catch(() => []);

  for (const f of files) {
    const isIcon = f.startsWith('ic_launcher');
    const isSplash = f === 'splash.png';
    if (!isIcon && !isSplash) continue;
    if (!existsSync(dstDir)) await mkdir(dstDir, { recursive: true });
    await cp(resolve(srcDir, f), resolve(dstDir, f));
    copied++;
  }
}

console.log(`[sync-kiosk-icons] ${copied} ta fayl ko'chirildi: android -> android-kiosk`);
