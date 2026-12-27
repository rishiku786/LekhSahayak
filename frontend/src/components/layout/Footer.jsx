import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import BrandLogo from './BrandLogo';
import LanguageSwitcher from '../LanguageSwitcher';

const Footer = () => {
  const { t } = useTranslation();

  return (
    <footer className="bg-[#F8F5EC] border-t border-[#E3E7EE] text-[#263449]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
            <BrandLogo size={38} />
            <p className="text-sm text-[#58677C] max-w-sm leading-relaxed">
              {t('app.description')}
            </p>
            <div className="pt-1">
              <LanguageSwitcher />
            </div>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="font-heading text-sm font-bold text-[#102443]">Platform</h3>
            <ul className="space-y-2 text-sm text-[#58677C]">
              <li>
                <Link to="/" className="hover:text-[#2457E6] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/track" className="hover:text-[#2457E6] transition-colors">
                  {t('nav.track')}
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-[#2457E6] transition-colors">
                  {t('nav.register')}
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-[#2457E6] transition-colors">
                  {t('nav.login')}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="font-heading text-sm font-bold text-[#102443]">Project & Open Source</h3>
            <ul className="space-y-2 text-sm text-[#58677C]">
              <li>
                <a
                  href="https://github.com/rishiku786/LekhSahayak"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#2457E6] transition-colors"
                >
                  GitHub Repository (rishiku786/LekhSahayak)
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-[#2457E6] transition-colors">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-[#2457E6] transition-colors">
                  FAQ
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#E3E7EE] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs text-[#58677C]">
          <p>
            Built by <span className="font-semibold text-[#102443]">Team ByteCraft</span> &bull; LekhSahayak Civic Platform
          </p>
          <p className="font-medium text-[#102443]">Made in India for Indian Citizens</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
