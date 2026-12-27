import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/useAuth';
import { useTranslation } from 'react-i18next';
import { ArrowRight, LogOut, Menu, X, PenLine, LayoutDashboard } from 'lucide-react';
import BrandLogo from './layout/BrandLogo';
import LanguageSwitcher from './LanguageSwitcher';

const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 18);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setIsMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
    setIsMenuOpen(false);
  };

  const getInitials = (name) => (name ? name.charAt(0).toUpperCase() : 'U');
  const isCitizen = user?.role === 'citizen';
  const isAdmin = user && ['super_admin', 'department_head', 'officer'].includes(user.role);
  const isHome = location.pathname === '/';

  const homeTarget = isAuthenticated ? (isAdmin ? '/admin' : '/complaint-form') : '/';

  const navLinkClass = (active) =>
    `relative text-sm font-semibold transition-colors py-1 whitespace-nowrap ${
      active ? 'text-[#2457E6]' : 'text-[#263449] hover:text-[#2457E6]'
    } group`;

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 border-b ${
        scrolled
          ? 'bg-[#FFFCF5]/92 backdrop-blur-md border-[#E3E7EE] shadow-xs'
          : 'bg-[#FFFCF5]/80 backdrop-blur-xs border-[#E3E7EE]/70'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className={`flex justify-between items-center transition-all duration-300 ${scrolled ? 'h-16' : 'h-[72px]'}`}>
          {/* Left: Brand Logo */}
          <Link to={homeTarget} className="flex items-center focus:outline-none rounded-lg" aria-label="LekhSahayak Home">
            <BrandLogo size={36} />
          </Link>

          {/* Center: Desktop Nav Links */}
          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-7">
            <Link to="/" className={navLinkClass(isHome)}>
              Home
              <span className="block h-[2.5px] bg-[#FFBC42] rounded-full scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-200" />
            </Link>
            {isHome ? (
              <>
                <a href="#how-it-works" className={navLinkClass(false)}>
                  How It Works
                  <span className="block h-[2.5px] bg-[#FFBC42] rounded-full scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-200" />
                </a>
                <a href="#features" className={navLinkClass(false)}>
                  Features
                  <span className="block h-[2.5px] bg-[#FFBC42] rounded-full scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-200" />
                </a>
                <Link to="/track" className={navLinkClass(location.pathname === '/track')}>
                  {t('nav.track')}
                  <span className="block h-[2.5px] bg-[#FFBC42] rounded-full scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-200" />
                </Link>
                <a href="#faq" className={navLinkClass(false)}>
                  FAQ
                  <span className="block h-[2.5px] bg-[#FFBC42] rounded-full scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-200" />
                </a>
              </>
            ) : (
              <>
                <Link to="/track" className={navLinkClass(location.pathname === '/track')}>
                  {t('nav.track')}
                  <span className="block h-[2.5px] bg-[#FFBC42] rounded-full scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-200" />
                </Link>
                {isCitizen && (
                  <Link to="/complaint-form" className={navLinkClass(location.pathname === '/complaint-form')}>
                    {t('nav.report_issue')}
                    <span className="block h-[2.5px] bg-[#FFBC42] rounded-full scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-200" />
                  </Link>
                )}
                {isAdmin && (
                  <Link to="/admin" className={navLinkClass(location.pathname.startsWith('/admin'))}>
                    {t('nav.dashboard')}
                    <span className="block h-[2.5px] bg-[#FFBC42] rounded-full scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-200" />
                  </Link>
                )}
              </>
            )}
          </nav>

          {/* Right: Language + Auth */}
          <div className="hidden md:flex items-center gap-3">
            <LanguageSwitcher />

            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                {isCitizen && (
                  <Link
                    to="/complaint-form"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#EAF3FF] text-[#2457E6] border border-[#BFDBFE] hover:bg-[#DCEBFF] transition-colors whitespace-nowrap"
                  >
                    <PenLine className="w-3.5 h-3.5" aria-hidden="true" />
                    {t('nav.report_issue')}
                  </Link>
                )}
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#EAF3FF] text-[#2457E6] border border-[#BFDBFE] hover:bg-[#DCEBFF] transition-colors whitespace-nowrap"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" aria-hidden="true" />
                    {t('nav.dashboard')}
                  </Link>
                )}
                <div className="flex items-center gap-2 pl-2 border-l border-[#E3E7EE]">
                  <div className="w-8 h-8 rounded-full bg-[#102443] text-[#FFFCF5] flex items-center justify-center text-xs font-bold">
                    {getInitials(user?.name)}
                  </div>
                  <span className="text-sm font-semibold text-[#102443] max-w-[100px] truncate">
                    {user?.name?.split(' ')[0]}
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="p-2 rounded-lg text-[#58677C] hover:text-[#C63737] hover:bg-[#FFE4D1]/50 transition-colors cursor-pointer"
                    aria-label={t('nav.logout')}
                    title={t('nav.logout')}
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <Link
                  to="/login"
                  className="px-3.5 py-2 text-sm font-bold text-[#102443] hover:text-[#2457E6] transition-colors whitespace-nowrap"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  className="btn-primary !py-2 !px-4 !text-sm group"
                >
                  <span>{t('nav.register')}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center gap-2.5">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={() => setIsMenuOpen((prev) => !prev)}
              aria-expanded={isMenuOpen}
              aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="p-2 rounded-xl border border-[#E3E7EE] bg-[#FFFFFF] text-[#102443] cursor-pointer"
            >
              {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isMenuOpen && (
          <Motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="md:hidden overflow-hidden bg-[#FFFCF5] border-b border-[#E3E7EE] shadow-md"
          >
            <div className="px-4 py-4 space-y-2">
              {[
                { label: 'Home', to: '/' },
                ...(isHome
                  ? [
                      { label: 'How It Works', href: '#how-it-works' },
                      { label: 'Features', href: '#features' },
                      { label: t('nav.track'), to: '/track' },
                      { label: 'FAQ', href: '#faq' },
                    ]
                  : [{ label: t('nav.track'), to: '/track' }]),
              ].map((item, idx) => (
                <Motion.div
                  key={item.label}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.04 }}
                >
                  {item.to ? (
                    <Link
                      to={item.to}
                      onClick={() => setIsMenuOpen(false)}
                      className="block px-3 py-2.5 rounded-xl text-sm font-bold text-[#102443] hover:bg-[#F8F5EC]"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <a
                      href={item.href}
                      onClick={() => setIsMenuOpen(false)}
                      className="block px-3 py-2.5 rounded-xl text-sm font-bold text-[#102443] hover:bg-[#F8F5EC]"
                    >
                      {item.label}
                    </a>
                  )}
                </Motion.div>
              ))}

              <div className="pt-2 mt-2 border-t border-[#E3E7EE] space-y-2">
                {isAuthenticated ? (
                  <>
                    {isCitizen && (
                      <Link
                        to="/complaint-form"
                        onClick={() => setIsMenuOpen(false)}
                        className="block px-3 py-2.5 rounded-xl text-sm font-bold bg-[#EAF3FF] text-[#2457E6]"
                      >
                        {t('nav.report_issue')}
                      </Link>
                    )}
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setIsMenuOpen(false)}
                        className="block px-3 py-2.5 rounded-xl text-sm font-bold bg-[#EAF3FF] text-[#2457E6]"
                      >
                        {t('nav.dashboard')}
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-bold text-[#C63737] hover:bg-[#FFE4D1]/50 flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      {t('nav.logout')}
                    </button>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Link
                      to="/login"
                      onClick={() => setIsMenuOpen(false)}
                      className="btn-secondary !py-2.5 !text-sm"
                    >
                      {t('nav.login')}
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setIsMenuOpen(false)}
                      className="btn-primary !py-2.5 !text-sm"
                    >
                      {t('nav.register')}
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </Motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
