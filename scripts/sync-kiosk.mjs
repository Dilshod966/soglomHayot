// Kiosk web build'ini android-kiosk loyihasiga ko'chiradi.
// Ishlatish: npm run sync:kiosk  (avval `vite build --mode kiosk` ishlaydi)
import { rm, cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = resolve(root, 'dist');
const dest = resolve(root, 'android-kiosk/app/src/main/assets/public');

await rm(dest, { recursive: true, force: true });
await cp(src, dest, { recursive: true });
console.log(`[sync-kiosk] ${src} -> ${dest} ko'chirildi`);
