import React, { useState } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { Mic, Search, Building2, CheckCircle2, MapPin } from 'lucide-react';
import AnimatedHeading from '../animations/AnimatedHeading';
import HandwrittenNote from '../animations/HandwrittenNote';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const PREVIEW_TABS = [
  {
    id: 'submit',
    label: '1. Voice & Photo Submission',
    icon: Mic,
    eyebrow: 'Synthetic Demo Preview • Citizen Submission',
    title: 'Capture speech, location & up to 3 photos safely',
    sample: {
      inputText: 'Sector 14 market ke paas streetlight pichle 4 din se band hai.',
      language: 'Hindi / Hinglish',
      location: 'Sector 14, Gurugram (28.4744, 77.0410)',
      idempotency: 'Idempotency-Key attached • Retry-safe',
    },
  },
  {
    id: 'track',
    label: '2. Citizen Tracking Timeline',
    icon: Search,
    eyebrow: 'Synthetic Demo Preview • Public Status Lookup',
    title: 'Clear milestone progression using Tracking ID',
    sample: {
      trackingId: 'LS-DEMO-2026',
      status: 'In Progress',
      department: 'Public Works / Streetlights',
      steps: [
        { label: 'Submitted by Citizen', time: 'Demo Day 1, 09:15' },
        { label: 'Verified & Assigned to Officer', time: 'Demo Day 1, 10:02' },
        { label: 'Field Inspection Scheduled', time: 'Demo Day 1, 14:30' },
      ],
    },
  },
  {
    id: 'desk',
    label: '3. Departmental Oversight',
    icon: Building2,
    eyebrow: 'Synthetic Demo Preview • Officer Queue',
    title: 'Structured triage with SLA deadlines and audit logs',
    sample: {
      priority: 'High',
      slaTarget: '48h Standard Window',
      auditCount: '3 Verified Audit Entries',
      exportNote: 'PDF Summary & CSV Reporting Ready',
    },
  },
];

const ProductPreview = () => {
  const [activeId, setActiveId] = useState('submit');
  const reducedMotion = useReducedMotion();
  const current = PREVIEW_TABS.find((t) => t.id === activeId) || PREVIEW_TABS[0];

  return (
    <section className="py-20 lg:py-28 bg-[#F8F5EC] border-y border-[#E3E7EE]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <HandwrittenNote rotate={-1.5}>Interactive Walkthrough</HandwrittenNote>
            <AnimatedHeading
              as="h2"
              className="text-section-editorial mt-2"
              lines={[
                <span key="pp1" className="text-[#102443]">Inside the workspace.</span>,
              ]}
            />
          </div>
          <p className="text-xs sm:text-sm font-medium text-[#58677C] bg-white px-3.5 py-2 rounded-full border border-[#E3E7EE]">
            Demonstration preview using synthetic sample data
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex flex-wrap gap-2.5 mb-6" role="tablist" aria-label="Application preview screens">
          {PREVIEW_TABS.map((tab) => {
            const Icon = tab.icon;
            const selected = tab.id === activeId;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveId(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold transition-all cursor-pointer ${
                  selected
                    ? 'bg-[#2457E6] text-white shadow-sm'
                    : 'bg-white text-[#263449] border border-[#E3E7EE] hover:border-[#B8C4D6]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Browser Frame Mockup */}
        <div className="rounded-3xl bg-white border border-[#D2DAE6] shadow-lg overflow-hidden">
          {/* Top Chrome Bar */}
          <div className="flex items-center justify-between px-5 py-3.5 bg-[#F8F5EC] border-b border-[#E3E7EE]">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#E87A6F]" />
              <span className="w-3 h-3 rounded-full bg-[#FFBC42]" />
              <span className="w-3 h-3 rounded-full bg-[#4BB586]" />
            </div>
            <div className="px-4 py-1 rounded-full bg-white border border-[#E3E7EE] text-xs font-mono text-[#58677C]">
              lekhsahayak.app / {activeId === 'submit' ? 'complaint-form' : activeId === 'track' ? 'track' : 'admin'}
            </div>
            <span className="text-[11px] font-semibold text-[#58677C] hidden sm:inline">
              Demo Preview
            </span>
          </div>

          <div className="p-6 sm:p-10">
            <AnimatePresence mode="wait">
              <Motion.div
                key={current.id}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -10 }}
                transition={{ duration: 0.28 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
              >
                <div className="lg:col-span-5 space-y-3">
                  <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#2457E6]">
                    {current.eyebrow}
                  </span>
                  <h3 className="text-2xl font-bold text-[#102443] leading-snug">
                    {current.title}
                  </h3>
                  <p className="text-sm text-[#58677C] leading-relaxed">
                    {current.id === 'submit' &&
                      'Citizens can record voice notes or type in regional languages, detect coordinates automatically, and safely retry without duplicate submissions.'}
                    {current.id === 'track' &&
                      'Public lookups show sanitized progress milestones, assigned department, and resolution updates using only the complaint Tracking ID.'}
                    {current.id === 'desk' &&
                      'Staff dashboards provide filtered triage queues, internal notes, priority overrides, SLA monitoring, and PDF/CSV exports.'}
                  </p>
                </div>

                <div className="lg:col-span-7">
                  {current.id === 'submit' && (
                    <div className="rounded-2xl bg-[#FFFCF5] border border-[#E3E7EE] p-6 space-y-4">
                      <div className="flex items-center justify-between text-xs font-semibold text-[#58677C]">
                        <span>Language: {current.sample.language}</span>
                        <span className="text-[#16805B] bg-[#DDF5E9] px-2.5 py-0.5 rounded-full">
                          {current.sample.idempotency}
                        </span>
                      </div>
                      <div className="rounded-xl bg-white border border-[#D2DAE6] p-4 text-sm text-[#102443] font-medium">
                        &ldquo;{current.sample.inputText}&rdquo;
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#263449]">
                        <MapPin className="w-4 h-4 text-[#2457E6]" />
                        <span>{current.sample.location}</span>
                      </div>
                    </div>
                  )}

                  {current.id === 'track' && (
                    <div className="rounded-2xl bg-[#FFFCF5] border border-[#E3E7EE] p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E3E7EE]">
                        <div>
                          <span className="text-xs text-[#58677C]">Sample Tracking ID</span>
                          <p className="text-base font-bold font-mono text-[#102443]">
                            {current.sample.trackingId}
                          </p>
                        </div>
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EAF3FF] text-[#2457E6]">
                          {current.sample.status}
                        </span>
                      </div>
                      <div className="space-y-3">
                        {current.sample.steps.map((s) => (
                          <div key={s.label} className="flex items-center justify-between text-sm">
                            <span className="flex items-center gap-2 font-medium text-[#102443]">
                              <CheckCircle2 className="w-4 h-4 text-[#16805B]" />
                              {s.label}
                            </span>
                            <span className="text-xs text-[#58677C]">{s.time}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {current.id === 'desk' && (
                    <div className="rounded-2xl bg-[#FFFCF5] border border-[#E3E7EE] p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="rounded-xl bg-white border border-[#E3E7EE] p-4">
                        <p className="text-xs text-[#58677C]">Sample Priority</p>
                        <p className="text-lg font-bold text-[#B45309] mt-1">{current.sample.priority}</p>
                      </div>
                      <div className="rounded-xl bg-white border border-[#E3E7EE] p-4">
                        <p className="text-xs text-[#58677C]">SLA Policy</p>
                        <p className="text-lg font-bold text-[#102443] mt-1">{current.sample.slaTarget}</p>
                      </div>
                      <div className="rounded-xl bg-white border border-[#E3E7EE] p-4">
                        <p className="text-xs text-[#58677C]">Compliance</p>
                        <p className="text-sm font-bold text-[#16805B] mt-1">{current.sample.auditCount}</p>
                      </div>
                      <div className="rounded-xl bg-white border border-[#E3E7EE] p-4">
                        <p className="text-xs text-[#58677C]">Reporting</p>
                        <p className="text-sm font-bold text-[#2457E6] mt-1">{current.sample.exportNote}</p>
                      </div>
                    </div>
                  )}
                </div>
              </Motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProductPreview;
