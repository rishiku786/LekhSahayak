import React, { useState, useRef, useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Mic, FileCheck2, MapPin } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import AnimatedHeading from '../animations/AnimatedHeading';
import HandwrittenNote from '../animations/HandwrittenNote';
import SketchUnderline from '../animations/SketchUnderline';
import SketchCheck from '../animations/SketchCheck';
import VoiceIllustration from '../illustrations/VoiceIllustration';
import DocumentIllustration from '../illustrations/DocumentIllustration';
import TrackingIllustration from '../illustrations/TrackingIllustration';

gsap.registerPlugin(ScrollTrigger);

const STEPS = [
  {
    num: '01',
    icon: Mic,
    badge: 'Speak or Type',
    title: 'Share the civic issue in your own words',
    desc: 'Record your voice in Hindi, English, or regional languages using your phone or laptop mic — or simply type a short note and attach up to 3 photos.',
    accent: '#2457E6',
    bg: '#EAF3FF',
    handNote: '"Meri gali ki street light kharab hai."',
  },
  {
    num: '02',
    icon: FileCheck2,
    badge: 'Structured & Routed',
    title: 'LekhSahayak prepares a formal complaint',
    desc: 'AI extracts category, urgency, and location coordinates (or EXIF photo clues), formats a clean departmental record, and assigns a unique tracking ID.',
    accent: '#B45309',
    bg: '#FFF8E1',
    handNote: 'Auto-routed to the right department',
  },
  {
    num: '03',
    icon: MapPin,
    badge: 'Track Transparently',
    title: 'Follow every stage until resolution',
    desc: 'Check status milestones from Pending to In Progress and Resolved, receive live updates via Socket.IO, and submit citizen feedback once closed.',
    accent: '#16805B',
    bg: '#DDF5E9',
    handNote: 'Verified timeline + citizen rating',
  },
];

const HowItWorks = () => {
  const [activeStep, setActiveStep] = useState(0);
  const sectionRef = useRef(null);
  const stepRefs = useRef([]);
  const reducedMotion = useReducedMotion();
  const isDesktop = useMediaQuery('(min-width: 1024px)');

  useEffect(() => {
    if (reducedMotion || !isDesktop || !sectionRef.current) return undefined;

    const ctx = gsap.context(() => {
      stepRefs.current.forEach((el, index) => {
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: 'top 55%',
          end: 'bottom 45%',
          onEnter: () => setActiveStep(index),
          onEnterBack: () => setActiveStep(index),
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion, isDesktop]);

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="relative py-20 lg:py-28 bg-[#FFFCF5]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-2xl mb-14 lg:mb-20">
          <div className="mb-3">
            <HandwrittenNote rotate={-2}>Just 3 simple steps</HandwrittenNote>
          </div>
          <AnimatedHeading
            as="h2"
            className="text-section-editorial"
            lines={[
              <span key="hw1" className="text-[#102443]">From your voice</span>,
              <span key="hw2" className="text-[#2457E6]">
                to meaningful{' '}
                <span className="relative inline-block">
                  action.
                  <SketchUnderline color="#FFBC42" strokeWidth={4.5} scrollTriggered className="-mt-1" />
                </span>
              </span>,
            ]}
          />
          <p className="mt-4 text-base sm:text-lg text-[#58677C] leading-relaxed">
            Built so any citizen — whether typing carefully or speaking aloud in their mother tongue — can file and follow an issue in under a minute.
          </p>
        </div>

        {/* Desktop Scrollytelling Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Sticky Illustrated Stage (Desktop) */}
          <div className="hidden lg:block lg:col-span-6 lg:sticky lg:top-28">
            <div className="relative rounded-3xl bg-white border border-[#E3E7EE] p-8 shadow-md overflow-hidden">
              {/* Top stage header */}
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#E3E7EE]">
                <div className="flex items-center gap-2.5">
                  <span
                    className="inline-flex items-center justify-center w-8 h-8 rounded-xl text-xs font-bold"
                    style={{
                      backgroundColor: STEPS[activeStep].bg,
                      color: STEPS[activeStep].accent,
                    }}
                  >
                    {STEPS[activeStep].num}
                  </span>
                  <span className="text-sm font-bold text-[#102443]">
                    {STEPS[activeStep].badge}
                  </span>
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#58677C] bg-[#F8F5EC] px-2.5 py-1 rounded-full border border-[#E3E7EE]">
                  Illustrative Walkthrough
                </span>
              </div>

              {/* Animated Stage Switcher */}
              <div className="min-h-[290px] flex flex-col justify-center">
                {activeStep === 0 && (
                  <div className="space-y-6 transition-opacity duration-300">
                    <VoiceIllustration active caption={STEPS[0].handNote} />
                    <div className="rounded-2xl bg-[#F8F5EC] border border-[#E3E7EE] p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-[#58677C]">Captured Language</p>
                        <p className="text-sm font-bold text-[#102443]">Hindi / Hinglish Voice Input</p>
                      </div>
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#EAF3FF] text-[#2457E6]">
                        Speech + Text Ready
                      </span>
                    </div>
                  </div>
                )}

                {activeStep === 1 && (
                  <div className="space-y-4 transition-opacity duration-300">
                    <DocumentIllustration
                      badgeLabel="Public Works • Streetlight"
                      trackingSample="LS-2026-DEMO"
                    />
                    <p className="text-xs font-hand text-lg text-[#2457E6] text-right pr-2">
                      ✓ Structured & sent toward department desk
                    </p>
                  </div>
                )}

                {activeStep === 2 && (
                  <div className="space-y-5 transition-opacity duration-300">
                    <TrackingIllustration />
                    <div className="flex items-center gap-3 rounded-2xl bg-[#DDF5E9]/70 border border-[#16805B]/20 px-4 py-3">
                      <SketchCheck size={36} scrollTriggered={false} />
                      <div>
                        <p className="text-xs font-bold text-[#16805B] uppercase tracking-wider">
                          Sample Milestone Reached
                        </p>
                        <p className="text-sm font-semibold text-[#102443]">
                          Officer assigned → Work completed → Feedback recorded
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Step selector dots at bottom of stage */}
              <div className="mt-6 pt-4 border-t border-[#E3E7EE] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {STEPS.map((s, idx) => (
                    <button
                      key={s.num}
                      type="button"
                      onClick={() => setActiveStep(idx)}
                      className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                        activeStep === idx ? 'w-8 bg-[#2457E6]' : 'w-2.5 bg-[#D2DAE6] hover:bg-[#B8C4D6]'
                      }`}
                      aria-label={`Preview step ${s.num}: ${s.badge}`}
                    />
                  ))}
                </div>
                <span className="text-xs text-[#58677C] font-medium">
                  Step {activeStep + 1} of 3
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Scrollable Steps (Desktop) / Stacked Cards (Mobile) */}
          <div className="lg:col-span-6 relative">
            {/* Vertical progress guide on desktop */}
            <div className="hidden lg:block absolute left-5 top-8 bottom-8 w-[2px] bg-[#E3E7EE]" aria-hidden="true">
              <div
                className="w-full bg-[#2457E6] transition-all duration-500"
                style={{ height: `${((activeStep + 1) / STEPS.length) * 100}%` }}
              />
            </div>

            <div className="space-y-8 lg:space-y-24">
              {STEPS.map((step, index) => {
                const Icon = step.icon;
                const isActive = !isDesktop || activeStep === index;

                return (
                  <div
                    key={step.num}
                    ref={(el) => {
                      stepRefs.current[index] = el;
                    }}
                    onClick={() => setActiveStep(index)}
                    className={`relative lg:pl-14 transition-opacity duration-300 cursor-pointer ${
                      isActive ? 'opacity-100' : 'opacity-45 hover:opacity-80'
                    }`}
                  >
                    {/* Step node circle on desktop line */}
                    <div
                      className={`hidden lg:flex absolute left-0 top-1 w-10 h-10 rounded-full items-center justify-center border-2 text-xs font-bold transition-colors ${
                        activeStep === index
                          ? 'bg-[#2457E6] text-white border-[#2457E6] shadow-md'
                          : 'bg-white text-[#58677C] border-[#D2DAE6]'
                      }`}
                    >
                      {step.num}
                    </div>

                    <div className="rounded-3xl bg-white border border-[#E3E7EE] p-6 sm:p-8 shadow-sm">
                      <div className="flex items-center gap-3 mb-4">
                        <span
                          className="inline-flex items-center justify-center w-10 h-10 rounded-xl"
                          style={{ backgroundColor: step.bg, color: step.accent }}
                        >
                          <Icon className="w-5 h-5" />
                        </span>
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-[#58677C]">
                            Step {step.num} — {step.badge}
                          </span>
                          <h3 className="text-xl sm:text-2xl font-bold text-[#102443] leading-snug">
                            {step.title}
                          </h3>
                        </div>
                      </div>

                      <p className="text-sm sm:text-base text-[#58677C] leading-relaxed">
                        {step.desc}
                      </p>

                      {/* Mobile-only inline visual so mobile users see every illustration without sticky traps */}
                      <div className="mt-6 lg:hidden pt-5 border-t border-[#E3E7EE]">
                        {index === 0 && <VoiceIllustration caption={step.handNote} />}
                        {index === 1 && (
                          <DocumentIllustration
                            badgeLabel="Public Works • Streetlight"
                            trackingSample="LS-2026-DEMO"
                          />
                        )}
                        {index === 2 && <TrackingIllustration />}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
