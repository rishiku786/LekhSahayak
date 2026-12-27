import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../utils/api';
import { Building2, Users, FileText, CheckCircle2, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { CardSkeleton } from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';

const DepartmentView = () => {
  const { slug } = useParams();
  const { t } = useTranslation();
  const [dept, setDept] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDeptData = async () => {
      try {
        const [deptRes, statsRes] = await Promise.all([
          api.get(`/departments/${slug}`),
          api.get(`/departments/${slug}/stats`),
        ]);
        setDept(deptRes.data);
        setStats(statsRes.data);
      } catch {
        toast.error(t('toast.dept_load_fail'));
      } finally {
        setLoading(false);
      }
    };
    fetchDeptData();
  }, [slug, t]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto pt-24 pb-16 px-4 grid grid-cols-2 md:grid-cols-4 gap-4">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (!dept) {
    return (
      <div className="max-w-xl mx-auto pt-28 pb-16 px-4">
        <EmptyState
          variant="not-found"
          title={t('department.not_found')}
          description="No department matched that URL slug."
          action={
            <Link to="/admin" className="btn-primary px-5 py-2.5 text-sm">
              Back to Admin
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] pt-24 pb-16 px-4 sm:px-6 bg-[#FFFCF5]">
      <div className="max-w-6xl mx-auto">
        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2457E6] hover:underline mb-5"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Admin Queue
        </Link>

        {/* Department Header Card */}
        <div className="rounded-3xl bg-[#EAF3FF] border border-[#CFE2FF] p-8 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white border border-[#CFE2FF] flex items-center justify-center shrink-0">
              <Building2 className="w-7 h-7 text-[#2457E6]" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102443] font-[var(--font-heading)]">
                {dept.name}
              </h1>
              <p className="text-sm text-[#263449] mt-0.5">{t('department.dashboard_ops')}</p>
            </div>
          </div>

          {dept.head && (
            <div className="rounded-2xl bg-white border border-[#CFE2FF] px-5 py-3 text-left sm:text-right">
              <p className="text-[11px] uppercase tracking-wider font-bold text-[#58677C]">
                {t('department.dept_head')}
              </p>
              <p className="font-bold text-base text-[#102443]">{dept.head.name}</p>
            </div>
          )}
        </div>

        {/* Stat Tiles */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="p-5 rounded-2xl bg-white border border-[#E3E7EE] shadow-xs">
            <FileText className="w-5 h-5 text-[#2457E6] mb-3" />
            <p className="text-xs font-semibold text-[#58677C]">{t('department.total_issues')}</p>
            <p className="text-2xl font-extrabold text-[#102443] tabular-nums mt-1">
              {stats?.total || 0}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-[#E3E7EE] shadow-xs">
            <CheckCircle2 className="w-5 h-5 text-[#16805B] mb-3" />
            <p className="text-xs font-semibold text-[#58677C]">{t('department.resolved')}</p>
            <p className="text-2xl font-extrabold text-[#102443] tabular-nums mt-1">
              {stats?.resolved || 0}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-[#E3E7EE] shadow-xs">
            <Users className="w-5 h-5 text-[#4C35B5] mb-3" />
            <p className="text-xs font-semibold text-[#58677C]">{t('department.officers_active')}</p>
            <p className="text-2xl font-extrabold text-[#102443] tabular-nums mt-1">
              {dept.officers?.length || 0}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-[#E3E7EE] shadow-xs">
            <p className="text-xs font-semibold text-[#58677C] mb-3">
              {t('department.resolution_time')}
            </p>
            <p className="text-2xl font-extrabold text-[#102443] tabular-nums">
              {stats?.avgResolutionHours || 0}
              <span className="text-sm font-medium text-[#58677C] ml-1">
                {t('analytics.hrs')}
              </span>
            </p>
          </div>
        </div>

        {/* Operations Summary */}
        <div className="rounded-3xl bg-white border border-[#E3E7EE] p-6 sm:p-8 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold text-[#102443] font-[var(--font-heading)]">
              {t('department.operational_dashboard')}
            </h2>
            <Link to="/admin" className="text-sm font-semibold text-[#2457E6] hover:underline">
              {t('department.action_center')}
            </Link>
          </div>
          <p className="text-center py-10 text-sm text-[#58677C]">{t('department.ops_desc')}</p>
        </div>
      </div>
    </div>
  );
};

export default DepartmentView;
