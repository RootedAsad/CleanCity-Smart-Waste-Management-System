import { useEffect, useRef, useState } from 'react';
import { ImagePlus, MapPin, Send, X } from 'lucide-react';
import { Input, Select, Textarea } from '../ui/Fields.jsx';
import Button from '../ui/Button.jsx';
import { Alert, Spinner } from '../ui/Feedback.jsx';
import { WASTE_TYPES } from '../../data/demoData.js';
import { validateReport } from '../../utils/validators.js';
import { attachComplaintImage, reverseGeocodeLocation, submitComplaint } from '../../services/api.js';
import { formatNominatimAddress } from '../../utils/location.js';
import { useAuth } from '../../context/AuthContext.jsx';

const empty = { title: '', type: '', description: '', address: '', longitude: '', latitude: '' };

export default function ReportWasteForm() {
  const [v, setV] = useState(empty);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [imageError, setImageError] = useState('');
  const [locationStatus, setLocationStatus] = useState('idle');
  const [locationMessage, setLocationMessage] = useState('');
  const [addressStatus, setAddressStatus] = useState('idle');
  const [addressMessage, setAddressMessage] = useState('');
  const [detectedAddress, setDetectedAddress] = useState('');
  const fileInputRef = useRef(null);
  const locationRequestIdRef = useRef(0);
  const addressEditVersionRef = useRef(0);
  const { token } = useAuth();
  const set = (k) => (e) => {
    setV((s) => ({ ...s, [k]: e.target.value }));
    if (k === 'longitude' || k === 'latitude') {
      locationRequestIdRef.current += 1;
      setLocationStatus('idle');
      setLocationMessage('');
      setAddressStatus('idle');
      setAddressMessage('');
      setDetectedAddress('');
    } else if (k === 'address') {
      addressEditVersionRef.current += 1;
      setDetectedAddress('');
      if (addressStatus !== 'loading') {
        setAddressStatus('idle');
        setAddressMessage('');
      }
    }
  };

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function clearSelectedImage() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedImage(null);
    setPreviewUrl('');
    setImageError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function handleImageChange(e) {
    const file = e.target.files?.[0];
    setImageError('');

    if (!file) {
      clearSelectedImage();
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      clearSelectedImage();
      setImageError('Choose a JPEG, PNG or WEBP image.');
      return;
    }

    if (file.size === 0) {
      clearSelectedImage();
      setImageError('The selected file is empty. Choose another image.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      clearSelectedImage();
      setImageError('The image must be 5 MB or smaller.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedImage(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function detectAddress(latitude, longitude, requestId, addressEditVersion) {
    setAddressStatus('loading');
    setAddressMessage('');
    setDetectedAddress('');

    try {
      const response = await reverseGeocodeLocation(latitude, longitude, token);
      if (requestId !== locationRequestIdRef.current) return;

      const address = formatNominatimAddress(response.address);
      if (!address) {
        setAddressStatus('error');
        setAddressMessage('No readable address was found for this location. Enter an address manually.');
        return;
      }

      setDetectedAddress(address);
      if (addressEditVersion === addressEditVersionRef.current) {
        setV((current) => ({ ...current, address }));
        setErrors((current) => {
          const remaining = { ...current };
          delete remaining.address;
          return remaining;
        });
        setAddressMessage('The detected address was added to the address field.');
      } else {
        setAddressMessage('An address was detected, but your manual address was kept.');
      }
      setAddressStatus('success');
    } catch (requestError) {
      if (requestId !== locationRequestIdRef.current) return;

      setAddressStatus('error');
      setAddressMessage(
        `${requestError.message || 'The address service is unavailable.'} Enter an address manually.`
      );
    }
  }

  function useCurrentLocation() {
    const addressEditVersion = addressEditVersionRef.current;
    setAddressStatus('idle');
    setAddressMessage('');
    setDetectedAddress('');

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationStatus('error');
      setLocationMessage('This browser does not support GPS location. Enter your coordinates manually.');
      return;
    }

    const requestId = ++locationRequestIdRef.current;
    setLocationStatus('loading');
    setLocationMessage('');

    try {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (requestId !== locationRequestIdRef.current) return;

          setV((current) => ({
            ...current,
            longitude: String(position.coords.longitude),
            latitude: String(position.coords.latitude),
          }));
          setErrors((current) => {
            const { longitude, latitude, ...remaining } = current;
            return remaining;
          });
          setLocationStatus('success');
          setLocationMessage('GPS coordinates captured.');
          detectAddress(
            position.coords.latitude,
            position.coords.longitude,
            requestId,
            addressEditVersion
          );
        },
        (error) => {
          if (requestId !== locationRequestIdRef.current) return;

          setLocationStatus('error');
          if (error.code === 1) {
            setLocationMessage('Location permission was denied. Allow location access in your browser or enter coordinates manually.');
          } else if (error.code === 2) {
            setLocationMessage('Your current location is unavailable. Try again or enter coordinates manually.');
          } else if (error.code === 3) {
            setLocationMessage('The location request timed out. Try again or enter coordinates manually.');
          } else {
            setLocationMessage('Unable to determine your current location. Enter coordinates manually.');
          }
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } catch (requestError) {
      if (requestId === locationRequestIdRef.current) {
        setLocationStatus('error');
        setLocationMessage(
          requestError.message
            ? `Unable to access your location: ${requestError.message}`
            : 'Unable to access your location. Enter coordinates manually.'
        );
      }
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (status === 'loading') return;

    const err = validateReport(v);
    setErrors(err);
    setMessage('');
    if (Object.keys(err).length) {
      setStatus('idle');
      return;
    }
    if (!token) {
      setStatus('failure');
      setMessage('Your session has expired. Please log in again.');
      return;
    }

    locationRequestIdRef.current += 1;
    setLocationStatus('idle');
    setLocationMessage('');
    setAddressStatus('idle');
    setAddressMessage('');
    setDetectedAddress('');
    setStatus('loading');
    try {
      const created = await submitComplaint({
        title: v.title.trim(),
        description: v.description.trim(),
        wasteType: v.type,
        location: {
          address: v.address.trim(),
          type: 'Point',
          coordinates: [Number(v.longitude), Number(v.latitude)],
        },
      }, token);
      if (selectedImage) {
        try {
          await attachComplaintImage(created.complaint._id, selectedImage, token);
        } catch (imageError) {
          setStatus('success');
          setMessage(`The complaint was saved, but the image could not be uploaded: ${imageError.message}`);
          setV(empty);
          clearSelectedImage();
          e.target.reset();
          return;
        }
      }
      setStatus('success');
      setMessage('Your complaint was saved successfully.');
      setV(empty);
      clearSelectedImage();
      e.target.reset();
    } catch (error) {
      setStatus('failure');
      setMessage(error.message || 'Unable to submit your complaint. Please try again.');
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4" aria-label="Report waste">
      {status === 'success' && (
        <Alert type="success" title="Complaint submitted">
          {message}
        </Alert>
      )}
      {status === 'failure' && <Alert type="error" title="Complaint submission failed">{message}</Alert>}
      <Input label="Complaint title" required value={v.title} onChange={set('title')} error={errors.title} placeholder="Briefly summarize the waste issue" />
      <Select label="Waste type" required value={v.type} onChange={set('type')} options={WASTE_TYPES} error={errors.type} />
      <Textarea label="Description" required value={v.description} onChange={set('description')} error={errors.description} placeholder="What kind of waste is it and how much?" />
      <Input label="Address or landmark" required value={v.address} onChange={set('address')} error={errors.address} placeholder="Street, area, nearby landmark" />
      <div className="space-y-2">
        <Button
          type="button"
          icon={locationStatus === 'loading' || addressStatus === 'loading' ? undefined : MapPin}
          disabled={locationStatus === 'loading' || addressStatus === 'loading'}
          onClick={useCurrentLocation}
          className="w-full sm:w-auto"
        >
          {locationStatus === 'loading' ? (
            <Spinner label="Getting current location..." />
          ) : addressStatus === 'loading' ? (
            'Detecting address...'
          ) : 'Use My Current Location'}
        </Button>
        {locationStatus === 'success' && <Alert type="success">{locationMessage}</Alert>}
        {locationStatus === 'error' && <Alert type="error" title="Unable to get location">{locationMessage}</Alert>}
        {addressStatus === 'loading' && (
          <Alert type="info" title="Detecting address">
            <Spinner label="Looking up the address for these coordinates..." />
          </Alert>
        )}
        {addressStatus === 'success' && (
          <Alert type="success" title="Address detected">
            <p>{addressMessage}</p>
            <p className="mt-1 break-words"><span className="font-semibold">Detected address:</span> {detectedAddress}</p>
            <p className="mt-1 text-xs">
              Address data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">OpenStreetMap contributors</a>
            </p>
          </Alert>
        )}
        {addressStatus === 'error' && <Alert type="error" title="Address detection unavailable">{addressMessage}</Alert>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Longitude" type="number" step="any" required value={v.longitude} onChange={set('longitude')} error={errors.longitude} placeholder="73.0479" hint="Longitude: -180 to 180" />
        <Input label="Latitude" type="number" step="any" required value={v.latitude} onChange={set('latitude')} error={errors.latitude} placeholder="31.4504" hint="Latitude: -90 to 90" />
      </div>
      <div>
        <label htmlFor="complaint-image" className="mb-1.5 block text-sm font-medium text-heading">
          Waste image <span className="font-normal text-slate-500">(optional)</span>
        </label>
        <div className="rounded-lg border border-line bg-slate-50 p-3">
          <input
            ref={fileInputRef}
            id="complaint-image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleImageChange}
            aria-invalid={!!imageError}
            aria-describedby={imageError ? 'complaint-image-error' : 'complaint-image-hint'}
            className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-brand file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-brand-dark"
          />
          {imageError ? (
            <p id="complaint-image-error" className="mt-2 text-xs font-medium text-red-600">{imageError}</p>
          ) : (
            <p id="complaint-image-hint" className="mt-2 text-xs text-slate-500">JPEG, PNG or WEBP. Maximum size: 5 MB. Preview only; the image is not uploaded yet.</p>
          )}
        </div>
        {previewUrl && (
          <div className="mt-3 overflow-hidden rounded-lg border border-line bg-surface p-3">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-sm font-semibold text-heading"><ImagePlus className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />Selected image</p>
                <p className="mt-1 truncate text-xs text-slate-500">{selectedImage?.name}</p>
              </div>
              <button type="button" onClick={clearSelectedImage} className="inline-flex shrink-0 items-center gap-1 rounded-md border border-line px-2.5 py-1.5 text-xs font-semibold text-heading hover:bg-slate-50" aria-label="Remove selected image">
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </button>
            </div>
            <img src={previewUrl} alt="Preview of the selected waste complaint" className="mx-auto max-h-72 w-full rounded-md object-contain bg-slate-100" />
          </div>
        )}
      </div>
      <Button type="submit" icon={status === 'loading' ? undefined : Send} disabled={status === 'loading'}>
        {status === 'loading' ? <Spinner label="Submitting..." /> : 'Submit complaint'}
      </Button>
    </form>
  );
}
