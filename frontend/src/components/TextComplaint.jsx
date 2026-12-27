import React, { useState } from 'react';
import { Send, Loader2, PenLine, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const EXAMPLE_PROMPTS = [
  'input.example_1',
  'input.example_2',
  'input.example_3',
  'input.example_4',
];

const TextComplaint = ({ onTextCaptured, isProcessing }) => {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const charLimit = 1000;

  const handleSubmit = () => {
    const trimmed = text.trim();
    if (trimmed.length < 10) return;
    onTextCaptured(trimmed);
  };

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="w-full flex flex-col space-y-5">
      {/* Header */}
      <div className="flex items-center space-x-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#EAF3FF] border border-[#CFE2FF]">
          <PenLine className="w-5 h-5 text-[#2457E6]" />
        </div>
        <div>
          <h3 className="text-base font-bold text-[#102443]">{t('input.text_heading')}</h3>
          <p className="text-xs text-[#58677C]">{t('input.text_subheading')}</p>
        </div>
      </div>

      {/* Textarea */}
      <div className="relative">
        <textarea
          className="input-paper min-h-[160px] text-base p-4 pr-10 resize-none leading-relaxed"
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, charLimit))}
          onKeyDown={handleKeyDown}
          placeholder={t('input.text_placeholder')}
          disabled={isProcessing}
        />
        {text && !isProcessing && (
          <button
            type="button"
            onClick={() => setText('')}
            aria-label="Clear complaint text"
            className="absolute top-3 right-3 w-7 h-7 rounded-full flex items-center justify-center bg-[#F8F5EC] text-[#58677C] hover:text-[#102443] border border-[#E3E7EE] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        <div
          className={`mt-1.5 text-right text-xs font-medium ${
            text.length > charLimit * 0.9 ? 'text-[#B45309]' : 'text-[#58677C]'
          }`}
        >
          {text.length}/{charLimit}
        </div>
      </div>

      {/* Example prompts */}
      {!text && (
        <div>
          <p className="text-xs font-bold uppercase tracking-wider mb-2 text-[#58677C]">
            {t('input.examples_label')}
          </p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_PROMPTS.map((ex, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setText(t(ex))}
                disabled={isProcessing}
                className="text-xs px-3 py-2 rounded-xl font-medium transition-all text-left bg-[#F8F5EC] text-[#263449] border border-[#E3E7EE] hover:bg-[#EAF3FF] hover:border-[#CFE2FF] hover:text-[#2457E6] cursor-pointer"
              >
                {t(ex)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Submit button */}
      <button
        type="button"
        onClick={handleSubmit}
        disabled={isProcessing || text.trim().length < 10}
        className="btn-primary w-full py-3.5 text-sm disabled:opacity-50"
      >
        {isProcessing ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{t('voice.processing')}</span>
          </>
        ) : (
          <>
            <Send className="w-4 h-4" />
            <span>{t('input.submit_text_btn')}</span>
          </>
        )}
      </button>
    </div>
  );
};

export default TextComplaint;
