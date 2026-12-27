import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/useAuth';
import { Navigate, Link } from 'react-router-dom';
import api from '../utils/api';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
} from 'recharts';
import { Activity, CheckCircle2, Clock, AlertTriangle, ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import StatsCard from '../components/StatsCard';
import { DashboardSkeleton } from '../components/ui/Skeleton';

const CustomTooltipStyle = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #D2DAE6',
  borderRadius: '12px',
  padding: '8px 12px',
  color: '#102443',
  fontSize: '13px',
  boxShadow: '0 10px 30px rgba(16, 36, 67, 0.08)',
};

const AnalyticsPage = () => {
  const { hasRole } = useAuth();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    overview: null,
    departments: [],
    priority: [],
    trends: [],
    sla: [],
  });

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const [overviewRes, deptRes, priorityRes, trendsRes, slaRes] = await Promise.all([
          api.get('/analytics/overview'),
          api.get('/analytics/by-department'),
          api.get('/analytics/by-priority'),
          api.get('/analytics/trends'),
          api.get('/analytics/sla-breaches'),
        ]);

        setData({
          overview: overviewRes.data,
          departments: deptRes.data,
          priority: priorityRes.data,
          trends: trendsRes.data,
          sla: slaRes.data,
        });
      } catch (error) {
        console.error('Failed to load analytics', error);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (!hasRole(['super_admin', 'department_head'])) {
    return <Navigate to="/admin" replace />;
  }

  const { overview, departments, priority, trends, sla } = data;

  return (
    <div className="min-h-[calc(100vh-4rem)] pt-24 pb-16 px-4 sm:px-6 lg:px-8 bg-[#FFFCF5]">
      <div className="max-w-7xl mx-auto">
        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2457E6] hover:underline mb-4"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Queue
        </Link>

        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-[#102443] font-[var(--font-heading)]">
            {t('analytics.title')}
          </h1>
          <p className="mt-1 text-sm sm:text-base text-[#58677C]">{t('analytics.subtitle')}</p>
        </div>

        {loading ? (
          <DashboardSkeleton />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
              <StatsCard
                icon={<Activity className="w-5 h-5 text-[#2457E6]" />}
                title={t('analytics.total_complaints')}
                value={overview?.total || 0}
                trend={t('analytics.trend_week')}
              />
              <StatsCard
                icon={<CheckCircle2 className="w-5 h-5 text-[#16805B]" />}
                title={t('analytics.resolution_rate')}
                value={`${overview?.resolutionRate || 0}%`}
                desc={t('analytics.resolved_count', { count: overview?.resolved || 0 })}
              />
              <StatsCard
                icon={<Clock className="w-5 h-5 text-[#B45309]" />}
                title={t('analytics.avg_resolution')}
                value={`${overview?.avgResolutionHours || 0}h`}
              />
              <StatsCard
                icon={<AlertTriangle className="w-5 h-5 text-[#C63737]" />}
                title={t('analytics.sla_breaches')}
                value={overview?.slaBreaches || 0}
                alert
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              <div className="p-6 rounded-3xl bg-white border border-[#E3E7EE] shadow-xs">
                <h2 className="text-lg font-bold text-[#102443] pb-3 mb-5 border-b border-[#E3E7EE]">
                  {t('analytics.by_department')}
                </h2>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={departments} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E3E7EE" />
                      <XAxis
                        dataKey="_id"
                        tickFormatter={(val) =>
                          t(`dynamic.department.${val}`, { defaultValue: val })?.split(' ')[0] || ''
                        }
                        stroke="#58677C"
                        fontSize={12}
                      />
                      <YAxis stroke="#58677C" fontSize={12} />
                      <Tooltip contentStyle={CustomTooltipStyle} />
                      <Bar dataKey="total" fill="#2457E6" name="Total" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="resolved" fill="#16805B" name="Resolved" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="p-6 rounded-3xl bg-white border border-[#E3E7EE] shadow-xs">
                <h2 className="text-lg font-bold text-[#102443] pb-3 mb-5 border-b border-[#E3E7EE]">
                  {t('analytics.trend_30day')}
                </h2>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trends} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E3E7EE" />
                      <XAxis dataKey="_id" stroke="#58677C" fontSize={12} />
                      <YAxis stroke="#58677C" fontSize={12} />
                      <Tooltip contentStyle={CustomTooltipStyle} />
                      <Line
                        type="monotone"
                        dataKey="count"
                        stroke="#2457E6"
                        strokeWidth={3}
                        dot={{ r: 4, fill: '#FFBC42', stroke: '#102443', strokeWidth: 1.5 }}
                        activeDot={{ r: 7, fill: '#2457E6' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="p-6 rounded-3xl bg-white border border-[#E3E7EE] shadow-xs">
                <h2 className="text-lg font-bold text-[#102443] pb-3 mb-5 border-b border-[#E3E7EE]">
                  {t('analytics.priority_distribution')}
                </h2>
                <div className="h-64 w-full flex justify-center items-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={priority}
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={82}
                        paddingAngle={4}
                        dataKey="count"
                        nameKey="_id"
                      >
                        {priority.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={
                              entry._id === 'Critical'
                                ? '#C63737'
                                : entry._id === 'High'
                                ? '#FFBC42'
                                : entry._id === 'Medium'
                                ? '#2457E6'
                                : '#16805B'
                            }
                          />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={CustomTooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap gap-2 justify-center mt-2">
                  {priority.map((p) => (
                    <span
                      key={p._id}
                      className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#F8F5EC] border border-[#E3E7EE] text-[#263449]"
                    >
                      {t(`dynamic.priority.${p._id}`, { defaultValue: p._id })}: {p.count}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-6 rounded-3xl bg-white border border-[#E3E7EE] shadow-xs lg:col-span-2 overflow-hidden">
                <div className="flex justify-between items-center pb-3 mb-4 border-b border-[#E3E7EE]">
                  <h2 className="text-lg font-bold flex items-center gap-2 text-[#102443]">
                    <AlertTriangle className="w-5 h-5 text-[#C63737]" />
                    {t('analytics.critical_sla')}
                  </h2>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#FDF2F2] text-[#C63737]">
                    {sla.length} {t('analytics.active')}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  {sla.length === 0 ? (
                    <div className="p-8 text-center text-sm text-[#58677C]">
                      {t('analytics.no_sla')}
                    </div>
                  ) : (
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="bg-[#FFFCF5] text-[#58677C] border-b border-[#E3E7EE] text-xs uppercase">
                          <th className="p-3 font-bold">{t('analytics.col_id')}</th>
                          <th className="p-3 font-bold">{t('analytics.col_department')}</th>
                          <th className="p-3 font-bold">{t('analytics.col_status')}</th>
                          <th className="p-3 font-bold">{t('analytics.col_deadline')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sla.map((c) => {
                          const hoursOverdue = Math.round(
                            (new Date() - new Date(c.slaDeadline)) / (1000 * 60 * 60)
                          );
                          return (
                            <tr key={c._id} className="border-b border-[#E3E7EE]">
                              <td className="p-3 font-mono font-bold text-[#2457E6]">
                                {c.trackingId}
                              </td>
                              <td className="p-3 text-[#263449]">
                                {t(`dynamic.department.${c.department}`, {
                                  defaultValue: c.department,
                                })}
                              </td>
                              <td className="p-3">
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FFF6DF] text-[#9A5B00]">
                                  {t(`dynamic.status.${c.status}`, { defaultValue: c.status })}
                                </span>
                              </td>
                              <td className="p-3 text-[#C63737] font-bold tabular-nums">
                                {hoursOverdue} {t('analytics.hrs')}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AnalyticsPage;
