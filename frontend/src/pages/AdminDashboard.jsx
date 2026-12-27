import React, { useState, useEffect, useCallback } from 'react';
import {
  RefreshCw,
  Filter,
  Clock,
  Download,
  PieChart,
  Users,
  Zap,
  AlertTriangle,
  UserPlus,
  Shield,
  Building,
  Mail,
  Phone,
  Key,
  User,
  CheckCircle2,
  Search,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../utils/api';
import StatsCard from '../components/StatsCard';
import StatusBadge from '../components/ui/StatusBadge';
import EmptyState from '../components/ui/EmptyState';
import { DashboardSkeleton } from '../components/ui/Skeleton';
import { useAuth } from '../context/useAuth';

const PAGE_SIZE = 10;

const AdminDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [activeTab, setActiveTab] = useState('complaints');
  const [officials, setOfficials] = useState([]);
  const [loadingOfficials, setLoadingOfficials] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'officer',
    department: '',
  });
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/complaints');
      setComplaints(res.data);
    } catch (err) {
      console.error('Failed to fetch:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchOfficials = useCallback(async () => {
    if (user?.role !== 'super_admin') return;
    setLoadingOfficials(true);
    try {
      const res = await api.get('/auth/officials');
      setOfficials(res.data);
    } catch (err) {
      console.error('Failed to fetch officials:', err);
    } finally {
      setLoadingOfficials(false);
    }
  }, [user?.role]);

  const fetchDepartments = useCallback(async () => {
    try {
      const res = await api.get('/departments');
      setDepartments(res.data);
    } catch (err) {
      console.error('Failed to fetch departments:', err);
    }
  }, []);

  useEffect(() => {
    fetchComplaints();
    const interval = setInterval(fetchComplaints, 30000);
    return () => clearInterval(interval);
  }, [fetchComplaints]);

  useEffect(() => {
    if (user?.role === 'super_admin') {
      fetchOfficials();
      fetchDepartments();
    }
  }, [user?.role, fetchOfficials, fetchDepartments]);

  const handleAddOfficial = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');
    setCreating(true);

    try {
      await api.post('/auth/create-official', {
        ...formData,
        department: formData.department || null,
      });
      setFormSuccess(t('admin.success_official_created'));
      setFormData({
        name: '',
        email: '',
        password: '',
        phone: '',
        role: 'officer',
        department: '',
      });
      fetchOfficials();
    } catch (err) {
      setFormError(err.response?.data?.error || t('admin.fail_official_created'));
    } finally {
      setCreating(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const response = await api.get('/reports/csv', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `complaints-export-${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to export CSV:', err);
    }
  };

  const filteredComplaints = complaints.filter((c) => {
    const matchesStatus = filter === 'All' || c.status === filter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      c.trackingId?.toLowerCase().includes(q) ||
      c.location?.toLowerCase().includes(q) ||
      c.problemType?.toLowerCase().includes(q) ||
      c.department?.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const totalPages = Math.max(1, Math.ceil(filteredComplaints.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedComplaints = filteredComplaints.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const pendingCount = complaints.filter((c) => c.status === 'Pending').length;
  const criticalCount = complaints.filter((c) => c.priority === 'Critical').length;
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;
  const canViewAnalytics = user && ['super_admin', 'department_head'].includes(user.role);

  return (
    <div className="min-h-[calc(100vh-4rem)] pt-24 pb-16 px-4 sm:px-6 lg:px-8 bg-[#FFFCF5]">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Clean Workspace Sidebar */}
        <aside className="lg:col-span-3 rounded-3xl bg-white border border-[#E3E7EE] p-5 shadow-xs space-y-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#58677C]">
              Signed In Staff
            </p>
            <p className="text-base font-bold text-[#102443] mt-0.5 truncate">{user?.name}</p>
            <span className="inline-block mt-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EAF3FF] text-[#2457E6]">
              {user?.role?.replace('_', ' ')}
            </span>
          </div>

          <nav className="space-y-1.5 border-t border-[#E3E7EE] pt-4" aria-label="Staff navigation">
            <button
              type="button"
              onClick={() => setActiveTab('complaints')}
              className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                activeTab === 'complaints'
                  ? 'bg-[#EAF3FF] text-[#2457E6]'
                  : 'text-[#263449] hover:bg-[#F8F5EC]'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              {t('admin.tab_complaints')}
            </button>

            {user?.role === 'super_admin' && (
              <button
                type="button"
                onClick={() => setActiveTab('officials')}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  activeTab === 'officials'
                    ? 'bg-[#EAF3FF] text-[#2457E6]'
                    : 'text-[#263449] hover:bg-[#F8F5EC]'
                }`}
              >
                <Users className="w-4 h-4" />
                {t('admin.tab_officials')}
              </button>
            )}

            {canViewAnalytics && (
              <Link
                to="/admin/analytics"
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#263449] hover:bg-[#F8F5EC] transition"
              >
                <PieChart className="w-4 h-4 text-[#2457E6]" />
                {t('admin.analytics')}
              </Link>
            )}

            {canViewAnalytics && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#16805B] hover:bg-[#DDF5E9]/50 transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                {t('admin.export_csv')}
              </button>
            )}
          </nav>

          {user?.role === 'super_admin' && departments.length > 0 && (
            <div className="border-t border-[#E3E7EE] pt-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#58677C] mb-2">
                Departments
              </p>
              <div className="space-y-1 max-h-44 overflow-y-auto">
                {departments.map((d) => (
                  <Link
                    key={d._id}
                    to={`/admin/department/${d.slug}`}
                    className="block px-3 py-1.5 rounded-lg text-xs font-medium text-[#263449] hover:bg-[#F8F5EC] hover:text-[#2457E6] truncate"
                  >
                    {t(`dynamic.department.${d.name}`, { defaultValue: d.name })}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Main Workspace Content */}
        <div className="lg:col-span-9 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102443] font-[var(--font-heading)] tracking-tight">
                {t('admin.dashboard_title')} {user?.department ? `— ${user.department}` : ''}
              </h1>
              <p className="mt-1 text-sm text-[#58677C]">{t('admin.dashboard_subtitle')}</p>
            </div>
            <button
              type="button"
              onClick={fetchComplaints}
              className="btn-secondary px-4 py-2 text-sm bg-white self-start"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh Queue
            </button>
          </div>

          {activeTab === 'complaints' ? (
            loading && complaints.length === 0 ? (
              <DashboardSkeleton />
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <StatsCard
                    icon={<Clock className="w-5 h-5 text-[#B45309]" />}
                    title={t('admin.pending')}
                    value={pendingCount}
                  />
                  <StatsCard
                    icon={<Zap className="w-5 h-5 text-[#C63737]" />}
                    title={t('admin.critical')}
                    value={criticalCount}
                    alert={criticalCount > 5}
                  />
                  <StatsCard
                    icon={<CheckCircle2 className="w-5 h-5 text-[#16805B]" />}
                    title={t('admin.resolved')}
                    value={resolvedCount}
                  />
                </div>

                {/* Filter + Search + Table Card */}
                <div className="rounded-3xl bg-white border border-[#E3E7EE] shadow-sm overflow-hidden">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 bg-[#F8F5EC] border-b border-[#E3E7EE]">
                    <div className="flex items-center gap-2.5">
                      <Filter className="w-4 h-4 text-[#58677C]" />
                      <label htmlFor="status-filter" className="sr-only">
                        Filter complaints by status
                      </label>
                      <select
                        id="status-filter"
                        value={filter}
                        onChange={(e) => {
                          setFilter(e.target.value);
                          setPage(1);
                        }}
                        className="input-paper px-3 py-2 text-sm font-semibold w-auto"
                      >
                        <option value="All">{t('admin.all_issues')}</option>
                        <option value="Pending">{t('admin.status_pending')}</option>
                        <option value="In Progress">{t('admin.status_in_progress')}</option>
                        <option value="Escalated">{t('admin.status_escalated')}</option>
                        <option value="Resolved">{t('admin.status_resolved')}</option>
                      </select>
                    </div>

                    <div className="relative w-full sm:w-64">
                      <Search className="w-4 h-4 text-[#58677C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setPage(1);
                        }}
                        placeholder="Search ID, locality, issue…"
                        className="input-paper pl-9 pr-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  {paginatedComplaints.length === 0 ? (
                    <div className="p-10">
                      <EmptyState
                        variant="empty"
                        title={t('admin.no_issues_title')}
                        description={t('admin.no_issues_desc', { filter })}
                      />
                    </div>
                  ) : (
                    <>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="text-[11px] uppercase tracking-wider bg-[#FFFCF5] text-[#58677C] border-b border-[#E3E7EE]">
                              <th className="p-4 font-bold">{t('admin.tracking_id')}</th>
                              <th className="p-4 font-bold">{t('admin.details')}</th>
                              <th className="p-4 font-bold">{t('tracker.department')}</th>
                              <th className="p-4 font-bold">{t('admin.priority_status')}</th>
                              <th className="p-4 font-bold">{t('admin.date')}</th>
                              <th className="p-4 font-bold text-center">{t('admin.action')}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {paginatedComplaints.map((c) => {
                              const isBreach =
                                c.slaDeadline &&
                                new Date(c.slaDeadline) < new Date() &&
                                !['Resolved', 'Closed'].includes(c.status);
                              return (
                                <tr
                                  key={c._id}
                                  className={`border-b border-[#E3E7EE] transition-colors ${
                                    isBreach ? 'bg-[#FDF2F2]/60 hover:bg-[#FDF2F2]' : 'hover:bg-[#FFFCF5]'
                                  }`}
                                >
                                  <td className="p-4">
                                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-[#EAF3FF] text-[#2457E6] border border-[#CFE2FF] whitespace-nowrap">
                                      {c.trackingId}
                                    </span>
                                  </td>

                                  <td className="p-4 min-w-[220px]">
                                    <p className="font-semibold text-sm text-[#102443] flex items-center gap-2">
                                      {t(`dynamic.problemType.${c.problemType}`, {
                                        defaultValue: c.problemType,
                                      })}
                                      {c.language && (
                                        <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-[#F8F5EC] border border-[#E3E7EE] text-[#58677C]">
                                          {c.language}
                                        </span>
                                      )}
                                    </p>
                                    <p className="text-xs text-[#58677C] truncate max-w-xs mt-0.5">
                                      {c.location}
                                    </p>
                                  </td>

                                  <td className="p-4 text-sm text-[#263449] whitespace-nowrap">
                                    {t(`dynamic.department.${c.department}`, {
                                      defaultValue: c.department,
                                    })}
                                  </td>

                                  <td className="p-4">
                                    <div className="flex flex-col items-start gap-1.5">
                                      <span
                                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider border ${
                                          c.priority === 'Critical'
                                            ? 'bg-[#FDF2F2] text-[#C63737] border-[#F5C6C6]'
                                            : c.priority === 'High'
                                            ? 'bg-[#FFE4D1] text-[#A84312] border-[#F8CCA8]'
                                            : c.priority === 'Medium'
                                            ? 'bg-[#FFF6DF] text-[#9A5B00] border-[#F5DE9F]'
                                            : 'bg-[#F8F5EC] text-[#58677C] border-[#E3E7EE]'
                                        }`}
                                      >
                                        {t(`dynamic.priority.${c.priority}`, {
                                          defaultValue: c.priority,
                                        })}
                                      </span>
                                      <StatusBadge
                                        status={c.status}
                                        label={t(`dynamic.status.${c.status}`, {
                                          defaultValue: c.status,
                                        })}
                                      />
                                    </div>
                                  </td>

                                  <td className="p-4 text-xs whitespace-nowrap">
                                    <span className="font-medium text-[#263449]">
                                      {new Date(c.createdAt).toLocaleDateString()}
                                    </span>
                                    {isBreach && (
                                      <span className="text-[11px] font-bold text-[#C63737] mt-1 flex items-center gap-1">
                                        <AlertTriangle className="w-3 h-3" /> {t('admin.sla_breach')}
                                      </span>
                                    )}
                                  </td>

                                  <td className="p-4 text-center">
                                    <button
                                      type="button"
                                      onClick={() => navigate(`/complaint/${c.trackingId}`)}
                                      className="btn-primary px-3.5 py-2 text-xs"
                                    >
                                      {t('admin.review')}
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Accessible Pagination */}
                      {totalPages > 1 && (
                        <div className="flex items-center justify-between px-5 py-3.5 bg-[#FFFCF5] border-t border-[#E3E7EE] text-xs text-[#58677C]">
                          <span>
                            Page {currentPage} of {totalPages} ({filteredComplaints.length} items)
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={currentPage <= 1}
                              onClick={() => setPage((p) => Math.max(1, p - 1))}
                              className="p-1.5 rounded-lg border border-[#D2DAE6] bg-white disabled:opacity-40 cursor-pointer"
                              aria-label="Previous page"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              disabled={currentPage >= totalPages}
                              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                              className="p-1.5 rounded-lg border border-[#D2DAE6] bg-white disabled:opacity-40 cursor-pointer"
                              aria-label="Next page"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </>
            )
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Add Official Form */}
              <div className="lg:col-span-5 rounded-3xl bg-white border border-[#E3E7EE] p-6 shadow-sm">
                <h2 className="text-lg font-bold text-[#102443] mb-5 flex items-center gap-2 font-[var(--font-heading)]">
                  <UserPlus className="w-5 h-5 text-[#2457E6]" /> {t('admin.add_official')}
                </h2>

                {formError && (
                  <div className="mb-4 p-3 rounded-xl text-xs font-semibold bg-[#FDF2F2] text-[#C63737] border border-[#F5C6C6]">
                    {formError}
                  </div>
                )}
                {formSuccess && (
                  <div className="mb-4 p-3 rounded-xl text-xs font-semibold bg-[#DDF5E9] text-[#16805B] border border-[#BCE8D1]">
                    {formSuccess}
                  </div>
                )}

                <form onSubmit={handleAddOfficial} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#263449] mb-1">
                      {t('admin.official_name')}
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#58677C] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        placeholder={t('admin.official_name')}
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="input-paper pl-9 pr-3 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#263449] mb-1">
                      {t('admin.official_email')}
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#58677C] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        placeholder="officer@lekhsahayak.gov.in"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="input-paper pl-9 pr-3 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#263449] mb-1">
                      {t('admin.official_password')}
                    </label>
                    <div className="relative">
                      <Key className="w-4 h-4 text-[#58677C] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        required
                        placeholder="Min 6 characters"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        className="input-paper pl-9 pr-3 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#263449] mb-1">
                      {t('admin.official_phone')}
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[#58677C] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="10-digit number"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="input-paper pl-9 pr-3 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#263449] mb-1">
                        {t('admin.official_role')}
                      </label>
                      <div className="relative">
                        <Shield className="w-4 h-4 text-[#58677C] absolute left-3 top-1/2 -translate-y-1/2" />
                        <select
                          value={formData.role}
                          onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                          className="input-paper pl-9 pr-3 py-2.5 text-sm"
                        >
                          <option value="officer">{t('admin.role_officer')}</option>
                          <option value="department_head">{t('admin.role_dept_head')}</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#263449] mb-1">
                        {t('admin.official_department')}
                      </label>
                      <div className="relative">
                        <Building className="w-4 h-4 text-[#58677C] absolute left-3 top-1/2 -translate-y-1/2" />
                        <select
                          value={formData.department}
                          onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                          className="input-paper pl-9 pr-3 py-2.5 text-sm"
                          required
                        >
                          <option value="">-- Select --</option>
                          {departments.map((d) => (
                            <option key={d._id} value={d._id}>
                              {t(`dynamic.department.${d.name}`, { defaultValue: d.name })}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={creating}
                    className="btn-primary w-full py-3 text-sm mt-2 disabled:opacity-50"
                  >
                    {creating ? t('admin.creating_official') : t('admin.submit_add_official')}
                  </button>
                </form>
              </div>

              {/* Officials Directory */}
              <div className="lg:col-span-7 rounded-3xl bg-white border border-[#E3E7EE] p-6 shadow-sm">
                <div className="flex justify-between items-center mb-5">
                  <h2 className="text-lg font-bold text-[#102443] flex items-center gap-2 font-[var(--font-heading)]">
                    <Users className="w-5 h-5 text-[#2457E6]" /> {t('admin.list_officials_title')}
                  </h2>
                  <button
                    type="button"
                    onClick={fetchOfficials}
                    aria-label="Refresh officials list"
                    className="p-2 rounded-full text-[#58677C] hover:bg-[#F8F5EC] cursor-pointer"
                  >
                    <RefreshCw className={`w-4 h-4 ${loadingOfficials ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                {loadingOfficials ? (
                  <p className="py-12 text-center text-sm text-[#58677C]">{t('admin.loading')}</p>
                ) : officials.length === 0 ? (
                  <EmptyState
                    variant="empty"
                    title={t('admin.no_officials')}
                    description="Create officer or department head accounts using the form."
                  />
                ) : (
                  <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
                    {officials.map((off) => {
                      const deptObj = departments.find((d) => d._id === off.department);
                      const deptName = deptObj ? deptObj.name : off.department;

                      return (
                        <div
                          key={off._id}
                          className="p-4 rounded-2xl bg-[#FFFCF5] border border-[#E3E7EE] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-[#2457E6] text-white flex items-center justify-center font-bold text-xs">
                              {off.name
                                .split(' ')
                                .map((n) => n[0])
                                .join('')
                                .toUpperCase()
                                .slice(0, 2)}
                            </div>
                            <div>
                              <h3 className="font-bold text-sm text-[#102443] flex items-center gap-2">
                                {off.name}
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                    off.role === 'super_admin'
                                      ? 'bg-[#FDF2F2] text-[#C63737]'
                                      : off.role === 'department_head'
                                      ? 'bg-[#FFF6DF] text-[#9A5B00]'
                                      : 'bg-[#EAF3FF] text-[#2457E6]'
                                  }`}
                                >
                                  {off.role === 'super_admin'
                                    ? 'Admin'
                                    : off.role === 'department_head'
                                    ? 'Head'
                                    : 'Officer'}
                                </span>
                              </h3>
                              <p className="text-xs text-[#58677C] mt-0.5">
                                {off.email} {off.phone ? `• ${off.phone}` : ''}
                              </p>
                            </div>
                          </div>

                          {deptName && (
                            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#EEE9FF] text-[#4C35B5]">
                              {t(`dynamic.department.${deptName}`, { defaultValue: deptName })}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
