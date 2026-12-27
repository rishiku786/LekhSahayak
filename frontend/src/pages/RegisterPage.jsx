import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { User, Mail, Phone, Lock, Eye, EyeOff, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/useAuth';
import BrandLogo from '../components/layout/BrandLogo';
import SketchUnderline from '../components/animations/SketchUnderline';
import indianCityImg from '../assets/illustrations/indian-city.webp';

const RegisterPage = () => {
  const { t } = useTranslation();
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setErrorMsg('');
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!form.name.trim() || !form.email.trim()) {
      setErrorMsg('Please enter your full name and email address.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setErrorMsg(t('auth.passwords_mismatch'));
      return;
    }
    if (form.password.length < 6) {
      setErrorMsg(t('auth.password_min_length'));
      return;
    }

    setLoading(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        role: 'citizen',
      });
      toast.success(t('auth.account_created'));
      navigate('/complaint-form', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || t('auth.register_failed');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] pt-20 pb-12 px-4 sm:px-6 lg:px-8 bg-[#FFFCF5] flex items-center">
      <div className="max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Visual Column (Desktop) */}
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-between rounded-3xl bg-[#F8F5EC] border border-[#E3E7EE] p-10 min-h-[600px]">
          <div>
            <BrandLogo size={38} />
            <h1 className="mt-8 text-4xl font-extrabold text-[#102443] leading-[1.15] font-[var(--font-heading)]">
              Join citizens making{' '}
              <span className="relative inline-block text-[#2457E6]">
                cities clearer.
                <SketchUnderline color="#FFBC42" strokeWidth={4} delay={0.2} className="-mt-1" />
              </span>
            </h1>
            <ul className="mt-6 space-y-3 text-sm text-[#263449]">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#16805B] shrink-0" />
                Submit voice or typed complaints in 8 Indian languages
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#16805B] shrink-0" />
                Attach photos with automatic ward/GPS detection
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#16805B] shrink-0" />
                Follow real-time progress with your unique Tracking ID
              </li>
            </ul>
          </div>

          <div className="mt-8">
            <img
              src={indianCityImg}
              alt="Illustrated Indian street and neighbourhood buildings"
              className="w-full h-auto max-h-56 object-contain mix-blend-multiply"
            />
          </div>
        </div>

        {/* Right Clean Form Card */}
        <div className="lg:col-span-6 max-w-md w-full mx-auto">
          <div className="rounded-3xl bg-white border border-[#E3E7EE] p-7 sm:p-9 shadow-md">
            <div className="mb-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2457E6]">
                Citizen Account
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-[#102443] font-[var(--font-heading)]">
                {t('auth.register_title')}
              </h2>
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
                <label htmlFor="reg-name" className="block text-xs font-semibold text-[#263449] mb-1.5">
                  {t('auth.name_label')}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#58677C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reg-name"
                    name="name"
                    type="text"
                    required
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Aarav Sharma"
                    className="input-paper pl-10 pr-4 py-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-xs font-semibold text-[#263449] mb-1.5">
                  {t('auth.email_label')}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#58677C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reg-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={form.email}
                    onChange={handleChange}
                    placeholder="aarav@example.com"
                    className="input-paper pl-10 pr-4 py-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-phone" className="block text-xs font-semibold text-[#263449] mb-1.5">
                  {t('auth.phone_label')}
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#58677C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reg-phone"
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+91 98765 43210"
                    className="input-paper pl-10 pr-4 py-3 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-pass" className="block text-xs font-semibold text-[#263449] mb-1.5">
                    {t('auth.password_label')}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#58677C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reg-pass"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={form.password}
                      onChange={handleChange}
                      placeholder="Min 6 chars"
                      className="input-paper pl-10 pr-9 py-3 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#58677C] hover:text-[#102443] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-confirm" className="block text-xs font-semibold text-[#263449] mb-1.5">
                    {t('auth.confirm_password_label')}
                  </label>
                  <input
                    id="reg-confirm"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={form.confirmPassword}
                    onChange={handleChange}
                    placeholder="Repeat password"
                    className="input-paper px-3.5 py-3 text-sm"
                  />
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
                    Creating account…
                  </>
                ) : (
                  <>
                    {t('auth.register_btn')}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-[#58677C]">
              {t('auth.already_have_account')}{' '}
              <Link to="/login" className="font-semibold text-[#2457E6] hover:underline">
                {t('auth.login_link')}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
