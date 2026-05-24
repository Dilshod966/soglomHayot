import { useState, useRef, useEffect, useCallback } from 'react';
import { Camera, Check, X, RefreshCw, AlertTriangle } from 'lucide-react';

// Webcam'dan bitta kadr olib yuz descriptor'ini hisoblaydi.
// props:
//   onCapture(descriptor)  — muvaffaqiyatli olinganda chaqiriladi (128 sonli massiv)
//   onCancel()             — kamerani yopish
export default function FaceCapture({ onCapture, onCancel }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [phase, setPhase] = useState('init'); // init | ready | working | error
  const [error, setError] = useState('');

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // faceApi ni lazy-load qilamiz — asosiy bundle og'irlashmasin.
        const { loadModels } = await import('../lib/faceApi');
        await loadModels();
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setPhase('ready');
      } catch (e) {
        console.error('[FaceCapture init]', e);
        setError(
          e?.name === 'NotAllowedError'
            ? 'Kamera ruxsati berilmadi. Brauzer sozlamalaridan ruxsat bering.'
            : 'Kamera yoki modellarni yuklab bo\'lmadi.'
        );
        setPhase('error');
      }
    })();
    return () => { cancelled = true; stopCamera(); };
  }, [stopCamera]);

  const handleCapture = async () => {
    if (phase !== 'ready' || !videoRef.current) return;
    setPhase('working');
    setError('');
    try {
      const { getDescriptor } = await import('../lib/faceApi');
      const descriptor = await getDescriptor(videoRef.current);
      if (!descriptor) {
        setError('Yuz topilmadi. Yuzingizni kameraga to\'g\'ri qarating va yorug\'roq joyda urinib ko\'ring.');
        setPhase('ready');
        return;
      }
      stopCamera();
      onCapture(descriptor);
    } catch (e) {
      console.error('[FaceCapture capture]', e);
      setError('Xatolik yuz berdi, qayta urinib ko\'ring.');
      setPhase('ready');
    }
  };

  return (
    <div style={{ border: '1px solid var(--border)', borderRadius: 12, padding: 14, background: 'var(--bg, #f8fafc)' }}>
      <div style={{ position: 'relative', width: '100%', maxWidth: 360, margin: '0 auto', aspectRatio: '4 / 3', background: '#000', borderRadius: 10, overflow: 'hidden' }}>
        <video ref={videoRef} muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />
        {phase === 'init' && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 13, gap: 8 }}>
            <RefreshCw size={16} className="spin" /> Kamera yuklanmoqda...
          </div>
        )}
      </div>

      {error && (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 8, padding: '8px 12px', marginTop: 10, fontSize: 12, color: '#dc2626' }}>
          <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 1 }} /> {error}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginTop: 12, justifyContent: 'center' }}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => { stopCamera(); onCancel(); }}>
          <X size={15} /> Bekor qilish
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={handleCapture} disabled={phase !== 'ready'}>
          {phase === 'working' ? <><RefreshCw size={15} className="spin" /> Tekshirilmoqda...</> : <><Camera size={15} /> Suratga olish</>}
        </button>
      </div>
    </div>
  );
}
