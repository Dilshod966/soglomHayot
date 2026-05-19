import { CheckCircle, XCircle, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Toast() {
  const { toasts } = useApp();
  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`toast toast-${t.type}`}>
          {t.type === 'success' && <CheckCircle size={16} color="#4ade80" />}
          {t.type === 'error' && <XCircle size={16} color="#f87171" />}
          {t.type === 'info' && <Info size={16} color="#60a5fa" />}
          {t.message}
        </div>
      ))}
    </div>
  );
}
