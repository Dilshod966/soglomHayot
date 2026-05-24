import { useState, useRef, useEffect, useCallback } from 'react';
import { Camera, Check, AlertTriangle, X, LogOut, RefreshCw, Phone, SwitchCamera } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getUserStatus, recordAttendance, applyOffDayReduction, getUserById, getSettings } from '../utils/storage';
import { getEffectiveSub, calcEndDate, formatDate } from '../utils/storage';
import Avatar from '../components/Avatar';

const TONE = {
  active:  { bg: '#052e16', accent: '#22c55e', label: 'Faol obuna', icon: Check },
  pending: { bg: '#172554', accent: '#3b82f6', label: 'Obuna kutilmoqda', icon: AlertTriangle },
  expired: { bg: '#450a0a', accent: '#ef4444', label: 'Obuna tugagan', icon: AlertTriangle },
  inactive:{ bg: '#431407', accent: '#f97316', label: 'Obuna yo\'q', icon: AlertTriangle },
  unknown: { bg: '#1e293b', accent: '#94a3b8', label: 'Tanilmadi', icon: X },
};

const SCAN_INTERVAL = 1200; // ms — har necha vaqtda kadr tekshiriladi
const RESULT_HOLD = 4000;   // ms — natija ekranda turadigan vaqt

export default function KioskPage() {
  const { users } = useApp();
  const usersRef = useRef(users);
  useEffect(() => { usersRef.current = users; }, [users]);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const busyRef = useRef(false);    // natija ko'rsatilayotganda yangi skanni to'xtatadi
  const runningRef = useRef(true);
  const fnRef = useRef(null);       // findBestMatch/getDescriptor lazy-load natijasi

  const [phase, setPhase] = useState('init'); // init | scanning | error
  const [error, setError] = useState('');
  const [result, setResult] = useState(null); // { user|null, status, distance }
  const [facingMode, setFacingMode] = useState('user'); // 'user' = oldi, 'environment' = orqa
  const [switching, setSwitching] = useState(false);

  const stopCamera = useCallback(() => {
    runningRef.current = false;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  }, []);

  const exitKiosk = useCallback(() => {
    stopCamera();
    window.location.hash = '';
    window.location.reload();
  }, [stopCamera]);

  // Bitta skan tsikli
  const scanTick = useCallback(async () => {
    if (!runningRef.current) return;
    if (busyRef.current || !videoRef.current || !fnRef.current) {
      if (runningRef.current) setTimeout(scanTick, SCAN_INTERVAL);
      return;
    }
    try {
      const { getDescriptor, findBestMatch } = fnRef.current;
      const descriptor = await getDescriptor(videoRef.current);
      if (descriptor) {
        const enrolled = usersRef.current.filter(u => u.faceDescriptor && u.faceDescriptor.length);
        const match = findBestMatch(descriptor, enrolled);
        busyRef.current = true;
        if (match) {
          const status = getUserStatus(match.user);
          // Faqat faol obunada kelgan kun belgilanadi. Tugagan/kutilayotgan/
          // nofaol obunada davomat yozilmaydi — faqat ogohlantirish chiqadi.
          if (status === 'active') {
            const res = await recordAttendance(match.user.id, status);
            // Mashg'ulot kuni bo'lmagan kunda kelsa — 1 sessiya ayiramiz
            if (res.ok) {
              await applyOffDayReduction(match.user);
            }
          } else if (status === 'expired') {
            // Obunasi tugagan foydalanuvchi yuzini ko'rsatdi — Bosh sahifadagi
            // "Obunasi tugaganlar (bugun)" jadvalida ko'rinishi uchun yozib qo'yamiz.
            await recordAttendance(match.user.id, 'expired');
          }
          const freshUser = getUserById(match.user.id) || match.user;
          setResult({ user: freshUser, status });
        } else {
          setResult({ user: null, status: 'unknown' });
        }
        setTimeout(() => {
          setResult(null);
          busyRef.current = false;
          if (runningRef.current) setTimeout(scanTick, SCAN_INTERVAL);
        }, RESULT_HOLD);
        return;
      }
    } catch (e) {
      console.error('[kiosk scan]', e);
    }
    if (runningRef.current) setTimeout(scanTick, SCAN_INTERVAL);
  }, []);

  const startCamera = useCallback(async (mode) => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
    streamRef.current = stream;
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
      await videoRef.current.play().catch(() => {});
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    runningRef.current = true;
    (async () => {
      try {
        const { loadModels, getDescriptor, findBestMatch } = await import('../lib/faceApi');
        await loadModels();
        fnRef.current = { getDescriptor, findBestMatch };
        await startCamera('user');
        if (cancelled) { stopCamera(); return; }
        setPhase('scanning');
        scanTick();
      } catch (e) {
        console.error('[kiosk init]', e);
        setError(
          e?.name === 'NotAllowedError'
            ? 'Kamera ruxsati berilmadi.'
            : 'Kamera yoki modellarni yuklab bo\'lmadi.'
        );
        setPhase('error');
      }
    })();
    return () => { cancelled = true; stopCamera(); };
  }, [scanTick, stopCamera, startCamera]);

  const toggleCamera = useCallback(async () => {
    if (switching) return;
    setSwitching(true);
    const next = facingMode === 'user' ? 'environment' : 'user';
    busyRef.current = true; // skanni vaqtincha to'xtatamiz
    try {
      await startCamera(next);
      setFacingMode(next);
    } catch (e) {
      console.error('[kiosk switchCamera]', e);
      // Fallback: orqaga qaytaramiz
      try { await startCamera(facingMode); } catch { /* noop */ }
    } finally {
      busyRef.current = false;
      setSwitching(false);
    }
  }, [facingMode, switching, startCamera]);

  const tone = result ? (TONE[result.status] || TONE.unknown) : null;
  const sub = result?.user ? getEffectiveSub(result.user) : null;
  const endDate = sub ? calcEndDate(sub.startDate, sub.months, sub.weekDays, sub.extraSessions) : null;
  const centerPhone = getSettings()?.phone;

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#0f172a', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <button onClick={exitKiosk} title="Chiqish"
        style={{ position: 'absolute', top: 16, right: 16, zIndex: 30, background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: 10, padding: 10, cursor: 'pointer', color: '#fff', display: 'flex' }}>
        <LogOut size={20} />
      </button>

      {/* Video */}
      <video ref={videoRef} muted playsInline
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: facingMode === 'user' ? 'scaleX(-1)' : 'none' }} />

      {/* Kamerani almashtirish — markaz pastda */}
      {phase !== 'error' && !result && (
        <button
          type="button"
          onClick={toggleCamera}
          disabled={switching}
          title={facingMode === 'user' ? 'Orqa kameraga o\'tish' : 'Oldi kameraga o\'tish'}
          style={{
            position: 'absolute', bottom: 28, left: '50%', transform: 'translateX(-50%)',
            zIndex: 25, display: 'flex', alignItems: 'center', gap: 10,
            background: 'rgba(255,255,255,0.14)', color: '#fff', border: '1px solid rgba(255,255,255,0.25)',
            backdropFilter: 'blur(8px)', borderRadius: 999, padding: '12px 22px',
            fontSize: 15, fontWeight: 600, cursor: switching ? 'wait' : 'pointer',
            opacity: switching ? 0.6 : 1,
          }}
        >
          {switching ? <RefreshCw size={18} className="spin" /> : <SwitchCamera size={18} />}
          {facingMode === 'user' ? 'Orqa kamera' : 'Oldi kamera'}
        </button>
      )}

      {/* Init / error / scanning hint */}
      {phase === 'init' && (
        <div style={{ zIndex: 10, color: '#fff', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
          <RefreshCw size={40} className="spin" />
          <div style={{ fontSize: 18, opacity: 0.8 }}>Yuz tanish tizimi yuklanmoqda...</div>
        </div>
      )}
      {phase === 'error' && (
        <div style={{ zIndex: 10, color: '#fff', textAlign: 'center', maxWidth: 420, padding: 24 }}>
          <AlertTriangle size={44} color="#f87171" />
          <div style={{ fontSize: 20, fontWeight: 700, margin: '14px 0 8px' }}>Xatolik</div>
          <div style={{ fontSize: 15, opacity: 0.8, marginBottom: 20 }}>{error}</div>
          <button className="btn btn-primary" onClick={exitKiosk}><X size={16} /> Chiqish</button>
        </div>
      )}
      {phase === 'scanning' && !result && (
        <div style={{ zIndex: 10, color: '#fff', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 220, height: 220, border: '3px dashed rgba(255,255,255,0.4)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Camera size={56} style={{ opacity: 0.6 }} />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>Yuzingizni kameraga qarating</div>
          <div style={{ fontSize: 15, opacity: 0.6 }}>Avtomatik aniqlanadi</div>
        </div>
      )}

      {/* Result overlay */}
      {result && tone && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 20, background: tone.bg, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18, animation: 'fadeIn 0.25s ease' }}>
          {result.user?.photo ? (
            <div style={{ position: 'relative' }}>
              <Avatar user={result.user} size={130} style={{ border: `4px solid ${tone.accent}` }} />
              <div style={{ position: 'absolute', bottom: -4, right: -4, width: 40, height: 40, borderRadius: '50%', background: tone.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '3px solid ' + tone.bg }}>
                <tone.icon size={20} color="#fff" />
              </div>
            </div>
          ) : (
            <div style={{ width: 110, height: 110, borderRadius: '50%', background: tone.accent, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <tone.icon size={60} color="#fff" />
            </div>
          )}
          {result.user ? (
            <>
              <div style={{ fontSize: 40, fontWeight: 800, color: '#fff', textAlign: 'center', padding: '0 20px' }}>
                {result.status === 'active' ? 'Xush kelibsiz,' : ''} {result.user.name}!
              </div>
              <div style={{ fontSize: 20, fontWeight: 700, color: tone.accent }}>{tone.label}</div>
              {endDate && (
                <div style={{ fontSize: 16, color: 'rgba(255,255,255,0.7)' }}>
                  {result.status === 'expired'
                    ? `Tugagan: ${formatDate(endDate)}`
                    : `Amal qiladi: ${formatDate(endDate)} gacha`}
                </div>
              )}
              {result.status === 'expired' ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, marginTop: 4 }}>
                  <div style={{ fontSize: 20, fontWeight: 800, color: '#fff', background: 'rgba(255,255,255,0.12)', padding: '10px 22px', borderRadius: 12 }}>
                    Obuna tugagan
                  </div>
                  {centerPhone && (
                    <a href={`tel:${centerPhone}`} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 22, fontWeight: 800, color: '#fff', background: tone.accent, padding: '12px 26px', borderRadius: 12, textDecoration: 'none' }}>
                      <Phone size={22} /> {centerPhone}
                    </a>
                  )}
                  <div style={{ fontSize: 15, color: 'rgba(255,255,255,0.7)' }}>Yangilash uchun shu raqamga qo'ng'iroq qiling</div>
                </div>
              ) : result.status !== 'active' && (
                <div style={{ fontSize: 16, color: '#fff', background: 'rgba(255,255,255,0.12)', padding: '8px 18px', borderRadius: 10, marginTop: 4 }}>
                  Iltimos, administrator bilan bog'laning
                </div>
              )}
            </>
          ) : (
            <div style={{ fontSize: 30, fontWeight: 800, color: '#fff', textAlign: 'center', padding: '0 20px' }}>
              Yuz tanilmadi
            </div>
          )}
        </div>
      )}
    </div>
  );
}
