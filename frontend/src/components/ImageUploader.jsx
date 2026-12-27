import React, { useState, useRef, useEffect } from 'react';
import { Camera, X, Image as ImageIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const ImageUploader = ({ onChange, maxFiles = 3, disabled = false }) => {
  const { t } = useTranslation();
  const [previews, setPreviews] = useState([]);
  const fileInputRef = useRef(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    onChangeRef.current(previews.map((p) => p.file));
  }, [previews]);

  const handleFiles = (files) => {
    const valid = Array.from(files).filter(
      (f) => f.type.startsWith('image/') && f.size <= 5 * 1024 * 1024
    );
    const remaining = maxFiles - previews.length;
    const toAdd = valid.slice(0, remaining);
    const newPreviews = toAdd.map((file) => ({
      file,
      url: URL.createObjectURL(file),
      name: file.name,
    }));
    setPreviews((prev) => [...prev, ...newPreviews]);
  };

  const removeFile = (index) => {
    setPreviews((prev) => {
      const removed = prev[index];
      if (removed?.url) URL.revokeObjectURL(removed.url);
      return prev.filter((_, i) => i !== index);
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold uppercase tracking-wider text-[#58677C] flex items-center gap-1.5">
          <ImageIcon className="w-3.5 h-3.5 text-[#2457E6]" />
          <span>{t('upload.label')} ({previews.length}/{maxFiles})</span>
        </label>
        {previews.length < maxFiles && !disabled && (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="text-xs px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 bg-[#EAF3FF] text-[#2457E6] border border-[#CFE2FF] hover:bg-[#DCEBFF] transition cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{t('upload.add_photos')}</span>
          </button>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
        disabled={disabled}
      />

      {previews.length > 0 ? (
        <div className="grid grid-cols-3 gap-3">
          {previews.map((p, idx) => (
            <div
              key={p.url}
              className="relative group rounded-xl overflow-hidden aspect-square bg-[#F8F5EC] border border-[#D2DAE6]"
            >
              <img src={p.url} alt={p.name} className="w-full h-full object-cover" />
              {!disabled && (
                <button
                  type="button"
                  onClick={() => removeFile(idx)}
                  aria-label={`Remove ${p.name}`}
                  className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#102443]/85 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => !disabled && fileInputRef.current?.click()}
          className="w-full border-2 border-dashed border-[#D2DAE6] hover:border-[#2457E6] bg-[#FFFCF5] rounded-2xl p-6 text-center transition hover:bg-[#EAF3FF]/40 cursor-pointer disabled:opacity-60"
        >
          <Camera className="w-7 h-7 mx-auto mb-2 text-[#2457E6]" />
          <p className="text-xs font-semibold text-[#102443]">{t('upload.drag_hint')}</p>
          <p className="text-[11px] mt-0.5 text-[#58677C]">{t('upload.max_size')}</p>
        </button>
      )}
    </div>
  );
};

export default ImageUploader;
