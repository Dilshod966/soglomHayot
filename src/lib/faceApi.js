// Yuz orqali tanish — @vladmandic/face-api ustiga yengil qatlam.
// Modellar public/models/ dan yuklanadi (vite build paytida nusxalanadi).
import * as faceapi from '@vladmandic/face-api';

const MODEL_URL = `${import.meta.env.BASE_URL || '/'}models`;

// Ikki yuz bir odamniki deb hisoblanadigan maksimal masofa.
// 0.6 — face-api standart, biz biroz qattiqroq (kamroq xato moslik) qilamiz.
export const MATCH_THRESHOLD = 0.5;

let _loadPromise = null;

// Modellarni bir marta yuklaydi (takror chaqiruvlar bir xil promise'ni qaytaradi).
export function loadModels() {
  if (_loadPromise) return _loadPromise;
  _loadPromise = Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
    faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
    faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
  ]).catch((e) => {
    _loadPromise = null; // keyingi urinishda qayta yuklash mumkin bo'lsin
    throw e;
  });
  return _loadPromise;
}

const detectorOptions = new faceapi.TinyFaceDetectorOptions({
  inputSize: 320,
  scoreThreshold: 0.5,
});

// Video yoki <img>/<canvas> elementidan bitta yuzning 128-o'lchovli descriptor'ini oladi.
// Yuz topilmasa null qaytaradi. Natija oddiy massiv (jsonb'ga saqlashga tayyor).
export async function getDescriptor(mediaEl) {
  const det = await faceapi
    .detectSingleFace(mediaEl, detectorOptions)
    .withFaceLandmarks()
    .withFaceDescriptor();
  if (!det) return null;
  return Array.from(det.descriptor);
}

// Ikki descriptor orasidagi evklid masofasi (kichik = o'xshashroq).
export function distance(a, b) {
  if (!a || !b || a.length !== b.length) return Infinity;
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

// Berilgan descriptor'ga eng mos foydalanuvchini topadi.
// users — face_descriptor (massiv) bo'lgan foydalanuvchilar ro'yxati.
// Moslik MATCH_THRESHOLD dan uzoq bo'lsa null qaytaradi.
// Qaytaradi: { user, distance } yoki null.
export function findBestMatch(descriptor, users) {
  let best = null;
  for (const u of users) {
    if (!u.faceDescriptor || !u.faceDescriptor.length) continue;
    const d = distance(descriptor, u.faceDescriptor);
    if (d < MATCH_THRESHOLD && (!best || d < best.distance)) {
      best = { user: u, distance: d };
    }
  }
  return best;
}
