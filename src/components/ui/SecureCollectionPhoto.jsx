import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';

export default function SecureCollectionPhoto({
  complaintId,
  photo,
  alt,
  className = '',
}) {
  const { token } = useAuth();
  const [src, setSrc] = useState('');
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl = '';

    async function loadPhoto() {
      setLoading(true);
      setFailed(false);
      setSrc('');
      if (!token || !complaintId || !photo?._id) {
        setLoading(false);
        setFailed(true);
        return;
      }

      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      try {
        const response = await fetch(
          `${API_BASE_URL}/complaints/${encodeURIComponent(complaintId)}/collection-photos/${encodeURIComponent(photo._id)}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!response.ok) throw new Error('Collection photo unavailable');
        const blob = await response.blob();
        objectUrl = URL.createObjectURL(blob);
        if (active) setSrc(objectUrl);
      } catch {
        if (active) setFailed(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPhoto();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [complaintId, photo?._id, token]);

  if (loading) {
    return <div className={`flex items-center justify-center bg-slate-100 text-xs text-slate-500 ${className}`}>Loading photo...</div>;
  }
  if (failed || !src) {
    return <div className={`flex items-center justify-center bg-slate-100 text-xs text-slate-500 ${className}`}>Photo unavailable</div>;
  }
  return <img src={src} alt={alt} className={className} />;
}
