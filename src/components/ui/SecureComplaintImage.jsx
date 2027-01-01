import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';

export default function SecureComplaintImage({
  complaintId,
  image,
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

    async function loadImage() {
      setLoading(true);
      setFailed(false);
      setSrc('');
      if (!token || !complaintId || !image?._id) {
        setLoading(false);
        setFailed(true);
        return;
      }

      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      try {
        const response = await fetch(
          `${API_BASE_URL}/complaints/${encodeURIComponent(complaintId)}/images/${encodeURIComponent(image._id)}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (!response.ok) throw new Error('Image unavailable');
        const blob = await response.blob();
        objectUrl = URL.createObjectURL(blob);
        if (active) setSrc(objectUrl);
      } catch {
        if (active) setFailed(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadImage();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [complaintId, image?._id, token]);

  if (loading) {
    return <div className={`flex items-center justify-center bg-slate-100 text-xs text-slate-500 ${className}`} aria-label="Loading complaint image">Loading image...</div>;
  }
  if (failed || !src) {
    return <div className={`flex items-center justify-center bg-slate-100 text-xs text-slate-500 ${className}`} role="img" aria-label="Complaint image unavailable">Image unavailable</div>;
  }
  return <img src={src} alt={alt} className={className} />;
}
