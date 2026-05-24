import { useRef, useState, useEffect } from 'react';
import { Camera, Upload, Trash2, RefreshCw, X, CheckCircle } from 'lucide-react';

const OUT_SIZE = 256;     // chiqish o'lchami (kvadrat)
const JPEG_QUALITY = 0.82;

// Rasmni markazdan kvadrat qirqib, OUT_SIZE ga kichiklashtirib JPEG data URL qaytaradi.
function resizeToSquare(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const min = Math.min(img.width, img.height);
      const sx = (img.width - min) / 2;
      const sy = (img.height - min) / 2;
      const canvas = document.createElement('canvas');
      canvas.width = OUT_SIZE;
      canvas.height = OUT_SIZE;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, sx, sy, min, min, 0, 0, OUT_SIZE, OUT_SIZE);
      resolve(canvas.toDataURL('image/jpeg', JPEG_QUALITY));
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
}

// Kamera modali — video ko'rinishidan kvadrat olib JPEG data URL qaytaradi.
function CameraModal({ onCapture, onClose }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 720 } },
          audio: false,
        });
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => setReady(true);
        }
      } catch (e) {
        console.error('[CameraModal]', e);
        setError("Kameraga ruxsat berilmadi yoki kamera mavjud emas.");
      }
    })();
    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const snap = async () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const min = Math.min(v.videoWidth, v.videoHeight);
    const sx = (v.videoWidth - min) / 2;
    const sy = (v.videoHeight - min) / 2;
    const canvas = document.createElement('canvas');
    canvas.width = OUT_SIZE;
    canvas.height = OUT_SIZE;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(v, sx, sy, min, min, 0, 0, OUT_SIZE, OUT_SIZE);
    onCapture(canvas.toDataURL('image/jpeg', JPEG_QUALITY));
  };

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()} style={{ zIndex: 1100 }}>
      <div className="modal modal-sm">
        <div className="modal-header">
          <h2>Kameradan rasm olish</h2>
          <button type="button" className="btn btn-icon btn-ghost" onClick={onClose}><X size={20} /></button>
        </div>
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          {error ? (
            <div style={{ color: 'var(--danger)', padding: 16, textAlign: 'center' }}>{error}</div>
          ) : (
            <div style={{
              width: 280, height: 280, borderRadius: 12, overflow: 'hidden',
              background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }}
              />
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Bekor qilish</button>
          <button type="button" className="btn btn-primary" onClick={snap} disabled={!ready || !!error}>
            <CheckCircle size={16} /> Suratga olish
          </button>
        </div>
      </div>
    </div>
  );
}

// props: value (data URL | null), onChange(dataUrl | null)
export default function PhotoPicker({ value, onChange }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [camOpen, setCamOpen] = useState(false);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // bir xil faylni qayta tanlash mumkin bo'lsin
    if (!file) return;
    setBusy(true);
    try {
      const reader = new FileReader();
      const dataUrl = await new Promise((res, rej) => {
        reader.onload = () => res(reader.result);
        reader.onerror = rej;
        reader.readAsDataURL(file);
      });
      const resized = await resizeToSquare(dataUrl);
      onChange(resized);
    } catch (err) {
      console.error('[PhotoPicker]', err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      <div
        onClick={() => !busy && inputRef.current?.click()}
        style={{
          width: 84, height: 84, borderRadius: '50%', flexShrink: 0, cursor: 'pointer',
          border: '2px dashed var(--border)', overflow: 'hidden',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: value ? 'transparent' : 'var(--bg, #f8fafc)', color: 'var(--text-muted)',
        }}
        title="Rasm tanlash"
      >
        {busy ? (
          <RefreshCw size={22} className="spin" />
        ) : value ? (
          <img src={value} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <Camera size={26} />
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => inputRef.current?.click()} disabled={busy}>
            <Upload size={15} /> {value ? "Fayl tanlash" : 'Fayl tanlash'}
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCamOpen(true)} disabled={busy}>
            <Camera size={15} /> Kamera
          </button>
        </div>
        {value && (
          <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => onChange(null)} disabled={busy}>
            <Trash2 size={15} /> O'chirish
          </button>
        )}
      </div>

      <input ref={inputRef} type="file" accept="image/*" onChange={handleFile} style={{ display: 'none' }} />

      {camOpen && (
        <CameraModal
          onClose={() => setCamOpen(false)}
          onCapture={(dataUrl) => { onChange(dataUrl); setCamOpen(false); }}
        />
      )}
    </div>
  );
}
