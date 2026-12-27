import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import api from '../utils/api';
import { useAuth } from '../context/useAuth';
import { useTranslation } from 'react-i18next';
import StatusTimeline from '../components/StatusTimeline';
import ChatWidget from '../components/ChatWidget';
import FeedbackForm from '../components/FeedbackForm';
import StatusBadge from '../components/ui/StatusBadge';
import EmptyState from '../components/ui/EmptyState';
import { CardSkeleton } from '../components/ui/Skeleton';
import toast from 'react-hot-toast';
import {
  MapPin,
  Building2,
  Clock,
  AlertTriangle,
  FileText,
  Download,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

const ComplaintDetail = () => {
  const { trackingId } = useParams();
  const { hasRole } = useAuth();
  const { t, i18n } = useTranslation();
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);

  const [note, setNote] = useState('');
  const [resolving, setResolving] = useState(false);
  const [proofs, setProofs] = useState(null);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [showMasterCopy, setShowMasterCopy] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const res = await api.get(`/complaint/${trackingId}`);
      setComplaint(res.data);
    } catch {
      toast.error(t('tracker.load_error'));
    } finally {
      setLoading(false);
    }
  }, [trackingId, t]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!trackingId) return undefined;
    const socket = io(SOCKET_URL);
    socket.emit('join_tracking_room', trackingId);
    socket.on('status_updated', (payload) => {
      if (!payload || payload.trackingId === trackingId.toUpperCase()) {
        fetchData();
      }
    });
    return () => {
      socket.disconnect();
    };
  }, [trackingId, fetchData]);

  const handleStatusChange = async (newStatus) => {
    setStatusUpdating(true);
    try {
      await api.put(`/admin/complaint/${complaint._id}`, { status: newStatus });
      toast.success(t('tracker.status_updated', { status: newStatus }));
      fetchData();
    } catch {
      toast.error(t('tracker.status_update_fail'));
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleDownloadPDF = async () => {
    try {
      const response = await api.get(`/reports/pdf/${trackingId}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `complaint-${trackingId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch {
      toast.error(t('tracker.pdf_fail'));
    }
  };

  const submitNote = async () => {
    if (!note.trim()) return;
    try {
      await api.post(`/admin/complaint/${complaint._id}/notes`, { text: note });
      toast.success(t('tracker.note_added'));
      setNote('');
      fetchData();
    } catch {
      toast.error(t('tracker.note_fail'));
    }
  };

  const handleResolve = async (e) => {
    e.preventDefault();
    if (!proofs || proofs.length === 0) {
      return toast.error(t('tracker.resolve_proof_required'));
    }
    setResolving(true);
    try {
      const formData = new FormData();
      Array.from(proofs).forEach((file) => formData.append('proofs', file));
      await api.put(`/admin/complaint/${complaint._id}/resolve`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(t('tracker.resolved_success'));
      fetchData();
    } catch {
      toast.error(t('tracker.resolve_fail'));
    } finally {
      setResolving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto pt-24 pb-16 px-4 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <CardSkeleton />
      </div>
    );
  }

  if (!complaint) {
    return (
      <div className="max-w-2xl mx-auto pt-28 pb-16 px-4">
        <EmptyState
          variant="not-found"
          title={t('tracker.not_found')}
          description="We could not locate a complaint with this Tracking ID."
          action={
            <Link to="/track" className="btn-primary px-5 py-2.5 text-sm">
              Try another ID
            </Link>
          }
        />
      </div>
    );
  }

  const isAdmin = hasRole(['officer', 'department_head', 'super_admin']);
  const isResolved = complaint.status === 'Resolved';

  return (
    <div className="min-h-[calc(100vh-4rem)] pt-24 pb-16 px-4 sm:px-6 bg-[#FFFCF5]">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <Link
              to={isAdmin ? '/admin' : '/track'}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2457E6] hover:underline mb-2"
            >
              <ArrowLeft className="w-4 h-4" />
              {t('tracker.back')}
            </Link>
            <h1 className="text-3xl font-extrabold font-mono tracking-wider text-[#102443]">
              {complaint.trackingId}
            </h1>
            <p className="text-sm font-medium flex items-center gap-1.5 mt-1 text-[#58677C]">
              <Clock className="w-4 h-4" />
              {t('tracker.filed_on')} {new Date(complaint.createdAt).toLocaleDateString()}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {isAdmin && (
              <button
                type="button"
                onClick={handleDownloadPDF}
                className="btn-secondary px-4 py-2 text-sm bg-white"
              >
                <Download className="w-4 h-4 text-[#2457E6]" />
                PDF
              </button>
            )}
            <StatusBadge
              status={complaint.status}
              label={t(`dynamic.status.${complaint.status}`, { defaultValue: complaint.status })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2/3 Column */}
          <div className="lg:col-span-2 space-y-6">
            {complaint.isMassOutage && (
              <div className="p-4 rounded-2xl bg-[#FDF2F2] border border-[#F5C6C6] border-l-4 border-l-[#C63737] flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#C63737] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-[#C63737] font-bold text-xs uppercase tracking-wider">
                    Mass Outage Detected
                  </h4>
                  <p className="text-sm text-[#263449] mt-1">
                    Multiple citizens reported this issue nearby. Priority was automatically escalated to Critical.
                  </p>
                </div>
              </div>
            )}

            <div className="rounded-3xl bg-white border border-[#E3E7EE] p-6 sm:p-8 shadow-sm">
              <h2 className="text-lg font-bold text-[#102443] pb-3 mb-5 border-b border-[#E3E7EE] flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#2457E6]" />
                {t('tracker.complaint_info')}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#58677C] mb-1">
                    {t('tracker.problem_type')}
                  </p>
                  <p className="font-semibold text-[#102443]">
                    {t(`dynamic.problemType.${complaint.problemType}`, {
                      defaultValue: complaint.problemType,
                    })}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#58677C] mb-1">
                    {t('tracker.priority')}
                  </p>
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-semibold ${
                        complaint.priority === 'Critical' ? 'text-[#C63737]' : 'text-[#102443]'
                      }`}
                    >
                      {t(`dynamic.priority.${complaint.priority}`, {
                        defaultValue: complaint.priority,
                      })}
                    </span>
                    {complaint.priorityScore !== undefined && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F8F5EC] border border-[#E3E7EE] text-[#263449]">
                        Score: {complaint.priorityScore}/100
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#58677C] mb-1 flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-[#2457E6]" /> {t('tracker.department')}
                  </p>
                  <p className="font-semibold text-[#102443]">
                    {t(`dynamic.department.${complaint.department}`, {
                      defaultValue: complaint.department,
                    })}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#58677C] mb-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#2457E6]" /> {t('tracker.location')}
                  </p>
                  <p className="font-semibold text-[#102443]">{complaint.location}</p>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-[#FFFCF5] border border-[#E3E7EE] border-l-4 border-l-[#2457E6]">
                <div className="flex justify-between items-center mb-3 gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#2457E6]">
                    {t('tracker.formal_draft')}
                  </p>
                  {i18n.language !== 'en' && complaint.formalTextTranslations?.[i18n.language] && (
                    <button
                      type="button"
                      onClick={() => setShowMasterCopy((v) => !v)}
                      className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-white border border-[#D2DAE6] text-[#102443] hover:border-[#2457E6] cursor-pointer"
                    >
                      {showMasterCopy ? 'Show Translated' : 'View English Master'}
                    </button>
                  )}
                </div>
                <p className="whitespace-pre-wrap leading-relaxed text-sm sm:text-base text-[#263449]">
                  {showMasterCopy
                    ? complaint.formalText
                    : complaint.formalTextTranslations?.[i18n.language] || complaint.formalText}
                </p>
              </div>
            </div>

            {(complaint.images?.length > 0 || complaint.resolutionProof?.length > 0) && (
              <div className="rounded-3xl bg-white border border-[#E3E7EE] p-6 sm:p-8 shadow-sm">
                <h2 className="text-lg font-bold text-[#102443] pb-3 mb-4 border-b border-[#E3E7EE]">
                  {t('tracker.attachments')}
                </h2>

                {complaint.images?.length > 0 && (
                  <div className="mb-4">
                    <p className="text-sm font-semibold text-[#58677C] mb-2">
                      {t('tracker.submitted_images')}:
                    </p>
                    <div className="flex gap-3 overflow-x-auto pb-2">
                      {complaint.images.map((img, idx) => (
                        <a href={img} target="_blank" rel="noreferrer" key={idx}>
                          <img
                            src={img}
                            alt={`Submitted evidence ${idx + 1}`}
                            className="h-24 w-24 object-cover rounded-xl border border-[#D2DAE6] hover:opacity-85 transition"
                          />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {complaint.resolutionProof?.length > 0 && (
                  <div>
                    <p className="text-sm font-semibold text-[#16805B] mb-2 mt-4 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      {t('tracker.resolution_proof')}:
                    </p>
                    <div className="flex gap-3 overflow-x-auto pb-2">
                      {complaint.resolutionProof.map((img, idx) => (
                        <a href={img} target="_blank" rel="noreferrer" key={idx}>
                          <img
                            src={img}
                            alt={`Resolution proof ${idx + 1}`}
                            className="h-32 w-48 object-cover rounded-xl border-2 border-[#16805B]/40 hover:opacity-85 transition"
                          />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {isAdmin && !isResolved && (
              <div className="rounded-3xl bg-white border border-[#E3E7EE] p-6 shadow-sm">
                <h2 className="text-lg font-bold text-[#102443] mb-4">
                  {t('tracker.update_status')}
                </h2>
                <div className="flex flex-wrap gap-3">
                  {['Pending', 'In Progress'].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => handleStatusChange(s)}
                      disabled={statusUpdating || complaint.status === s}
                      className={`px-4 py-2.5 rounded-xl font-semibold text-sm border transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        s === 'Pending'
                          ? 'bg-[#FFF6DF] border-[#F5DE9F] text-[#9A5B00]'
                          : 'bg-[#EAF3FF] border-[#CFE2FF] text-[#2457E6]'
                      }`}
                    >
                      {statusUpdating
                        ? t('tracker.updating')
                        : t(`dynamic.status.${s}`, { defaultValue: s })}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isAdmin && !isResolved && (
              <div className="rounded-3xl bg-[#DDF5E9]/45 border border-[#BCE8D1] p-6">
                <h2 className="text-lg font-bold text-[#16805B] mb-3">
                  {t('tracker.mark_resolved')}
                </h2>
                <form onSubmit={handleResolve} className="space-y-4">
                  <label className="block text-sm font-semibold text-[#263449]">
                    {t('tracker.upload_proof')}
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    className="w-full text-sm text-[#58677C] file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-white file:text-[#16805B] hover:file:bg-[#F8F5EC] cursor-pointer"
                    onChange={(e) => setProofs(e.target.files)}
                    required
                  />
                  <button
                    type="submit"
                    disabled={resolving}
                    className="w-full py-3 rounded-xl font-bold bg-[#16805B] hover:bg-[#12684A] text-white transition cursor-pointer disabled:opacity-50"
                  >
                    {resolving ? t('tracker.uploading') : t('tracker.confirm_resolution')}
                  </button>
                </form>
              </div>
            )}

            {!isAdmin && isResolved && !complaint.feedback?.rating && (
              <FeedbackForm trackingId={complaint.trackingId} onSubmitted={fetchData} />
            )}
          </div>

          {/* Right 1/3 Column */}
          <div className="space-y-6">
            <div className="rounded-3xl bg-white border border-[#E3E7EE] p-6 shadow-sm">
              <h2 className="text-lg font-bold text-[#102443] pb-3 mb-5 border-b border-[#E3E7EE]">
                {t('tracker.tracking_timeline')}
              </h2>
              <StatusTimeline events={complaint.timeline} />
            </div>

            {isAdmin && (
              <div className="rounded-3xl bg-[#FFF6DF]/70 border border-[#F5DE9F] p-6">
                <h2 className="text-base font-bold text-[#9A5B00] mb-4 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" /> {t('tracker.internal_notes')}
                </h2>

                <div className="space-y-3 mb-4 max-h-60 overflow-y-auto">
                  {complaint.adminNotes?.length === 0 ? (
                    <p className="text-sm italic text-[#58677C]">{t('tracker.no_notes')}</p>
                  ) : (
                    complaint.adminNotes?.map((n, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-xl bg-white border border-[#F2DC9F]"
                      >
                        <p className="text-xs font-bold text-[#9A5B00] mb-1">
                          {n.author} • {new Date(n.timestamp).toLocaleDateString()}
                        </p>
                        <p className="text-sm text-[#102443]">{n.text}</p>
                      </div>
                    ))
                  )}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={t('tracker.add_remark')}
                    className="input-paper flex-grow px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={submitNote}
                    className="px-4 py-2 rounded-xl font-bold text-sm bg-[#FFBC42] hover:bg-[#F3AD2D] text-[#102443] transition cursor-pointer"
                  >
                    {t('tracker.save')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {!isAdmin && <ChatWidget trackingId={complaint.trackingId} />}
    </div>
  );
};

export default ComplaintDetail;
