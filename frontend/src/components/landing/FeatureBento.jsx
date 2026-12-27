import React, { useRef, useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Mic, Globe2, MapPin, FileText, Clock, BellRing } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import AnimatedHeading from '../animations/AnimatedHeading';
import HandwrittenNote from '../animations/HandwrittenNote';
import SketchHighlight from '../animations/SketchHighlight';
import VoiceIllustration from '../illustrations/VoiceIllustration';
import DocumentIllustration from '../illustrations/DocumentIllustration';
import TrackingIllustration from '../illustrations/TrackingIllustration';

gsap.registerPlugin(ScrollTrigger);

const SUPPORTED_LANGUAGES = [
  'English',
  'हिन्दी',
  'ਪੰਜਾਬੀ',
  'मराठी',
  'বাংলা',
  'தமிழ்',
  'తెలుగు',
  'ગુજરાતી',
];

const FeatureBento = () => {
  const gridRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || !gridRef.current) return undefined;

    const ctx = gsap.context(() => {
      gsap.from('.bento-card', {
        y: 28,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: gridRef.current,
          start: 'top 82%',
          once: true,
        },
      });
    }, gridRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section id="features" className="py-20 lg:py-28 bg-[#F8F5EC] border-y border-[#E3E7EE]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div className="max-w-2xl">
            <HandwrittenNote rotate={-2}>Designed for real streets</HandwrittenNote>
            <AnimatedHeading
              as="h2"
              className="text-section-editorial mt-2"
              lines={[
                <span key="fb1" className="text-[#102443]">Everything needed to</span>,
                <span key="fb2" className="text-[#102443]">
                  turn words into{' '}
                  <SketchHighlight color="rgba(255, 188, 66, 0.36)">
                    <span className="text-[#2457E6]">civic records.</span>
                  </SketchHighlight>
                </span>,
              ]}
            />
          </div>
          <p className="text-sm sm:text-base text-[#58677C] max-w-sm leading-relaxed">
            Built with multilingual accessibility, automatic location detection, and transparent departmental accountability.
          </p>
        </div>

        {/* Asymmetric 6-Card Bento Grid */}
        <div ref={gridRef} className="grid grid-cols-1 md:grid-cols-6 gap-5 lg:gap-6">
          {/* Card 1: Voice Complaint (Large Sky Blue — col-span-4) */}
          <article className="bento-card md:col-span-4 rounded-3xl bg-[#EAF3FF] border border-[#CFE2FF] p-7 sm:p-8 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2457E6] bg-white px-3 py-1 rounded-full border border-[#CFE2FF] mb-3">
                  <Mic className="w-3.5 h-3.5" /> Voice-First Capture
                </span>
                <h3 className="text-2xl font-bold text-[#102443]">
                  Report without typing a single paragraph
                </h3>
                <p className="mt-2 text-sm text-[#263449] max-w-lg leading-relaxed">
                  Speak naturally via browser speech recognition, preview the captured transcript immediately, and edit or switch to typing anytime.
                </p>
              </div>
            </div>
            <VoiceIllustration caption='"Main road ke paas paani bhar gaya hai."' />
          </article>

          {/* Card 2: Multilingual Support (Warm Marigold — col-span-2) */}
          <article className="bento-card md:col-span-2 rounded-3xl bg-[#FFF6DF] border border-[#F5DE9F] p-7 sm:p-8 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#9A5B00] bg-white px-3 py-1 rounded-full border border-[#F5DE9F] mb-3">
                <Globe2 className="w-3.5 h-3.5" /> 8 Languages
              </span>
              <h3 className="text-xl font-bold text-[#102443]">
                Speak in the language you think in
              </h3>
              <p className="mt-2 text-sm text-[#263449] leading-relaxed">
                Interface and AI normalization work across 8 widely spoken Indian languages.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {SUPPORTED_LANGUAGES.map((lang) => (
                <span
                  key={lang}
                  className="px-3 py-1.5 rounded-xl bg-white border border-[#F2DC9F] text-xs font-semibold text-[#102443] shadow-xs"
                >
                  {lang}
                </span>
              ))}
            </div>
          </article>

          {/* Card 3: Smart Location (Mint Green — col-span-3) */}
          <article className="bento-card md:col-span-3 rounded-3xl bg-[#DDF5E9] border border-[#BCE8D1] p-7 sm:p-8 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
            <div className="mb-5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#16805B] bg-white px-3 py-1 rounded-full border border-[#BCE8D1] mb-3">
                <MapPin className="w-3.5 h-3.5" /> Smart Geo-Pinning
              </span>
              <h3 className="text-xl font-bold text-[#102443]">
                GPS, EXIF photo tags & ward landmark detection
              </h3>
              <p className="mt-2 text-sm text-[#263449] leading-relaxed">
                Auto-detect your location with browser GPS, extract coordinates or landmark clues from uploaded photos, or pick a city locality manually.
              </p>
            </div>
            <TrackingIllustration className="max-w-sm" />
          </article>

          {/* Card 4: AI Complaint Processing (Lavender — col-span-3) */}
          <article className="bento-card md:col-span-3 rounded-3xl bg-[#EEE9FF] border border-[#D8CEFF] p-7 sm:p-8 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
            <div className="mb-5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#4C35B5] bg-white px-3 py-1 rounded-full border border-[#D8CEFF] mb-3">
                <FileText className="w-3.5 h-3.5" /> AI Structuring & Routing
              </span>
              <h3 className="text-xl font-bold text-[#102443]">
                Clean categorization, urgency & duplicate checks
              </h3>
              <p className="mt-2 text-sm text-[#263449] leading-relaxed">
                Automatically extracts priority, links nearby duplicate civic filings, and preserves both original text and staff-ready English records.
              </p>
            </div>
            <DocumentIllustration
              badgeLabel="Sanitation • Categorized"
              trackingSample="LS-2026-8410"
              className="max-w-sm"
            />
          </article>

          {/* Card 5: SLA Tracking (Warm Peach — col-span-3) */}
          <article className="bento-card md:col-span-3 rounded-3xl bg-[#FFE4D1] border border-[#F8CCA8] p-7 sm:p-8 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#A84312] bg-white px-3 py-1 rounded-full border border-[#F8CCA8] mb-3">
                <Clock className="w-3.5 h-3.5" /> SLA Deadlines & Escalation
              </span>
              <h3 className="text-xl font-bold text-[#102443]">
                Automated deadline watches on every ticket
              </h3>
              <p className="mt-2 text-sm text-[#263449] leading-relaxed">
                Each priority level receives an explicit SLA window. Unresolved complaints exceeding their deadline are automatically escalated and logged.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-4 bg-white/90 border border-[#F5CCA8] rounded-2xl p-4">
              {/* Hand-drawn clock SVG */}
              <svg viewBox="0 0 56 56" className="w-12 h-12 shrink-0" aria-hidden="true">
                <circle cx="28" cy="28" r="22" fill="#FFF7EE" stroke="#102443" strokeWidth="2.5" />
                <path d="M28 16 V29 L36 34" fill="none" stroke="#2457E6" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="28" cy="28" r="2.5" fill="#FFBC42" />
              </svg>
              <div className="text-xs space-y-1">
                <p className="font-bold text-[#102443]">Status Workflow Verified</p>
                <p className="text-[#58677C]">Pending → In Progress → Escalated / Resolved → Closed</p>
              </div>
            </div>
          </article>

          {/* Card 6: Real-time Updates & Reliability (White — col-span-3) */}
          <article className="bento-card md:col-span-3 rounded-3xl bg-white border border-[#E3E7EE] p-7 sm:p-8 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2457E6] bg-[#EAF3FF] px-3 py-1 rounded-full border border-[#CFE2FF] mb-3">
                <BellRing className="w-3.5 h-3.5" /> Socket.IO & Safe Retries
              </span>
              <h3 className="text-xl font-bold text-[#102443]">
                Live status rooms & idempotent submission
              </h3>
              <p className="mt-2 text-sm text-[#263449] leading-relaxed">
                Public tracking rooms push instant status updates when officers act, while idempotency keys stop slow networks from creating duplicate records.
              </p>
            </div>
            <div className="mt-6 space-y-2.5">
              <div className="flex items-center justify-between rounded-xl bg-[#F8F5EC] border border-[#E3E7EE] px-4 py-2.5 text-xs">
                <span className="font-semibold text-[#102443]">Idempotent retry safety</span>
                <span className="font-bold text-[#16805B] bg-[#DDF5E9] px-2.5 py-0.5 rounded-full">1 Key = 1 Record</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-[#EAF3FF]/70 border border-[#CFE2FF] px-4 py-2.5 text-xs">
                <span className="font-semibold text-[#102443]">Official audit trail & PDF export</span>
                <span className="font-bold text-[#2457E6]">Verified</span>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};

export default FeatureBento;
