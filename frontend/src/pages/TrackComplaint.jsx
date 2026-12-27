import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { Search, Navigation, ArrowRight } from 'lucide-react';
import SketchUnderline from '../components/animations/SketchUnderline';
import EmptyState from '../components/ui/EmptyState';

const TrackComplaint = () => {
  const { t } = useTranslation();
  const [id, setId] = useState('');
  const [loading, setLoading] = useState(false);
  const [lookupError, setLookupError] = useState(null); // null | 'invalid' | 'not-found' | 'network'
  const navigate = useNavigate();

  const handleTrack = async (e) => {
    e.preventDefault();
    const formattedId = id.trim().toUpperCase();
    if (!formattedId) return;

    if (formattedId.length < 4) {
      setLookupError('invalid');
      return;
    }

    setLookupError(null);
    setLoading(true);
    try {
      await api.get(`/complaint/${formattedId}`);
      navigate(`/complaint/${formattedId}`);
    } catch (err) {
      const status = err.response?.status;
      if (status === 404 || status === 400) {
        setLookupError(status === 400 ? 'invalid' : 'not-found');
        toast.error(t('track_page.not_found'));
      } else {
        setLookupError('network');
        toast.error('Unable to reach server right now. Please try again.');
      }
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] pt-24 pb-16 px-4 bg-[#FFFCF5] flex flex-col items-center justify-center">
      <div className="max-w-xl w-full text-center mb-8">
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-5 bg-[#EAF3FF] border border-[#CFE2FF]">
          <Navigation className="w-6 h-6 text-[#2457E6]" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#102443] font-[var(--font-heading)] tracking-tight">
          {t('track_page.title')}
          <SketchUnderline color="#FFBC42" strokeWidth={4} className="max-w-[160px] mx-auto -mt-1" />
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#58677C]">{t('track_page.subtitle')}</p>
      </div>

      <div className="w-full max-w-lg rounded-3xl bg-white border border-[#D2DAE6] p-7 sm:p-9 shadow-lg">
        <form onSubmit={handleTrack} className="space-y-4">
          <label htmlFor="tracking-id-input" className="sr-only">
            {t('track_page.title')}
          </label>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#58677C] pointer-events-none" />
            <input
              id="tracking-id-input"
              type="text"
              value={id}
              onChange={(e) => {
                setId(e.target.value);
                if (lookupError) setLookupError(null);
              }}
              placeholder={t('track_page.placeholder')}
              className="input-paper pl-12 pr-4 py-4 text-lg sm:text-xl tracking-wider uppercase font-mono font-bold"
              maxLength="20"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading || !id.trim()}
            className="btn-primary w-full py-3.5 text-base disabled:opacity-50"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                {t('track_page.searching')}
              </>
            ) : (
              <>
                {t('track_page.track_btn')}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Illustrated Contextual Lookup States */}
        <div className="mt-6 pt-5 border-t border-[#E3E7EE]">
          {lookupError === 'not-found' && (
            <EmptyState
              variant="not-found"
              title="No complaint found for that ID"
              description="Double-check your Tracking ID (for example LS-2026-XXXX or SS-XXXXXX) and try searching again."
            />
          )}
          {lookupError === 'invalid' && (
            <EmptyState
              variant="not-found"
              title="Invalid Tracking ID format"
              description="Please enter the full complaint Tracking ID provided after submission."
            />
          )}
          {lookupError === 'network' && (
            <EmptyState
              variant="error"
              title="Connection issue"
              description="Could not reach the tracking service right now. Please retry in a moment."
            />
          )}
          {!lookupError && (
            <p className="text-xs text-center text-[#58677C]">
              Public tracking shows only non-sensitive status milestones, department routing, and resolution updates.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default TrackComplaint;
