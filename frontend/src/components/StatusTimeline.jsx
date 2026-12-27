import React, { useEffect, useRef } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { gsap } from 'gsap';
import { useReducedMotion } from '../hooks/useReducedMotion';

const StatusTimeline = ({ events = [] }) => {
  const { t } = useTranslation();
  const lineRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const line = lineRef.current;
    if (!line || reducedMotion || !events.length) return undefined;

    const len = line.getTotalLength?.() || 0;
    if (!len) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        line,
        { strokeDasharray: len, strokeDashoffset: len },
        { strokeDashoffset: 0, duration: 0.9, ease: 'power3.out' }
      );
    });

    return () => ctx.revert();
  }, [events.length, reducedMotion]);

  if (!events || events.length === 0) {
    return <p className="text-sm italic text-[#58677C]">{t('timeline.no_events')}</p>;
  }

  return (
    <div className="relative pl-4 space-y-7">
      {/* Progressive SVG vertical connector line */}
      <svg
        className="absolute left-[26px] top-3 bottom-3 w-[3px] h-[calc(100%-24px)] overflow-visible pointer-events-none"
        preserveAspectRatio="none"
        viewBox="0 0 4 100"
        aria-hidden="true"
      >
        <line x1="2" y1="0" x2="2" y2="100" stroke="#E3E7EE" strokeWidth="2.5" />
        <line
          ref={lineRef}
          x1="2"
          y1="0"
          x2="2"
          y2="100"
          stroke="#2457E6"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>

      {events.map((event, index) => {
        const isCurrent = index === events.length - 1;
        const status = event.status;

        let dotColor = '#58677C';
        let borderColor = '#D2DAE6';
        let bgColor = '#FFFFFF';
        if (status === 'Resolved' || status === 'Closed') {
          dotColor = '#16805B';
          borderColor = '#16805B';
          bgColor = '#DDF5E9';
        } else if (status === 'In Progress') {
          dotColor = '#2457E6';
          borderColor = '#2457E6';
          bgColor = '#EAF3FF';
        } else if (status === 'Escalated') {
          dotColor = '#C63737';
          borderColor = '#C63737';
          bgColor = '#FDF2F2';
        } else if (isCurrent) {
          dotColor = '#B45309';
          borderColor = '#FFBC42';
          bgColor = '#FFF6DF';
        }

        return (
          <div key={index} className="relative flex items-start">
            <div
              className="z-10 w-6 h-6 flex items-center justify-center rounded-full shrink-0"
              style={{
                backgroundColor: bgColor,
                border: `2px solid ${borderColor}`,
              }}
            >
              {status === 'Resolved' || String(status).includes('Closed') ? (
                <CheckCircle2 className="w-4 h-4 text-[#16805B]" />
              ) : (
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: dotColor }} />
              )}
            </div>

            <div className="ml-5 flex-grow">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-0.5 mb-1">
                <h4
                  className={`text-sm sm:text-base font-bold ${
                    isCurrent ? 'text-[#102443]' : 'text-[#263449]'
                  }`}
                >
                  {t(`dynamic.status.${event.status}`, { defaultValue: event.status })}
                </h4>
                <span className="text-xs font-mono font-medium text-[#58677C]">
                  {new Date(event.timestamp).toLocaleString([], {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  })}
                </span>
              </div>

              {event.note && (
                <p className="text-sm mt-1 pl-3 border-l-2 border-[#E3E7EE] text-[#263449]">
                  {t(`dynamic.timeline.${event.note}`, { defaultValue: event.note })}
                </p>
              )}

              {event.actor && (
                <p className="text-xs font-medium mt-1.5 text-[#58677C]">
                  {t('timeline.updated_by')}{' '}
                  {t(`dynamic.timeline.${event.actor}`, { defaultValue: event.actor })}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default StatusTimeline;
