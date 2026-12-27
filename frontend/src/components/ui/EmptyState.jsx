import React from 'react';

const EmptyState = ({ title, description, action, illustration, variant }) => {
  const mode = illustration || variant || 'empty';
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-2xl border border-[#E3E7EE] bg-[#FFFFFF]">
      <svg
        viewBox="0 0 120 100"
        className="w-28 h-24 mb-4"
        fill="none"
        aria-hidden="true"
      >
        <rect x="26" y="16" width="58" height="68" rx="8" fill="#F8F5EC" stroke="#102443" strokeWidth="2.2" />
        <path d="M38 34 H72" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
        <path d="M38 46 H66" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
        <path d="M38 58 H58" stroke="#FFBC42" strokeWidth="3" strokeLinecap="round" />
        {mode === 'not-found' ? (
          <>
            <circle cx="84" cy="64" r="14" fill="#EAF3FF" stroke="#2457E6" strokeWidth="2.4" />
            <path d="M94 74 L104 84" stroke="#102443" strokeWidth="3" strokeLinecap="round" />
          </>
        ) : mode === 'error' ? (
          <>
            <circle cx="84" cy="64" r="14" fill="#FFE4D1" stroke="#C63737" strokeWidth="2.4" />
            <path d="M84 57 V66" stroke="#C63737" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="84" cy="71" r="1.5" fill="#C63737" />
          </>
        ) : (
          <circle cx="84" cy="64" r="14" fill="#DDF5E9" stroke="#16805B" strokeWidth="2.4" />
        )}
      </svg>
      <h3 className="font-heading text-xl font-bold text-[#102443]">{title}</h3>
      {description && (
        <p className="mt-2 text-sm text-[#58677C] max-w-md">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
};

export default EmptyState;
