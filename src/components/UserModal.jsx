import { useState, useEffect } from 'react';
import { X, User, Calendar, MapPin, Clock, DollarSign, RefreshCw, Plus, Lock } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { regions, weekDays, mahallalar } from '../data/regions';
import { addUser, updateUser, calcEndDate, calcWorkingDays, calcUserTotal, getSettings, getUserStatus, getSubscriptions, getEffectiveSub } from '../utils/storage';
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
  const suffix = Math.floor(Math.random() * 90 + 10);
  const login = (base || 'user') + suffix;
  return login.length >= 8 ? login : login.padEnd(8, suffix.toString());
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

  // Determine status and effective subscription before form init
  const currentStatus = isEdit ? getUserStatus(user) : 'new';
  const isLocked = isEdit && (currentStatus === 'active' || currentStatus === 'expired');
  const effectiveSub = isEdit ? getEffectiveSub(user) : null;

  const initPassword = isEdit ? (user?.password || '') : generatePassword();

  // For pending/new: schedule fields come from effectiveSub (or defaults)
  const initSchedule = (!isLocked && effectiveSub)
    ? { startDate: effectiveSub.startDate, months: effectiveSub.months, weekDays: effectiveSub.weekDays, startTime: effectiveSub.startTime }
    : { startDate: getTodayStr(), months: '1', weekDays: [], startTime: '08:00' };

  const [form, setForm] = useState({
    firstName: '', lastName: '',
    gender: '',
    birthYear: '', birthMonth: '', birthDay: '',
    region: '', district: '', mahalla: '', mahallaCustum: '', phone: '',
    login: '', password: initPassword,
    ...( isEdit ? user : {} ),
    ...initSchedule,
  });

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
    if (!lockedEndDate) return getTodayStr();
    const d = parseDate(lockedEndDate);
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

  const plus1Price = 12 * dailyPrice;
  const renewalDays = parseInt(renewal.months) * 12;
  const renewalPrice = renewalDays * dailyPrice;
  const renewalEndDate = calcEndDate(renewal.startDate, renewal.months, renewal.weekDays);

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
      login: form.login,
      password: form.password,
      role: 'user',
    };

    if (isEdit) {
      const existingSubs = getSubscriptions(user);

      if (isLocked && renewalMode === 'plus1') {
        const updatedSubs = existingSubs.map(s => {
          if (s.id !== effectiveSub.id) return s;
          const newMonths = String(parseInt(s.months) + 1);
          const subBase = s.totalExpected ?? (parseInt(s.months) * 12 * (s.dailyPrice || dailyPrice));
          return { ...s, months: newMonths, totalExpected: subBase + plus1Price };
        });
        updateUser(user.id, { ...personalData, subscriptions: updatedSubs });
        toast("+1 oy uzaytirildi! To'lov alohida qo'shiladi.", 'success');

      } else if (isLocked && renewalMode === 'create') {
        if (!renewal.startDate) return toast('Yangi boshlanish sanasini kiriting!', 'error');
        if (renewal.weekDays.length < 3) return toast('Yangi obuna uchun kamida 3 kun tanlang!', 'error');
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
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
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

              {/* Locked: read-only current schedule */}
              {isLocked ? (
                <>
                  <div className="form-row form-row-2">
                    <div className="form-group">
                      <label className="form-label">Boshlanish sanasi</label>
                      <input value={effectiveSub?.startDate || ''} readOnly style={{ background: '#f8fafc', color: 'var(--text-secondary)' }} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Necha oy</label>
                      <input value={effectiveSub ? `${effectiveSub.months} oy` : ''} readOnly style={{ background: '#f8fafc', color: 'var(--text-secondary)' }} />
                    </div>
                  </div>
                  <div className="form-row form-row-2">
                    <div className="form-group">
                      <label className="form-label">Tugash sanasi</label>
                      <input value={lockedEndDate || ''} readOnly style={{ background: '#f8fafc', color: 'var(--text-secondary)' }} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Mashg'ulot vaqti</label>
                      <input value={effectiveSub?.startTime || ''} readOnly style={{ background: '#f8fafc', color: 'var(--text-secondary)' }} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Hafta kunlari</label>
                    <div className="check-group" style={{ pointerEvents: 'none', opacity: 0.7 }}>
                      {weekDays.map(d => (
                        <label key={d.key} className={`check-pill ${(effectiveSub?.weekDays || []).includes(d.key) ? 'active' : ''}`}>
                          <input type="checkbox" checked={(effectiveSub?.weekDays || []).includes(d.key)} readOnly />
                          {d.label}
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* +1 oy panel */}
                  {renewalMode === 'plus1' && (
                    <div style={{ background: '#eff6ff', border: '1px solid #93c5fd', borderRadius: 12, padding: '14px 18px', marginTop: 12 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#1d4ed8', marginBottom: 8 }}>+1 oy uzaytirish</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                        <div style={{ fontSize: 13, color: '#1e40af' }}>
                          12 sessiya · Kunlik: {new Intl.NumberFormat('uz-UZ').format(dailyPrice)} so'm
                        </div>
                        <div style={{ fontSize: 16, fontWeight: 800, color: '#1d4ed8' }}>
                          {new Intl.NumberFormat('uz-UZ').format(plus1Price)} so'm
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Yaratish panel */}
                  {renewalMode === 'create' && (
                    <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 12, padding: '14px 18px', marginTop: 12 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary-dark)', marginBottom: 12 }}>Yangi obuna</div>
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
