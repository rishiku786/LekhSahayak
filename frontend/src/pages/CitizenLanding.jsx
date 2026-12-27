import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import VoiceRecorder from '../components/VoiceRecorder';
import ImageUploader from '../components/ImageUploader';
import {
  AlertTriangle,
  MapPin,
  Navigation,
  ArrowRight,
  Mic,
  Pen,
  Camera,
  X,
  ArrowLeft,
  ChevronDown,
  Copy,
  Check,
  FileText,
} from 'lucide-react';
import api from '../utils/api';
import { createIdempotencyTracker, getGuestSubmissionContext } from '../utils/idempotency';
import toast from 'react-hot-toast';
import { useAuth } from '../context/useAuth';
import SketchUnderline from '../components/animations/SketchUnderline';
import SketchCheck from '../components/animations/SketchCheck';

const LOCATION_DATA = {
  Rewari: {
    Rewari: ['Rewari City', 'Beriawas', 'Dharuhera', 'Gokalgarh', 'Khatawali', 'Majra Sheoraj', 'Kanina', 'Gudha'],
    Kosli: ['Kosli', 'Jatusana', 'Guraora', 'Nahar', 'Bhojawas', 'Khori'],
    Bawal: ['Bawal City', 'Asahi', 'Banipur', 'Kasola', 'Bohtwas', 'Shahjahanpur'],
  },
  Gurugram: {
    Gurgaon: ['Sector 14', 'Sector 56', 'Cyber City', 'Sushant Lok', 'DLF Phase 1', 'Sector 29'],
    Pataudi: ['Pataudi City', 'Jatauli', 'Bhora Kalan', 'Haily Mandi'],
    Sohna: ['Sohna City', 'Bhondsi', 'Damdama', 'Raisina'],
    Manesar: ['IMT Manesar', 'Sector 8 Manesar', 'Kasan'],
  },
  Faridabad: {
    Faridabad: ['NIT', 'Ballabgarh', 'Old Faridabad', 'Surajkund', 'Sector 21', 'Sector 16A'],
    Tigaon: ['Tigaon', 'Mohna', 'Dayalpur'],
  },
  Hisar: {
    Hisar: ['Hisar City', 'Sector 14', 'Sector 15', 'Model Town'],
    Hansi: ['Hansi City', 'Umra', 'Sisai'],
    Barwala: ['Barwala City', 'Dhana Kalan'],
  },
  Rohtak: {
    Rohtak: ['Rohtak City', 'Asthal Bohar', 'Kalanaur'],
    Meham: ['Meham', 'Dighal', 'Beri'],
  },
  Karnal: {
    Karnal: ['Karnal City', 'Sector 6', 'NDRI Campus', 'Kunjpura'],
    Nilokheri: ['Nilokheri', 'Indri'],
    Gharaunda: ['Gharaunda', 'Bastli'],
  },
  Panipat: {
    Panipat: ['Panipat City', 'Sector 25', 'Model Town', 'GT Road Area'],
    Samalkha: ['Samalkha', 'Israna'],
  },
  Ambala: {
    'Ambala City': ['Ambala City', 'Ambala Cantt', 'Panjokhra'],
    Barara: ['Barara', 'Naraingarh'],
  },
  Sonipat: {
    Sonipat: ['Sonipat City', 'Kundli', 'Rai', 'Murthal'],
    Ganaur: ['Ganaur', 'Gohana'],
  },
  Jhajjar: {
    Jhajjar: ['Jhajjar City', 'Machhrauli', 'Beri'],
    Bahadurgarh: ['Bahadurgarh City', 'Sector 6', 'Sector 11'],
  },
  Mahendragarh: {
    Mahendragarh: ['Mahendragarh City', 'Ateli', 'Kanina'],
    Narnaul: ['Narnaul City', 'Nangal Chaudhary'],
  },
  Bhiwani: {
    Bhiwani: ['Bhiwani City', 'Loharu', 'Tosham'],
    'Charkhi Dadri': ['Charkhi Dadri', 'Badhra'],
  },
};

function ManualLocationSelector({
  district,
  setDistrict,
  tehsil,
  setTehsil,
  village,
  setVillage,
  colony,
  setColony,
  onConfirm,
  t,
}) {
  return (
    <div className="space-y-2.5 mt-3">
      <select
        value={district}
        onChange={(e) => {
          setDistrict(e.target.value);
          setTehsil('');
          setVillage('');
          setColony('');
        }}
        className="input-paper px-3.5 py-2.5 text-sm"
      >
        <option value="">{t('location.select_district')}</option>
        {Object.keys(LOCATION_DATA).map((d) => (
          <option key={d} value={d}>
            {d}
          </option>
        ))}
      </select>

      {district && (
        <select
          value={tehsil}
          onChange={(e) => {
            setTehsil(e.target.value);
            setVillage('');
            setColony('');
          }}
          className="input-paper px-3.5 py-2.5 text-sm"
        >
          <option value="">{t('location.select_tehsil')}</option>
          {Object.keys(LOCATION_DATA[district]).map((teh) => (
            <option key={teh} value={teh}>
              {teh}
            </option>
          ))}
        </select>
      )}

      {tehsil && (
        <select
          value={village}
          onChange={(e) => setVillage(e.target.value)}
          className="input-paper px-3.5 py-2.5 text-sm"
        >
          <option value="">{t('location.select_village')}</option>
          {LOCATION_DATA[district][tehsil].map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      )}

      {village && (
        <input
          type="text"
          value={colony}
          onChange={(e) => setColony(e.target.value)}
          placeholder={t('location.colony_placeholder')}
          className="input-paper px-3.5 py-2.5 text-sm"
        />
      )}

      {village && (
        <button
          type="button"
          onClick={onConfirm}
          className="w-full py-2.5 rounded-xl bg-[#16805B] hover:bg-[#12684A] text-white font-semibold text-sm transition cursor-pointer"
        >
          {t('location.confirm_location')}
        </button>
      )}
    </div>
  );
}

const CitizenLanding = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('voice');
  const [typedText, setTypedText] = useState('');
  const [images, setImages] = useState([]);
  const [location, setLocation] = useState(null);
  const [isLocating, setIsLocating] = useState(false);
  const [showLocationPopup, setShowLocationPopup] = useState(false);
  const [photoLocationDetecting, setPhotoLocationDetecting] = useState(false);
  const [photoLocationResult, setPhotoLocationResult] = useState(null);
  const [submittedResult, setSubmittedResult] = useState(null);
  const [copiedId, setCopiedId] = useState(false);

  const [district, setDistrict] = useState('');
  const [tehsil, setTehsil] = useState('');
  const [village, setVillage] = useState('');
  const [colony, setColony] = useState('');
  const [showManualAddress, setShowManualAddress] = useState(false);

  const lastDetectedFileRef = useRef(null);
  const idempotencyTrackerRef = useRef(null);
  const submissionInFlightRef = useRef(false);

  useEffect(() => {
    idempotencyTrackerRef.current = createIdempotencyTracker();
  }, []);

  const handlePhotoUpload = useCallback(
    async (newImages) => {
      setImages(newImages);

      if (newImages.length === 0) {
        setPhotoLocationResult(null);
        lastDetectedFileRef.current = null;
        return;
      }

      const firstFile = newImages[0];
      const fileKey = firstFile.name + firstFile.size;
      if (lastDetectedFileRef.current === fileKey) return;
      lastDetectedFileRef.current = fileKey;

      setPhotoLocationDetecting(true);
      setPhotoLocationResult(null);
      try {
        const formData = new FormData();
        formData.append('image', firstFile);
        const res = await api.post('/detect-location', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        if (res.data.found) {
          setPhotoLocationResult(res.data);

          if (res.data.lat && res.data.lng) {
            setLocation((prev) => {
              if (!prev || (prev.lat === 0 && prev.lng === 0) || prev.aiText) {
                return { lat: res.data.lat, lng: res.data.lng };
              }
              return prev;
            });
            toast.success(t('toast.location_from_photo', { address: res.data.address }));
          } else {
            setLocation((prev) => {
              if (!prev) {
                return { lat: 0, lng: 0, aiText: res.data.address };
              }
              return prev;
            });
            toast.success(t('toast.ai_guess', { address: res.data.address }));
          }
        } else {
          setPhotoLocationResult({ found: false });
        }
      } catch (err) {
        console.error('Photo location detection failed:', err);
      } finally {
        setPhotoLocationDetecting(false);
      }
    },
    [t]
  );

  // Redirect staff users AFTER all hooks so React hook rules stay strictly satisfied
  if (user && ['super_admin', 'department_head', 'officer'].includes(user.role)) {
    return <Navigate to="/admin" replace />;
  }

  const captureLocation = () => {
    setIsLocating(true);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
          toast.success(t('toast.location_captured'));
          setIsLocating(false);
          setShowLocationPopup(false);
        },
        () => {
          toast.error(t('toast.location_denied'));
          setIsLocating(false);
        }
      );
    } else {
      toast.error(t('toast.location_unsupported'));
      setIsLocating(false);
    }
  };

  const confirmManualLocation = () => {
    const addrItems = [colony.trim(), village, tehsil, district, 'Haryana'].filter(Boolean);
    setLocation({ lat: 0, lng: 0, aiText: addrItems.join(', ') });
    setShowManualAddress(false);
    setShowLocationPopup(false);
    toast.success(t('location.manual_saved'));
  };

  const submitComplaint = async (text) => {
    if (submissionInFlightRef.current) return;

    const hasText = text && text.trim().length > 0;
    const hasLocation = location || (photoLocationResult && photoLocationResult.address) || hasText;

    if (!hasLocation) {
      setShowLocationPopup(true);
      return;
    }

    if (activeTab === 'photo' && images.length === 0) {
      toast.error(t('voice.err_no_photo'));
      return;
    }

    if (!idempotencyTrackerRef.current) {
      idempotencyTrackerRef.current = createIdempotencyTracker();
    }

    submissionInFlightRef.current = true;
    setIsProcessing(true);
    setError('');
    try {
      const formData = new FormData();
      const normalizedMessage = text && text.trim() ? text.trim() : '';
      formData.append('message', normalizedMessage);

      let latValue = null;
      let lngValue = null;
      let locationTextValue = '';

      if (location && location.lat !== 0 && location.lng !== 0) {
        latValue = location.lat;
        lngValue = location.lng;
        formData.append('lat', latValue);
        formData.append('lng', lngValue);
      } else if (location && location.aiText) {
        locationTextValue = location.aiText;
        formData.append('locationText', locationTextValue);
      } else if (photoLocationResult && photoLocationResult.lat) {
        latValue = photoLocationResult.lat;
        lngValue = photoLocationResult.lng;
        formData.append('lat', latValue);
        formData.append('lng', lngValue);
      } else if (photoLocationResult && photoLocationResult.address) {
        locationTextValue = photoLocationResult.address;
        formData.append('locationText', locationTextValue);
      }

      images.forEach((img) => formData.append('images', img));

      const idempotencyKey = idempotencyTrackerRef.current.getKeyForPayload({
        message: normalizedMessage,
        lat: latValue,
        lng: lngValue,
        locationText: locationTextValue,
        images,
      });

      const headers = {
        'Content-Type': 'multipart/form-data',
        'Idempotency-Key': idempotencyKey,
      };
      if (!user) {
        headers['X-Guest-Submission-Context'] = getGuestSubmissionContext();
      }

      const response = await api.post('/complaint', formData, { headers });

      idempotencyTrackerRef.current.reset();
      const result = response.data;
      if (result.isDuplicate) {
        toast.error(t('toast.duplicate_issue'), { duration: 5000 });
      } else {
        toast.success(t('toast.complaint_filed'));
      }
      setSubmittedResult(result);
    } catch (err) {
      const status = err.response?.status;
      if (status === 400 || (status === 409 && !err.response?.headers?.['retry-after'])) {
        idempotencyTrackerRef.current.reset();
      }
      setError(err.response?.data?.error || err.message || t('toast.submit_fail'));
    } finally {
      submissionInFlightRef.current = false;
      setIsProcessing(false);
    }
  };

  const handleCopyTrackingId = async () => {
    if (!submittedResult?.trackingId || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(submittedResult.trackingId);
      setCopiedId(true);
      toast.success('Tracking ID copied');
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      toast.error('Unable to copy automatically');
    }
  };

  const tabs = [
    { id: 'voice', label: t('voice.tab_voice'), icon: <Mic className="w-4 h-4" /> },
    { id: 'type', label: t('voice.tab_type'), icon: <Pen className="w-4 h-4" /> },
    { id: 'photo', label: t('voice.tab_photo'), icon: <Camera className="w-4 h-4" /> },
  ];

  // Success confirmation card after real backend confirmation
  if (submittedResult) {
    return (
      <div className="min-h-[calc(100vh-4rem)] pt-24 pb-16 px-4 bg-[#FFFCF5] flex items-center justify-center">
        <div className="max-w-lg w-full rounded-3xl bg-white border border-[#D2DAE6] p-8 sm:p-10 shadow-lg text-center space-y-6">
          <div className="flex justify-center">
            <SketchCheck size={64} />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#16805B]">
              {submittedResult.isDuplicate ? 'Existing Issue Linked' : 'Complaint Registered'}
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#102443] font-[var(--font-heading)]">
              Your grievance is logged.
            </h1>
            <p className="mt-2 text-sm text-[#58677C]">
              Save this Tracking ID to check officer updates and live progress at any time.
            </p>
          </div>

          <div className="rounded-2xl bg-[#F8F5EC] border border-[#E3E7EE] p-5 flex items-center justify-between gap-3">
            <div className="text-left">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#58677C]">
                Tracking ID
              </span>
              <p className="text-2xl font-extrabold font-mono text-[#2457E6]">
                {submittedResult.trackingId}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyTrackingId}
              className="btn-secondary px-3.5 py-2 text-xs bg-white"
            >
              {copiedId ? <Check className="w-4 h-4 text-[#16805B]" /> : <Copy className="w-4 h-4" />}
              {copiedId ? 'Copied' : 'Copy ID'}
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => navigate(`/complaint/${submittedResult.trackingId}`)}
              className="btn-primary flex-1 py-3.5 text-sm"
            >
              View Live Timeline
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setSubmittedResult(null);
                setTypedText('');
                setImages([]);
                setLocation(null);
              }}
              className="btn-secondary py-3.5 px-5 text-sm"
            >
              Submit Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] pt-24 pb-16 px-4 sm:px-6 bg-[#FFFCF5]">
      {/* Location Modal Popup */}
      {showLocationPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#102443]/40 backdrop-blur-xs">
          <div className="rounded-3xl bg-white border border-[#D2DAE6] p-7 max-w-sm w-full shadow-lg max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <div className="w-11 h-11 rounded-2xl flex items-center justify-center bg-[#EAF3FF] border border-[#CFE2FF]">
                <MapPin className="w-5 h-5 text-[#2457E6]" />
              </div>
              <button
                type="button"
                onClick={() => setShowLocationPopup(false)}
                aria-label="Close location modal"
                className="p-1 text-[#58677C] hover:text-[#102443] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <h3 className="text-xl font-bold text-[#102443] font-[var(--font-heading)] mb-1.5">
              {t('voice.loc_title')}
            </h3>
            <p className="text-sm text-[#58677C] leading-relaxed mb-5">{t('voice.loc_desc')}</p>

            <button
              type="button"
              onClick={captureLocation}
              disabled={isLocating}
              className="btn-primary w-full py-3 text-sm mb-4"
            >
              {isLocating ? (
                <>
                  <Navigation className="w-4 h-4 animate-spin" /> {t('toast.locating')}
                </>
              ) : (
                <>
                  <MapPin className="w-4 h-4" /> {t('voice.loc_btn')}
                </>
              )}
            </button>

            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-[#E3E7EE]" />
              <span className="mx-3 text-[11px] uppercase font-bold tracking-wider text-[#58677C]">
                {t('location.or_manual')}
              </span>
              <div className="flex-grow border-t border-[#E3E7EE]" />
            </div>

            <ManualLocationSelector
              district={district}
              setDistrict={setDistrict}
              tehsil={tehsil}
              setTehsil={setTehsil}
              village={village}
              setVillage={setVillage}
              colony={colony}
              setColony={setColony}
              onConfirm={confirmManualLocation}
              t={t}
            />

            <button
              type="button"
              onClick={() => setShowLocationPopup(false)}
              className="w-full py-2 mt-4 text-xs font-semibold text-[#58677C] hover:text-[#102443] cursor-pointer"
            >
              {t('voice.loc_later')}
            </button>
          </div>
        </div>
      )}

      <div className="max-w-2xl mx-auto">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#58677C] hover:text-[#2457E6] mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> {t('nav.back_home')}
        </button>

        {/* Friendly Personalized Editorial Header */}
        <div className="text-center mb-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#2457E6]">
            {user?.name ? `Namaste, ${user.name}` : 'Citizen Complaint Desk'}
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-[#102443] font-[var(--font-heading)] tracking-tight">
            {t('app.subtitle')}
            <SketchUnderline color="#FFBC42" strokeWidth={4} className="max-w-[180px] mx-auto -mt-1" />
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#58677C] max-w-lg mx-auto">
            {t('app.description')}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-2xl flex items-center gap-3 bg-[#FDF2F2] border border-[#F5C6C6] text-[#C63737]"
          >
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}

        {/* Main Document Card */}
        <div className="relative rounded-3xl bg-white border border-[#D2DAE6] shadow-lg overflow-hidden">
          {/* Top Document Accent Bar */}
          <div className="flex items-center justify-between px-6 py-3 bg-[#F8F5EC] border-b border-[#E3E7EE] text-xs font-semibold text-[#58677C]">
            <span className="inline-flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#2457E6]" />
              Formal Grievance Draft
            </span>
            <span className="text-[#16805B]">Idempotent Retry Protected</span>
          </div>

          {/* Processing Overlay (Pencil Writing Animation while real API call runs) */}
          {isProcessing && (
            <div
              className="absolute inset-0 z-20 bg-[#FFFCF5]/95 backdrop-blur-xs flex flex-col items-center justify-center p-8 text-center"
              aria-live="assertive"
            >
              <svg viewBox="0 0 120 72" className="w-28 h-20 mb-4" aria-hidden="true">
                <rect x="20" y="10" width="80" height="52" rx="8" fill="#FFFFFF" stroke="#102443" strokeWidth="2.5" />
                <line x1="34" y1="26" x2="84" y2="26" stroke="#2457E6" strokeWidth="3" strokeLinecap="round" className="animate-pulse" />
                <line x1="34" y1="38" x2="72" y2="38" stroke="#D2DAE6" strokeWidth="3" strokeLinecap="round" />
                <line x1="34" y1="50" x2="60" y2="50" stroke="#D2DAE6" strokeWidth="3" strokeLinecap="round" />
                <g transform="translate(76, 16) rotate(25)" className="animate-bounce">
                  <rect x="-3" y="-14" width="6" height="16" rx="1.5" fill="#FFBC42" stroke="#102443" strokeWidth="1.5" />
                  <polygon points="-3,2 3,2 0,8" fill="#102443" />
                </g>
              </svg>
              <p className="text-base font-bold text-[#102443] font-[var(--font-heading)]">
                {t('voice.processing')}
              </p>
              <p className="mt-1 text-xs text-[#58677C]">
                Drafting record & assigning your department tracking ID…
              </p>
            </div>
          )}

          {/* Mode Tabs */}
          <div className="flex border-b border-[#E3E7EE] bg-white">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 flex items-center justify-center gap-2 py-4 text-xs sm:text-sm font-bold border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-[#2457E6] text-[#2457E6] bg-[#EAF3FF]/35'
                      : 'border-transparent text-[#58677C] hover:text-[#102443]'
                  }`}
                >
                  {tab.icon} {tab.label}
                </button>
              );
            })}
          </div>

          <div className="p-6 sm:p-8 flex flex-col items-center">
            {activeTab === 'voice' && (
              <VoiceRecorder onTextCaptured={submitComplaint} isProcessing={isProcessing} />
            )}

            {activeTab === 'type' && (
              <div className="w-full flex flex-col space-y-4">
                <div>
                  <p className="text-sm font-bold text-[#102443] mb-1">
                    {t('voice.describe_problem')}
                  </p>
                  <p className="text-xs text-[#58677C] mb-3">{t('voice.write_hint')}</p>
                  <textarea
                    className="input-paper min-h-[130px] p-4 text-sm sm:text-base leading-relaxed resize-none"
                    placeholder={t('voice.type_placeholder')}
                    value={typedText}
                    onChange={(e) => setTypedText(e.target.value)}
                    disabled={isProcessing}
                    maxLength={1000}
                  />
                  <div className="text-right text-xs text-[#58677C] mt-1">{typedText.length}/1000</div>
                </div>
                <button
                  type="button"
                  onClick={() => submitComplaint(typedText)}
                  disabled={isProcessing || !typedText.trim()}
                  className="btn-primary w-full py-3.5 text-sm disabled:opacity-50"
                >
                  {t('voice.submit')}
                </button>
              </div>
            )}

            {activeTab === 'photo' && (
              <div className="w-full flex flex-col space-y-4">
                <div className="text-center mb-1">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-2 bg-[#EAF3FF] border border-[#CFE2FF]">
                    <Camera className="w-6 h-6 text-[#2457E6]" />
                  </div>
                  <p className="text-sm font-bold text-[#102443]">{t('voice.tab_photo_title')}</p>
                  <p className="text-xs text-[#58677C] mt-1">{t('voice.tab_photo_subtitle')}</p>
                </div>

                <ImageUploader onChange={handlePhotoUpload} maxFiles={3} disabled={isProcessing} />

                {photoLocationDetecting && (
                  <div className="rounded-xl p-3 text-xs font-semibold text-center bg-[#EAF3FF] border border-[#CFE2FF] text-[#2457E6]">
                    {t('voice.loc_detecting')}
                  </div>
                )}

                {photoLocationResult && !photoLocationDetecting && (
                  <div
                    className={`rounded-xl p-3 text-xs sm:text-sm font-medium border ${
                      photoLocationResult.found === false
                        ? 'bg-[#FDF2F2] border-[#F5C6C6] text-[#C63737]'
                        : photoLocationResult.lat
                        ? 'bg-[#DDF5E9] border-[#BCE8D1] text-[#16805B]'
                        : 'bg-[#FFF6DF] border-[#F5DE9F] text-[#9A5B00]'
                    }`}
                  >
                    {photoLocationResult.found === false ? (
                      t('voice.loc_fail')
                    ) : (
                      <>
                        {photoLocationResult.lat
                          ? `GPS Found: ${photoLocationResult.lat}, ${photoLocationResult.lng}`
                          : photoLocationResult.address}
                        {!photoLocationResult.lat && (
                          <span className="block text-xs mt-1 opacity-85">
                            Detected clue ({photoLocationResult.confidence} confidence) — {t('voice.loc_gps_confirm')}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => submitComplaint(typedText)}
                  disabled={isProcessing || images.length === 0}
                  className="btn-primary w-full py-3.5 text-sm disabled:opacity-50"
                >
                  {t('voice.submit')}
                </button>

                <div>
                  <p className="text-xs font-semibold text-[#58677C] mb-1.5">
                    {t('voice.opt_detail_title')}
                  </p>
                  <textarea
                    className="input-paper min-h-[80px] p-3 text-sm resize-none"
                    placeholder={t('voice.opt_detail_hint')}
                    value={typedText}
                    onChange={(e) => setTypedText(e.target.value)}
                    disabled={isProcessing}
                    maxLength={500}
                  />
                </div>
              </div>
            )}

            {/* Shared Location Capture Section */}
            <div className="w-full mt-7 pt-6 border-t border-[#E3E7EE] space-y-4">
              <button
                type="button"
                onClick={captureLocation}
                disabled={isProcessing}
                className={`w-full flex items-center justify-center py-3 px-4 rounded-xl font-semibold text-sm border transition cursor-pointer ${
                  location && (location.lat !== 0 || location.aiText)
                    ? 'bg-[#DDF5E9] border-[#BCE8D1] text-[#16805B]'
                    : 'bg-[#FFF6DF] border-[#F5DE9F] text-[#9A5B00] hover:bg-[#FFEFCA]'
                }`}
              >
                {isLocating ? (
                  <Navigation className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <MapPin className="w-4 h-4 mr-2" />
                )}
                {location && location.aiText
                  ? `Selected: ${location.aiText}`
                  : location
                  ? t('voice.location_added')
                  : t('voice.add_location')}
                {!location && (
                  <span className="ml-2 text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/80 text-[#9A5B00]">
                    {t('voice.mandatory')}
                  </span>
                )}
              </button>

              {!location && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowManualAddress((v) => !v)}
                    className="w-full flex items-center justify-center py-2.5 px-4 rounded-xl font-semibold text-xs sm:text-sm bg-[#F8F5EC] border border-[#E3E7EE] text-[#263449] hover:border-[#B8C4D6] transition gap-2 cursor-pointer"
                  >
                    <ChevronDown className={`w-4 h-4 transition-transform ${showManualAddress ? 'rotate-180' : ''}`} />
                    {t('location.enter_manually')}
                  </button>

                  {showManualAddress && (
                    <ManualLocationSelector
                      district={district}
                      setDistrict={setDistrict}
                      tehsil={tehsil}
                      setTehsil={setTehsil}
                      village={village}
                      setVillage={setVillage}
                      colony={colony}
                      setColony={setColony}
                      onConfirm={confirmManualLocation}
                      t={t}
                    />
                  )}
                </div>
              )}

              {activeTab !== 'photo' && (
                <div className="pt-2">
                  <ImageUploader onChange={handlePhotoUpload} maxFiles={3} disabled={isProcessing} />
                  {photoLocationDetecting && (
                    <div className="mt-3 rounded-xl p-2 text-xs font-medium text-center bg-[#EAF3FF] border border-[#CFE2FF] text-[#2457E6]">
                      {t('voice.loc_detecting')}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8 text-center">
          <Link
            to="/track"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#58677C] hover:text-[#2457E6] group"
          >
            <span>{t('voice.already_filed')}</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CitizenLanding;
