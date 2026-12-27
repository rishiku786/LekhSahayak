import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ' },
  { code: 'mr', label: 'मराठी' },
  { code: 'bn', label: 'বাংলা' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'gu', label: 'ગુજરાતી' },
];

const LanguageSwitcher = ({ className = '' }) => {
  const { i18n } = useTranslation();

  const changeLanguage = (e) => {
    const lang = e.target.value;
    i18n.changeLanguage(lang);
    try {
      localStorage.setItem('suno-sarkar-lang', lang);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <label
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E3E7EE] bg-[#FFFFFF] text-[#263449] shadow-xs cursor-pointer hover:border-[#2457E6]/40 transition-colors ${className}`}
    >
      <Globe className="w-4 h-4 text-[#2457E6]" aria-hidden="true" />
      <span className="sr-only">Select language</span>
      <select
        aria-label="Select language"
        value={i18n.language}
        onChange={changeLanguage}
        className="bg-transparent text-xs sm:text-sm font-semibold text-[#102443] focus:outline-none cursor-pointer"
      >
        {LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.label}
          </option>
        ))}
      </select>
    </label>
  );
};

export default LanguageSwitcher;
