import React, { useState } from 'react';
import { Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../utils/api';
import toast from 'react-hot-toast';

const FeedbackForm = ({ trackingId, onSubmitted }) => {
  const { t } = useTranslation();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  const ratingLabels = {
    1: t('feedback.poor'),
    2: t('feedback.fair'),
    3: t('feedback.good'),
    4: t('feedback.very_good'),
    5: t('feedback.excellent'),
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating === 0) return toast.error(t('feedback.rating_required'));

    setLoading(true);
    try {
      await api.put(`/complaint/${trackingId}/feedback`, { rating, comment });
      toast.success(t('feedback.success'));
      onSubmitted();
    } catch {
      toast.error(t('feedback.fail'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-3xl bg-[#F8F5EC] border border-[#D2DAE6] p-6 sm:p-7 mt-6">
      <h3 className="text-lg font-bold text-[#102443] font-[var(--font-heading)] mb-1">
        {t('feedback.title')}
      </h3>
      <p className="text-sm text-[#58677C] mb-5">{t('feedback.subtitle')}</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-2">
          {[1, 2, 3, 4, 5].map((star) => {
            const filled = (hoverRating || rating) >= star;
            return (
              <button
                key={star}
                type="button"
                aria-label={`Rate ${star} stars`}
                className="p-1 transition-transform hover:scale-110 active:scale-95 cursor-pointer"
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                onClick={() => setRating(star)}
              >
                <Star
                  className={`w-7 h-7 ${
                    filled ? 'fill-[#FFBC42] text-[#D99114]' : 'text-[#B8C4D6]'
                  }`}
                />
              </button>
            );
          })}
          <span className="ml-2 text-sm font-semibold text-[#102443]">
            {ratingLabels[hoverRating || rating] || ''}
          </span>
        </div>

        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={t('feedback.comment_placeholder')}
          className="input-paper h-24 p-3.5 text-sm resize-none"
        />

        <button
          type="submit"
          disabled={loading || rating === 0}
          className="btn-primary px-6 py-2.5 text-sm disabled:opacity-50"
        >
          {loading ? t('feedback.submitting') : t('feedback.submit_btn')}
        </button>
      </form>
    </div>
  );
};

export default FeedbackForm;
