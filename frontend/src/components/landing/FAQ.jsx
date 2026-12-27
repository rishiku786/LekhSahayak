import React, { useState } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import AnimatedHeading from '../animations/AnimatedHeading';
import HandwrittenNote from '../animations/HandwrittenNote';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const FAQ_ITEMS = [
  {
    q: 'What is LekhSahayak?',
    a: 'LekhSahayak is an AI-assisted civic complaint management platform designed for Indian citizens. It helps convert voice or typed reports in regional languages into structured records routed to municipal departments.',
  },
  {
    q: 'How do I submit a complaint?',
    a: 'Sign in or register for a citizen account, choose Voice, Type, or Photo tab on the complaint desk, describe the issue, add your location and optional photographs, and submit to receive your unique Tracking ID.',
  },
  {
    q: 'Can I submit a complaint using my voice?',
    a: 'Yes. On supported browsers (Chrome, Edge, Safari), the built-in voice recorder captures speech using Web Speech API and converts it directly into editable text before submission.',
  },
  {
    q: 'Which languages are supported?',
    a: 'LekhSahayak supports 8 languages across its UI and complaint intake: English, Hindi (हिन्दी), Punjabi (ਪੰਜਾਬੀ), Marathi (मराठी), Bengali (বাংলা), Tamil (தமிழ்), Telugu (తెలుగు), and Gujarati (ગુજરાતી).',
  },
  {
    q: 'How can I track my complaint?',
    a: 'Open Track Issue in the top navigation, enter your Tracking ID (for example LS-2026-XXXX), and view live status milestones, assigned department, and resolution updates.',
  },
  {
    q: 'Can I upload photographs?',
    a: 'Yes. You can attach up to 3 photographs as evidence. If the image contains EXIF GPS metadata or visible street signage, the location helper can extract location clues automatically.',
  },
  {
    q: 'What happens after I submit a complaint?',
    a: 'Your report is categorized, checked for nearby duplicates, assigned an SLA target deadline, and queued for the appropriate department. Officers update its status from Pending through In Progress to Resolved and Closed.',
  },
];

const FAQ = () => {
  const [openIndex, setOpenIndex] = useState(0);
  const reducedMotion = useReducedMotion();

  return (
    <section id="faq" className="py-20 lg:py-28 bg-[#FFFCF5]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Sticky Question Mark Sketch Header */}
          <div className="lg:col-span-4 lg:sticky lg:top-28">
            <HandwrittenNote rotate={-2}>Questions answered</HandwrittenNote>
            <AnimatedHeading
              as="h2"
              className="text-section-editorial mt-2"
              lines={[
                <span key="faq-h" className="text-[#102443]">Frequently</span>,
                <span key="faq-h2" className="text-[#2457E6]">asked.</span>,
              ]}
            />
            <p className="mt-4 text-sm text-[#58677C] leading-relaxed">
              Clear answers about filing, languages, photos, and tracking progress.
            </p>

            {/* Illustrated hand-drawn question mark doodle */}
            <svg viewBox="0 0 120 120" className="w-24 h-24 mt-6 hidden lg:block" aria-hidden="true">
              <circle cx="56" cy="56" r="46" fill="#EAF3FF" stroke="#D2DAE6" strokeWidth="1.5" strokeDasharray="5 5" />
              <path
                d="M44 43 C44 31, 68 30, 68 44 C68 53, 55 54, 55 64"
                fill="none"
                stroke="#2457E6"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <circle cx="55" cy="78" r="3.5" fill="#FFBC42" stroke="#102443" strokeWidth="1.5" />
            </svg>
          </div>

          {/* Right Accessible Accordion */}
          <div className="lg:col-span-8 space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIndex === idx;
              const panelId = `faq-panel-${idx}`;
              const btnId = `faq-btn-${idx}`;

              return (
                <div
                  key={item.q}
                  className={`rounded-2xl border transition-colors ${
                    isOpen ? 'bg-white border-[#B8C4D6] shadow-sm' : 'bg-[#F8F5EC]/70 border-[#E3E7EE] hover:bg-white'
                  }`}
                >
                  <h3>
                    <button
                      id={btnId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                      className="w-full flex items-center justify-between gap-4 px-5 sm:px-6 py-4 sm:py-5 text-left cursor-pointer"
                    >
                      <span className="text-base sm:text-lg font-bold text-[#102443]">
                        {item.q}
                      </span>
                      <span
                        className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center border transition-transform duration-300 ${
                          isOpen
                            ? 'bg-[#2457E6] border-[#2457E6] text-white rotate-45'
                            : 'bg-white border-[#D2DAE6] text-[#102443]'
                        }`}
                        aria-hidden="true"
                      >
                        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                          <line x1="8" y1="3" x2="8" y2="13" />
                          <line x1="3" y1="8" x2="13" y2="8" />
                        </svg>
                      </span>
                    </button>
                  </h3>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <Motion.div
                        id={panelId}
                        role="region"
                        aria-labelledby={btnId}
                        initial={reducedMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={reducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: 'easeOut' }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 sm:px-6 pb-5 text-sm sm:text-base text-[#58677C] leading-relaxed border-t border-[#E3E7EE]/70 pt-3">
                          {item.a}
                        </div>
                      </Motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default FAQ;
