// Foydalanuvchi avatari: rasm bo'lsa rasmni, bo'lmasa bosh harflarni ko'rsatadi.
export default function Avatar({ user, size = 38, bg, color, fontSize, style }) {
  const initials = `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase();
  const base = { width: size, height: size, fontSize: fontSize ?? Math.round(size * 0.37), ...style };

  if (user?.photo) {
    return (
      <div className="avatar" style={{ ...base, overflow: 'hidden', padding: 0 }}>
        <img src={user.photo} alt={user.name || ''} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
    );
  }
  return <div className="avatar" style={{ ...base, background: bg, color }}>{initials}</div>;
}
