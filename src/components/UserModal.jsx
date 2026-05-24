import { useState, useEffect } from 'react';
import { X, User, Calendar, MapPin, Clock, DollarSign, RefreshCw, Plus, Lock, Trash2, Camera, Check } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import FaceCapture from './FaceCapture';
import PhotoPicker from './PhotoPicker';
import { regions, weekDays, weekDaysFull, mahallalar } from '../data/regions';
import { addUser, updateUser, calcEndDate, calcWorkingDays, calcUserTotal, getSettings, getUserStatus, getSubscriptions, getEffectiveSub, isLoginTaken } from '../utils/storage';
import { getTodayStr, parseDate } from '../utils/time';
import { useApp } from '../context/AppContext';

const CHARS = 'abcdefghijklmnopqrstuvwxyz';
const NUMS = '0123456789';

function generatePassword() {
  const all = CHARS + CHARS.toUpperCase() + NUMS;
  let pwd = CHARS[Math.floor(Math.random() * CHARS.length)];
  pwd += CHARS.toUpperCase()[Math.floor(Math.random() * 26)];
  pwd += NUMS[Math.floor(Math.random() * NUMS.length)];
  while (pwd.length < 8) pwd += all[Math.floor(Math.random() * all.length)];
  return pwd.split('').sort(() => Math.random() - 0.5).join('');
}

function generateLogin(firstName, lastName) {
  const lat = { a:'a',b:'b',c:'c',d:'d',e:'e',f:'f',g:'g',h:'h',i:'i',j:'j',k:'k',
    l:'l',m:'m',n:'n',o:'o',p:'p',q:'q',r:'r',s:'s',t:'t',u:'u',v:'v',w:'w',x:'x',
    y:'y',z:'z',
    A:'A',B:'B',C:'C',D:'D',E:'E',F:'f',G:'g',H:'h',I:'i',J:'j',K:'k',
    L:'L',M:'M',N:'N',O:'o',P:'p',Q:'q',R:'r',S:'s',T:'t',U:'u',V:'v',W:'w',
    ш:'sh',Ш:'sh',ч:'ch',Ч:'ch',ж:'j',Ж:'j',ю:'yu',Ю:'yu',я:'ya',Я:'ya',
    а:'a',А:'a',б:'b',Б:'b',в:'v',В:'v',г:'g',Г:'g',д:'d',Д:'d',е:'e',Е:'e',
    ё:'yo',Ё:'yo',з:'z',З:'z',и:'i',И:'i',й:'y',Й:'y',к:'k',К:'k',л:'l',Л:'l',
    м:'m',М:'m',н:'n',Н:'n',о:'o',О:'o',п:'p',П:'p',р:'r',Р:'r',с:'s',С:'s',
    т:'t',Т:'t',у:'u',У:'u',ф:'f',Ф:'f',х:'x',Х:'x',ц:'ts',Ц:'ts',щ:'sh',
    ъ:'',ы:'i',ь:'',э:'e',Э:'e',
    o:'o',O:'o',g:'g',G:'g',
    // Uzbek latin
    oʻ:'o',Oʻ:'o',gʻ:'g',Gʻ:'g',
  };
  const toAscii = str => str.split('').map(c => lat[c] ?? c).join('').toLowerCase().replace(/[^a-z0-9]/g,'');
  const f = toAscii(firstName || '');
  const l = toAscii(lastName || '');
  const base = (f + (l ? l[0] : '')).slice(0, 8);
  // Band bo'lmagan login chiqaramiz (takrorlanmaslik uchun bir necha urinish)
  for (let i = 0; i < 50; i++) {
    const suffix = Math.floor(Math.random() * 9000 + 100);
    let login = (base || 'user') + suffix;
    if (login.length < 8) login = login.padEnd(8, suffix.toString());
    if (!isLoginTaken(login)) return login;
  }
  return (base || 'user') + Date.now().toString().slice(-5);
}

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
const YEARS = Array.from({ length: 80 }, (_, i) => new Date().getFullYear() - i);
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const UZ_MONTHS = ['Yanvar','Fevral','Mart','Aprel','May','Iyun','Iyul','Avgust','Sentabr','Oktabr','Noyabr','Dekabr'];
const TIME_OPTIONS = Array.from({ length: 30 }, (_, i) => {
  const h = Math.floor(i / 2) + 7;
  const m = i % 2 === 0 ? '00' : '30';
  return `${String(h).padStart(2,'0')}:${m}`;
});

export default function UserModal({ user, onClose }) {
  const { refresh, toast } = useApp();
  const isEdit = !!user?.id && user.role !== 'new';
  const settings = getSettings();
  const dailyPrice = settings.dailyPrice || 15000;

  // Local subscriptions state — drives all derived values; allows in-modal delete
  const [localSubs, setLocalSubs] = useState(() => isEdit ? getSubscriptions(user) : []);
  const [hoveredSubId, setHoveredSubId] = useState(null);

  // Derive status from localSubs so deleting a sub re-evaluates correctly
  const _fakeUser = { subscriptions: localSubs };
  const effectiveSub = isEdit ? getEffectiveSub(_fakeUser) : null;
  const currentStatus = isEdit ? getUserStatus(_fakeUser) : 'new';
  const isLocked = isEdit && (currentStatus === 'active' || currentStatus === 'expired');

  const initPassword = isEdit ? (user?.password || '') : generatePassword();

  // For pending/new: schedule fields come from effectiveSub (or defaults)
  const initSchedule = (!isLocked && effectiveSub)
    ? { startDate: effectiveSub.startDate, months: effectiveSub.months, weekDays: effectiveSub.weekDays, startTime: effectiveSub.startTime }
    : { startDate: getTodayStr(), months: '1', weekDays: [], startTime: '08:00' };

  const [form, setForm] = useState({
    firstName: '', lastName: '',
    gender: '',
    birthYear: '', birthMonth: '', birthDay: '',
    region: 'Xorazm viloyati', district: 'Yangiariq', mahalla: '', mahallaCustum: '', phone: '',
    passport: '', jshshr: '',
    login: '', password: initPassword,
    faceDescriptor: null,
    photo: null,
    ...( isEdit ? user : {} ),
    ...initSchedule,
  });

  const [showCamera, setShowCamera] = useState(false);

  const [districts, setDistricts] = useState([]);
  const districtMahallalar = mahallalar[form.district] || [];
  const hasMahallalar = districtMahallalar.length > 0;
  const mahallaIsCustom = !hasMahallalar || form.mahalla === '__custom__';

  // Locked: show effective sub's dates; Editable: show form dates
  const lockedEndDate = isLocked
    ? calcEndDate(effectiveSub?.startDate, effectiveSub?.months, effectiveSub?.weekDays)
    : '';
  const endDate = isLocked ? lockedEndDate : calcEndDate(form.startDate, form.months, form.weekDays);

  const totalDays = calcWorkingDays({ ...form });
  const totalPrice = totalDays * dailyPrice;

  // Renewal state
  const [renewalMode, setRenewalMode] = useState(null); // null | 'plus1' | 'create'
  const nextStartDate = (() => {
    const lastSub = localSubs.length > 0 ? localSubs[localSubs.length - 1] : null;
    const lastEnd = lastSub ? calcEndDate(lastSub.startDate, lastSub.months, lastSub.weekDays) : null;
    if (!lastEnd) return getTodayStr();
    const d = parseDate(lastEnd);
    d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().split('T')[0];
  })();
  const [renewal, setRenewal] = useState({
    startDate: nextStartDate,
    months: '1',
    startTime: effectiveSub?.startTime || '08:00',
    weekDays: effectiveSub?.weekDays || [],
  });
  const setR = (k, v) => setRenewal(p => ({ ...p, [k]: v }));
  const toggleRenewalDay = (e, day) => {
    e.preventDefault();
    setR('weekDays', renewal.weekDays.includes(day)
      ? renewal.weekDays.filter(d => d !== day)
      : [...renewal.weekDays, day]);
  };

  // +1: copy of effectiveSub — starts from nextStartDate (day after last sub), min today
  const _today = getTodayStr();
  const plus1StartDate = nextStartDate >= _today ? nextStartDate : _today;
  const plus1Months = effectiveSub?.months || '1';
  const plus1Price = parseInt(plus1Months) * 12 * dailyPrice;
  const plus1EndDate = calcEndDate(plus1StartDate, plus1Months, effectiveSub?.weekDays);

  const renewalDays = parseInt(renewal.months) * 12;
  const renewalPrice = renewalDays * dailyPrice;
  const renewalEndDate = calcEndDate(renewal.startDate, renewal.months, renewal.weekDays);

  // Overlap checker: does [newStart, newEnd] intersect any existing sub's range?
  const checkOverlap = (newStart, newEnd) =>
    localSubs.some(s => {
      if (!s.startDate || !s.months) return false;
      const sEnd = calcEndDate(s.startDate, s.months, s.weekDays);
      return newStart <= sEnd && s.startDate <= newEnd;
    });

  const plus1Overlaps = !!(plus1StartDate && plus1EndDate && checkOverlap(plus1StartDate, plus1EndDate));
  const renewalOverlaps = !!(renewal.startDate && renewalEndDate && checkOverlap(renewal.startDate, renewalEndDate));

  useEffect(() => {
    if (form.region) {
      const reg = regions.find(r => r.name === form.region);
      setDistricts(reg?.districts || []);
    }
  }, [form.region]);

  // Auto-generate login when name changes (only for new users)
  useEffect(() => {
    if (!isEdit && (form.firstName || form.lastName)) {
      set('login', generateLogin(form.firstName, form.lastName));
    }
  }, [form.firstName, form.lastName]);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const toggleWeekDay = (e, day) => {
    e.preventDefault();
    if (form.weekDays.includes(day)) {
      set('weekDays', form.weekDays.filter(d => d !== day));
    } else {
      set('weekDays', [...form.weekDays, day]);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.firstName || !form.lastName) return toast('Ism va familiya kiriting!', 'error');
    if (!form.login || !form.password) return toast('Login va parol kiriting!', 'error');
    if (isLoginTaken(form.login, isEdit ? user.id : null)) {
      return toast('Bu login band! Boshqa login tanlang.', 'error');
    }
    if (form.passport && form.passport.length !== 9) return toast('Pasport seriyasi 9 ta belgidan iborat bo\'lishi kerak!', 'error');
    if (form.jshshr && form.jshshr.length !== 14) return toast('JSHSHR 14 ta raqamdan iborat bo\'lishi kerak!', 'error');
    if (!isLocked && form.weekDays.length < 3) return toast('Kamida 3 kun tanlang!', 'error');

    const resolvedMahalla = mahallaIsCustom ? form.mahallaCustum : form.mahalla;

    const personalData = {
      id: isEdit ? user.id : uuidv4(),
      firstName: form.firstName,
      lastName: form.lastName,
      name: `${form.firstName} ${form.lastName}`,
      gender: form.gender,
      birthYear: form.birthYear,
      birthMonth: form.birthMonth,
      birthDay: form.birthDay,
      region: form.region,
      district: form.district,
      mahalla: resolvedMahalla,
      phone: form.phone,
      passport: form.passport || null,
      jshshr: form.jshshr || null,
      login: form.login,
      password: form.password,
      faceDescriptor: form.faceDescriptor ?? null,
      photo: form.photo ?? null,
      role: 'user',
    };

    if (isEdit) {
      const existingSubs = localSubs;

      if (isLocked && renewalMode === 'plus1') {
        if (plus1Overlaps) return toast("Bu sana oralig'i mavjud obuna bilan to'qnashmoqda!", 'error');
        const newSub = {
          id: uuidv4(),
          startDate: plus1StartDate,
          months: plus1Months,
          weekDays: effectiveSub.weekDays,
          startTime: effectiveSub.startTime,
          dailyPrice,
          totalExpected: plus1Price,
        };
        updateUser(user.id, { ...personalData, subscriptions: [...existingSubs, newSub] });
        toast("Yangi obuna qo'shildi! To'lov alohida qo'shiladi.", 'success');

      } else if (isLocked && renewalMode === 'create') {
        if (!renewal.startDate) return toast('Yangi boshlanish sanasini kiriting!', 'error');
        if (renewal.weekDays.length < 3) return toast('Yangi obuna uchun kamida 3 kun tanlang!', 'error');
        if (renewalOverlaps) return toast("Bu sana oralig'i mavjud obuna bilan to'qnashmoqda!", 'error');
        const newSub = {
          id: uuidv4(),
          startDate: renewal.startDate,
          months: renewal.months,
          weekDays: renewal.weekDays,
          startTime: renewal.startTime,
          dailyPrice,
          totalExpected: renewalPrice,
        };
        updateUser(user.id, { ...personalData, subscriptions: [...existingSubs, newSub] });
        toast("Yangi obuna yaratildi! To'lov alohida qo'shiladi.", 'success');

      } else if (isLocked) {
        // Active/expired, no renewal — only personal data changes
        updateUser(user.id, { ...personalData, subscriptions: existingSubs });
        toast('Foydalanuvchi yangilandi!', 'success');

      } else {
        // Pending or inactive — update schedule in first subscription
        if (existingSubs.length > 0) {
          const updatedSubs = existingSubs.map((s, i) => i === 0
            ? { ...s, startDate: form.startDate, months: form.months, weekDays: form.weekDays, startTime: form.startTime, totalExpected: parseInt(form.months) * 12 * (s.dailyPrice || dailyPrice) }
            : s
          );
          updateUser(user.id, { ...personalData, subscriptions: updatedSubs });
        } else {
          const newSub = { id: uuidv4(), startDate: form.startDate, months: form.months, weekDays: form.weekDays, startTime: form.startTime, dailyPrice, totalExpected: parseInt(form.months) * 12 * dailyPrice };
          updateUser(user.id, { ...personalData, subscriptions: [newSub] });
        }
        toast('Foydalanuvchi yangilandi!', 'success');
      }

    } else {
      // New user
      const newSub = {
        id: uuidv4(),
        startDate: form.startDate,
        months: form.months,
        weekDays: form.weekDays,
        startTime: form.startTime,
        dailyPrice,
        totalExpected: parseInt(form.months) * 12 * dailyPrice,
      };
      addUser({ ...personalData, dailyPrice, subscriptions: [newSub] });
      toast("Foydalanuvchi qo'shildi!", 'success');
    }

    refresh();
    onClose();
  };

  return (
    <div className="modal-backdrop">
      <div className="modal modal-lg">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User size={18} color="var(--primary)" />
            </div>
            <h2>{isEdit ? 'Foydalanuvchini tahrirlash' : 'Yangi foydalanuvchi'}</h2>
          </div>
          <button className="btn btn-icon btn-ghost" onClick={onClose}><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {/* Section: Personal */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
                <User size={15} color="var(--primary)" />
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Shaxsiy ma'lumotlar</span>
              </div>
              <div className="form-group">
                <label className="form-label">Profil rasmi</label>
                <PhotoPicker value={form.photo} onChange={(v) => set('photo', v)} />
              </div>
              <div className="form-row form-row-2">
                <div className="form-group">
                  <label className="form-label">Ism *</label>
                  <input placeholder="Ism" value={form.firstName} onChange={e => set('firstName', e.target.value)} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Familiya *</label>
                  <input placeholder="Familiya" value={form.lastName} onChange={e => set('lastName', e.target.value)} required />
                </div>
              </div>
              <div className="form-row form-row-2" style={{ alignItems: 'flex-end' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Tug'ilgan sana</label>
                  <div className="form-row form-row-3">
                    <select value={form.birthYear} onChange={e => set('birthYear', e.target.value)}>
                      <option value="">Yil</option>
                      {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                    <select value={form.birthMonth} onChange={e => set('birthMonth', e.target.value)}>
                      <option value="">Oy</option>
                      {UZ_MONTHS.map((m, i) => <option key={i} value={i+1}>{m}</option>)}
                    </select>
                    <select value={form.birthDay} onChange={e => set('birthDay', e.target.value)}>
                      <option value="">Kun</option>
                      {DAYS.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Jinsi</label>
                  <select value={form.gender} onChange={e => set('gender', e.target.value)}>
                    <option value="">Tanlang</option>
                    <option value="male">Erkak</option>
                    <option value="female">Ayol</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Section: Location */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
                <MapPin size={15} color="var(--primary)" />
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Manzil</span>
              </div>
              <div className="form-row form-row-2">
                <div className="form-group">
                  <label className="form-label">Viloyat</label>
                  <select value={form.region} onChange={e => { set('region', e.target.value); set('district', ''); set('mahalla', ''); set('mahallaCustum', ''); }}>
                    <option value="">Viloyat tanlang</option>
                    {regions.map(r => <option key={r.name} value={r.name}>{r.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Tuman / Shahar</label>
                  <select value={form.district} onChange={e => { set('district', e.target.value); set('mahalla', ''); set('mahallaCustum', ''); }} disabled={!form.region}>
                    <option value="">Tuman tanlang</option>
                    {districts.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>

              <div className="form-row form-row-2">
                {/* Mahalla */}
                <div className="form-group">
                  <label className="form-label">Mahalla / MFY</label>
                  {!form.district ? (
                    <input disabled placeholder="Avval tuman tanlang" style={{ background: '#f8fafc', color: 'var(--text-muted)' }} />
                  ) : hasMahallalar && !mahallaIsCustom ? (
                    <select value={form.mahalla} onChange={e => set('mahalla', e.target.value)}>
                      <option value="">Mahalla tanlang</option>
                      {districtMahallalar.map(m => <option key={m} value={m}>{m}</option>)}
                      <option value="__custom__">Boshqa (qo'lda yozish)</option>
                    </select>
                  ) : (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        placeholder="Mahalla nomini yozing"
                        value={form.mahallaCustum}
                        onChange={e => set('mahallaCustum', e.target.value)}
                        style={{ flex: 1 }}
                      />
                      {hasMahallalar && (
                        <button
                          type="button"
                          onClick={() => { set('mahalla', ''); set('mahallaCustum', ''); }}
                          style={{ padding: '0 10px', background: 'var(--bg-secondary, #f1f5f9)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer', fontSize: 12, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}
                        >
                          ← Ro'yxat
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Phone */}
                <div className="form-group">
                  <label className="form-label">Telefon raqam</label>
                  <input
                    placeholder="+998 90 123 45 67"
                    value={form.phone}
                    onChange={e => set('phone', e.target.value)}
                  />
                </div>
              </div>

              {/* Passport & JSHSHR (ixtiyoriy) */}
              <div className="form-row form-row-2">
                  <div className="form-group">
                    <label className="form-label">Pasport seriyasi</label>
                    <input
                      placeholder="AA1234567"
                      value={form.passport}
                      maxLength={9}
                      onChange={e => set('passport', e.target.value.toUpperCase().replace(/\s/g, '').slice(0, 9))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">JSHSHR</label>
                    <input
                      placeholder="12345678901234"
                      inputMode="numeric"
                      value={form.jshshr}
                      maxLength={14}
                      onChange={e => set('jshshr', e.target.value.replace(/\D/g, '').slice(0, 14))}
                    />
                  </div>
                </div>
            </div>

            {/* Section: Schedule */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 14, paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Calendar size={15} color="var(--primary)" />
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Mashg'ulot jadvali</span>
                  {isLocked && <Lock size={13} color="var(--text-muted)" />}
                </div>
                {isLocked && (
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button"
                      onClick={() => setRenewalMode(renewalMode === 'plus1' ? null : 'plus1')}
                      style={{ padding: '5px 12px', fontSize: 13, fontWeight: 700, borderRadius: 8, border: '1px solid var(--border)', cursor: 'pointer', background: renewalMode === 'plus1' ? 'var(--primary)' : 'var(--bg-secondary,#f1f5f9)', color: renewalMode === 'plus1' ? '#fff' : 'var(--text-primary)' }}>
                      +1 oy
                    </button>
                    <button type="button"
                      onClick={() => { setRenewalMode(renewalMode === 'create' ? null : 'create'); setRenewal({ startDate: nextStartDate, months: '1', startTime: effectiveSub?.startTime || '08:00', weekDays: effectiveSub?.weekDays || [] }); }}
                      style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 12px', fontSize: 13, fontWeight: 700, borderRadius: 8, border: '1px solid var(--border)', cursor: 'pointer', background: renewalMode === 'create' ? 'var(--primary)' : 'var(--bg-secondary,#f1f5f9)', color: renewalMode === 'create' ? '#fff' : 'var(--text-primary)' }}>
                      <Plus size={13} /> Yaratish
                    </button>
                  </div>
                )}
              </div>

              {/* Locked: subscription cards */}
              {isLocked ? (
                <>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                    {localSubs.map((sub, i) => {
                      const subEnd = calcEndDate(sub.startDate, sub.months, sub.weekDays);
                      const today = getTodayStr();
                      const subStatus = today < sub.startDate ? 'pending' : (subEnd && today > subEnd ? 'expired' : 'active');
                      const isHov = hoveredSubId === i;
                      const SC = {
                        active:  { bg: '#f0fdf4', border: '#86efac', badgeColor: '#15803d', badgeBg: '#dcfce7', label: 'Faol' },
                        expired: { bg: '#f8fafc', border: '#cbd5e1', badgeColor: '#475569', badgeBg: '#f1f5f9', label: 'Tugagan' },
                        pending: { bg: '#eff6ff', border: '#93c5fd', badgeColor: '#1d4ed8', badgeBg: '#dbeafe', label: 'Kutilmoqda' },
                      }[subStatus];
                      const dayStr = sub.weekDays?.map(d => weekDaysFull[d]?.slice(0, 2)).join(', ') || '—';

                      return (
                        <div
                          key={sub.id || i}
                          style={{
                            position: 'relative',
                            background: SC.bg,
                            border: `1.5px solid ${SC.border}`,
                            borderRadius: 12,
                            padding: '10px 12px',
                            flex: '1 1 110px',
                            minWidth: 100,
                            maxWidth: isHov ? 180 : 150,
                            cursor: 'default',
                            transition: 'all 0.18s ease',
                            transform: isHov ? 'scale(1.04)' : 'scale(1)',
                            boxShadow: isHov ? '0 6px 20px rgba(0,0,0,0.13)' : '0 1px 3px rgba(0,0,0,0.06)',
                            zIndex: isHov ? 3 : 1,
                          }}
                          onMouseEnter={() => setHoveredSubId(i)}
                          onMouseLeave={() => setHoveredSubId(null)}
                        >
                          {/* Trash button on hover */}
                          {isHov && (
                            <button
                              type="button"
                              onClick={() => {
                                if (localSubs.length <= 1) return toast("Oxirgi obunan o'chirib bo'lmaydi!", 'error');
                                if (window.confirm(`Obuna ${i + 1} o'chirilsinmi?`)) {
                                  setLocalSubs(prev => prev.filter((_, idx) => idx !== i));
                                }
                              }}
                              style={{ position: 'absolute', top: 8, right: 8, background: '#fee2e2', border: 'none', borderRadius: 6, padding: '3px 5px', cursor: 'pointer', color: '#dc2626', display: 'flex', alignItems: 'center' }}
                            >
                              <Trash2 size={12} />
                            </button>
                          )}

                          {/* Header */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>#{i + 1}</span>
                            <span style={{ fontSize: 11, fontWeight: 700, color: SC.badgeColor, background: SC.badgeBg, padding: '2px 8px', borderRadius: 20 }}>
                              {SC.label}
                            </span>
                          </div>

                          {/* Dates */}
                          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
                            {sub.startDate}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>
                            → {subEnd}
                          </div>

                          {/* Details */}
                          <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                            <div>{sub.months} oy · {parseInt(sub.months) * 12} sessiya</div>
                            {isHov && (
                              <>
                                <div>{sub.startTime}</div>
                                <div style={{ marginTop: 2, wordBreak: 'break-word' }}>{dayStr}</div>
                              </>
                            )}
                            {!isHov && (
                              <div>{sub.weekDays?.length || 0} kun/hafta</div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* +1 oy panel */}
                  {renewalMode === 'plus1' && (
                    <div style={{ background: plus1Overlaps ? '#fef2f2' : '#eff6ff', border: `1px solid ${plus1Overlaps ? '#fca5a5' : '#93c5fd'}`, borderRadius: 12, padding: '14px 18px', marginTop: 12 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: plus1Overlaps ? '#dc2626' : '#1d4ed8', marginBottom: 10 }}>Yangi obuna (ilgarigi kabi)</div>
                      {plus1Overlaps && (
                        <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 8, padding: '8px 12px', marginBottom: 10, fontSize: 12, color: '#dc2626', fontWeight: 600 }}>
                          ⚠ Bu sana oralig'i ({plus1StartDate} → {plus1EndDate}) mavjud obuna bilan to'qnashmoqda!
                        </div>
                      )}
                      <div className="form-row form-row-2" style={{ marginBottom: 8 }}>
                        <div>
                          <div style={{ fontSize: 11, color: '#1e40af', marginBottom: 2 }}>Boshlanish</div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: '#1d4ed8' }}>{plus1StartDate}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: 11, color: '#1e40af', marginBottom: 2 }}>Tugash</div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: '#1d4ed8' }}>{plus1EndDate || '—'}</div>
                        </div>
                      </div>
                      <div style={{ fontSize: 13, color: '#1e40af', marginBottom: 8 }}>
                        {plus1Months} oy · {parseInt(plus1Months) * 12} sessiya · Hafta kunlari: {(effectiveSub?.weekDays || []).length} ta
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ fontSize: 13, color: '#1e40af' }}>
                          Kunlik: {new Intl.NumberFormat('uz-UZ').format(dailyPrice)} so'm
                        </div>
                        <div style={{ fontSize: 16, fontWeight: 800, color: '#1d4ed8' }}>
                          {new Intl.NumberFormat('uz-UZ').format(plus1Price)} so'm
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Yaratish panel */}
                  {renewalMode === 'create' && (
                    <div style={{ background: renewalOverlaps ? '#fef2f2' : '#f0fdf4', border: `1px solid ${renewalOverlaps ? '#fca5a5' : '#86efac'}`, borderRadius: 12, padding: '14px 18px', marginTop: 12 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: renewalOverlaps ? '#dc2626' : 'var(--primary-dark)', marginBottom: 12 }}>Yangi obuna</div>
                      {renewalOverlaps && (
                        <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 8, padding: '8px 12px', marginBottom: 12, fontSize: 12, color: '#dc2626', fontWeight: 600 }}>
                          ⚠ Bu sana oralig'i ({renewal.startDate} → {renewalEndDate}) mavjud obuna bilan to'qnashmoqda!
                        </div>
                      )}
                      <div className="form-row form-row-2">
                        <div className="form-group">
                          <label className="form-label">Boshlanish sanasi</label>
                          <input type="date" value={renewal.startDate} onChange={e => setR('startDate', e.target.value)} />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Necha oy</label>
                          <select value={renewal.months} onChange={e => setR('months', e.target.value)}>
                            {MONTHS.map(m => <option key={m} value={m}>{m} oy</option>)}
                          </select>
                        </div>
                      </div>
                      <div className="form-row form-row-2">
                        <div className="form-group">
                          <label className="form-label">Tugash sanasi (avtomatik)</label>
                          <input value={renewalEndDate || ''} readOnly style={{ background: '#dcfce7', color: 'var(--primary-dark)' }} />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Mashg'ulot vaqti</label>
                          <div style={{ position: 'relative' }}>
                            <Clock size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                            <select value={renewal.startTime} onChange={e => setR('startTime', e.target.value)} style={{ paddingLeft: 34 }}>
                              {TIME_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                          </div>
                        </div>
                      </div>
                      <div className="form-group" style={{ marginBottom: 8 }}>
                        <label className="form-label">Hafta kunlari *</label>
                        <div className="check-group">
                          {weekDays.map(d => (
                            <label key={d.key} className={`check-pill ${renewal.weekDays.includes(d.key) ? 'active' : ''}`} onClick={e => toggleRenewalDay(e, d.key)}>
                              <input type="checkbox" checked={renewal.weekDays.includes(d.key)} readOnly />
                              {d.label}
                            </label>
                          ))}
                        </div>
                        <div style={{ fontSize: 12, color: renewal.weekDays.length < 3 ? 'var(--danger,#ef4444)' : 'var(--text-muted)', marginTop: 4 }}>
                          Kamida 3 ta kun — tanlangan: {renewal.weekDays.length} ta
                        </div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, flexWrap: 'wrap', gap: 8 }}>
                        <div style={{ fontSize: 13, color: 'var(--primary-dark)' }}>
                          {renewal.months} oy × 12 = {renewalDays} sessiya · {new Intl.NumberFormat('uz-UZ').format(dailyPrice)} so'm/kun
                        </div>
                        <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--primary-dark)' }}>
                          {new Intl.NumberFormat('uz-UZ').format(renewalPrice)} so'm
                        </div>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                /* Editable schedule (pending / new) */
                <>
              <div className="form-row form-row-2">
                <div className="form-group">
                  <label className="form-label">Boshlanish sanasi *</label>
                  <input type="date" value={form.startDate} onChange={e => set('startDate', e.target.value)} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Necha oy *</label>
                  <select value={form.months} onChange={e => set('months', e.target.value)}>
                    {MONTHS.map(m => <option key={m} value={m}>{m} oy</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row form-row-2">
                <div className="form-group">
                  <label className="form-label">Tugash sanasi (avtomatik)</label>
                  <input value={endDate || ''} readOnly style={{ background: '#f8fafc', color: 'var(--text-secondary)' }} />
                </div>
                <div className="form-group">
                  <label className="form-label">Mashg'ulot boshlanish vaqti</label>
                  <div style={{ position: 'relative' }}>
                    <Clock size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <select value={form.startTime} onChange={e => set('startTime', e.target.value)} style={{ paddingLeft: 34 }}>
                      {TIME_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Hafta kunlari *</label>
                <div className="check-group">
                  {weekDays.map(d => (
                    <label key={d.key} className={`check-pill ${form.weekDays.includes(d.key) ? 'active' : ''}`} onClick={e => toggleWeekDay(e, d.key)}>
                      <input type="checkbox" checked={form.weekDays.includes(d.key)} readOnly />
                      {d.label}
                    </label>
                  ))}
                </div>
                <div style={{ fontSize: 12, color: form.weekDays.length < 3 ? 'var(--danger, #ef4444)' : 'var(--text-muted)', marginTop: 6 }}>
                  Kamida 3 ta kun tanlang — tanlangan: {form.weekDays.length} ta
                </div>
              </div>
                </>
              )}
            </div>

            {/* Price preview — only for new/pending */}
            {!isLocked && totalDays > 0 && (
              <div style={{ background: 'var(--primary-light)', border: '1px solid #86efac', borderRadius: 12, padding: '14px 18px', marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <DollarSign size={18} color="var(--primary)" />
                  <span style={{ fontSize: 14, color: 'var(--primary-dark)', fontWeight: 600 }}>
                    Jami: {form.months} oy × 12 kun = {totalDays} sessiya
                  </span>
                </div>
                <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--primary-dark)' }}>
                  {new Intl.NumberFormat('uz-UZ').format(totalPrice)} so'm
                </div>
              </div>
            )}

            {/* Section: Face */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
                <Camera size={15} color="var(--primary)" />
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Yuz orqali tanish</span>
              </div>

              {showCamera ? (
                <FaceCapture
                  onCapture={(descriptor) => { set('faceDescriptor', descriptor); setShowCamera(false); toast('Yuz muvaffaqiyatli olindi!', 'success'); }}
                  onCancel={() => setShowCamera(false)}
                />
              ) : form.faceDescriptor ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 10, padding: '12px 16px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--primary-dark)', fontWeight: 600, fontSize: 14 }}>
                    <Check size={18} color="var(--primary)" /> Yuz ro'yxatga olingan
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowCamera(true)}>
                      <RefreshCw size={14} /> Qayta olish
                    </button>
                    <button type="button" className="btn btn-icon btn-sm" style={{ background: 'var(--danger-light)', color: 'var(--danger)', border: 'none' }} onClick={() => set('faceDescriptor', null)} title="O'chirish">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Kioskda yuz orqali kirish uchun foydalanuvchi yuzini ro'yxatga oling.</span>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowCamera(true)}>
                    <Camera size={15} /> Yuzni ro'yxatga olish
                  </button>
                </div>
              )}
            </div>

            {/* Section: Login */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>🔐 Kirish ma'lumotlari</span>
              </div>
              <div className="form-row form-row-2">
                <div className="form-group">
                  <label className="form-label">Login *</label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      placeholder="login"
                      value={form.login}
                      onChange={e => set('login', e.target.value)}
                      required
                      style={{ flex: 1, fontFamily: 'monospace' }}
                    />
                    <button
                      type="button"
                      title="Qayta yaratish"
                      onClick={() => set('login', generateLogin(form.firstName, form.lastName))}
                      style={{ padding: '0 10px', background: 'var(--bg-secondary, #f1f5f9)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center' }}
                    >
                      <RefreshCw size={14} />
                    </button>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Parol *</label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      type="text"
                      placeholder="parol"
                      value={form.password}
                      onChange={e => set('password', e.target.value)}
                      required
                      style={{ flex: 1, fontFamily: 'monospace' }}
                    />
                    <button
                      type="button"
                      title="Qayta yaratish"
                      onClick={() => set('password', generatePassword())}
                      style={{ padding: '0 10px', background: 'var(--bg-secondary, #f1f5f9)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center' }}
                    >
                      <RefreshCw size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Bekor qilish</button>
            <button type="submit" className="btn btn-primary">
              {isEdit ? 'Saqlash' : "Qo'shish"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
