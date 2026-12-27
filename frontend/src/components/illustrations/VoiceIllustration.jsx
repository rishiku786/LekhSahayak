import React from 'react';

/**
 * Editorial SVG illustration of a microphone emitting sound waves
 * and a spoken Hindi/Hinglish civic speech bubble.
 */
const VoiceIllustration = ({
  active = false,
  caption = '"Meri gali ki street light kharab hai."',
  className = '',
}) => {
  const barHeights = [14, 28, 40, 22, 36, 44, 24, 34, 18, 30, 16];

  return (
    <div className={`relative select-none ${className}`} aria-hidden="true">
      {/* Speech Bubble */}
      <div className="mb-4 inline-block rounded-2xl rounded-bl-sm bg-white border border-[#D2DAE6] px-4 py-2.5 shadow-sm">
        <p className="text-xs sm:text-sm font-medium text-[#102443] font-hand tracking-wide">
          {caption}
        </p>
      </div>

      {/* Microphone + Animated Waveform */}
      <div className="flex items-center gap-4">
        <div className="relative flex items-center justify-center w-14 h-14 rounded-2xl bg-[#2457E6] text-white shadow-md">
          {active && (
            <span className="absolute inset-0 rounded-2xl border-2 border-[#2457E6] animate-ping opacity-35" />
          )}
          <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="9" y="2" width="6" height="11" rx="3" fill="#FFBC42" fillOpacity="0.25" />
            <path d="M5 10a7 7 0 0 0 14 0" />
            <line x1="12" y1="17" x2="12" y2="22" />
            <line x1="8" y1="22" x2="16" y2="22" />
          </svg>
        </div>

        {/* Waveform bars */}
        <div className="flex items-center gap-1.5 h-12 px-3 py-2 rounded-xl bg-white/90 border border-[#E3E7EE]">
          {barHeights.map((h, idx) => (
            <span
              key={idx}
              className="w-1.5 rounded-full transition-all duration-300"
              style={{
                height: `${h}px`,
                backgroundColor: idx % 3 === 0 ? '#FFBC42' : '#2457E6',
                opacity: active ? 1 : 0.72,
                animation: active ? `pulse 1.1s ease-in-out ${idx * 0.08}s infinite` : undefined,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default VoiceIllustration;
