import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Mail, Lock, ArrowRight, Eye, EyeOff, Shield, UserCheck, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/useAuth';
import BrandLogo from '../components/layout/BrandLogo';
import SketchUnderline from '../components/animations/SketchUnderline';
import indianCityImg from '../assets/illustrations/indian-city.webp';

const DEMO_ACCOUNTS = [
  { label: 'Super Admin', email: 'superadmin@lekhsahayak.gov.in', roleTag: 'All Depts' },
  { label: 'PWD Head', email: 'pwd_head@lekhsahayak.gov.in', roleTag: 'Dept Head' },
  { label: 'Field Officer', email: 'officer1@lekhsahayak.gov.in', roleTag: 'Officer' },
];

const LoginPage = () => {
  const { t } = useTranslation();
  const { login, user } = useAuth();
  const navigate = useNavigate();

  const [roleMode, setRoleMode] = useState('citizen');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      if (['super_admin', 'department_head', 'officer'].includes(user.role)) {
        navigate('/admin', { replace: true });
      } else {
        navigate('/complaint-form', { replace: true });
      }
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    setLoading(true);
    try {
      const userData = await login(email.trim(), password);
      toast.success(`${t('auth.welcome_toast')}, ${userData.name}!`);
      if (['super_admin', 'department_head', 'officer'].includes(userData.role)) {
        navigate('/admin', { replace: true });
      } else {
        navigate('/complaint-form', { replace: true });
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || t('auth.login_failed');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (demoEmail) => {
    setRoleMode('official');
    setEmail(demoEmail);
    setPassword('password123');
    setErrorMsg('');
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] pt-20 pb-12 px-4 sm:px-6 lg:px-8 bg-[#FFFCF5] flex items-center">
      <div className="max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Visual Editorial Column (Desktop) */}
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-between rounded-3xl bg-[#EAF3FF] border border-[#CFE2FF] p-10 min-h-[580px]">
          <div>
            <BrandLogo size={38} />
            <h1 className="mt-8 text-4xl font-extrabold text-[#102443] leading-[1.15] font-[var(--font-heading)]">
              Welcome back to{' '}
              <span className="relative inline-block text-[#2457E6]">
                your city desk.
                <SketchUnderline color="#FFBC42" strokeWidth={4} delay={0.2} className="-mt-1" />
              </span>
            </h1>
            <p className="mt-4 text-base text-[#263449] leading-relaxed max-w-md">
              Sign in as a citizen to raise or follow civic grievances, or enter the official dashboard to inspect department queues and SLA timelines.
            </p>
          </div>

          <div className="mt-8">
            <img
              src={indianCityImg}
              alt="Illustrated Indian neighbourhood with civic buildings"
              className="w-full h-auto max-h-60 object-contain mix-blend-multiply"
            />
          </div>
        </div>

        {/* Right Clean Authentication Card */}
        <div className="lg:col-span-6 max-w-md w-full mx-auto">
          <div className="rounded-3xl bg-white border border-[#E3E7EE] p-7 sm:p-9 shadow-md">
            <div className="mb-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2457E6]">
                {t('auth.sign_in_title')}
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-[#102443] font-[var(--font-heading)]">
                {roleMode === 'citizen' ? t('auth.citizen_login') : t('auth.official_login')}
              </h2>
            </div>

            {/* Citizen / Official Role Toggle */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#F8F5EC] border border-[#E3E7EE] mb-6">
              <button
                type="button"
                onClick={() => setRoleMode('citizen')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  roleMode === 'citizen'
                    ? 'bg-white text-[#2457E6] shadow-xs border border-[#E3E7EE]'
                    : 'text-[#58677C] hover:text-[#102443]'
                }`}
              >
                <UserCheck className="w-4 h-4" />
                {t('auth.citizen')}
              </button>
              <button
                type="button"
                onClick={() => setRoleMode('official')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  roleMode === 'official'
                    ? 'bg-white text-[#2457E6] shadow-xs border border-[#E3E7EE]'
                    : 'text-[#58677C] hover:text-[#102443]'
                }`}
              >
                <Shield className="w-4 h-4" />
                {t('auth.official')}
              </button>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl bg-[#FDF2F2] border border-[#F5C6C6] px-4 py-3 text-xs sm:text-sm text-[#C63737]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-[#263449] mb-1.5">
                  {t('auth.email_label')}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#58677C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="input-paper pl-10 pr-4 py-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-[#263449] mb-1.5">
                  {t('auth.password_label')}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#58677C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input-paper pl-10 pr-11 py-3 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#58677C] hover:text-[#102443] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full py-3 text-sm mt-2 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    Signing in…
                  </>
                ) : (
                  <>
                    {t('auth.sign_in_btn')}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Quick Demo Credentials Helper for Recruiters / Local Verification */}
            <div className="mt-6 pt-5 border-t border-[#E3E7EE]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#58677C] mb-2.5">
                Quick Demo Accounts (Seeded Local Dev)
              </p>
              <div className="grid grid-cols-3 gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => quickLogin(acc.email)}
                    className="rounded-xl bg-[#F8F5EC] hover:bg-[#EAF3FF] border border-[#E3E7EE] hover:border-[#CFE2FF] px-2.5 py-2 text-left transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-bold text-[#102443] truncate">{acc.label}</p>
                    <p className="text-[10px] text-[#58677C] truncate">{acc.roleTag}</p>
                  </button>
                ))}
              </div>
            </div>

            <p className="mt-6 text-center text-sm text-[#58677C]">
              {t('auth.no_account')}{' '}
              <Link to="/register" className="font-semibold text-[#2457E6] hover:underline">
                {t('auth.register_link')}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
