import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Search } from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import AnimatedHeading from '../animations/AnimatedHeading';
import SketchUnderline from '../animations/SketchUnderline';
import SketchArrow from '../animations/SketchArrow';
import AnimatedCounter from '../animations/AnimatedCounter';
import HeroIllustration from '../illustrations/HeroIllustration';

const Hero = () => {
  const { t } = useTranslation();
  const { isAuthenticated, user } = useAuth();

  const reportHref = isAuthenticated
    ? ['super_admin', 'department_head', 'officer'].includes(user?.role)
      ? '/admin'
      : '/complaint-form'
    : '/register';

  return (
    <section className="relative overflow-hidden bg-[#FFFCF5] pt-24 pb-16 lg:pt-28 lg:pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left Column — ~48% */}
          <div className="lg:col-span-6 space-y-6">
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#2457E6]">
              <span className="w-2 h-2 rounded-full bg-[#FFBC42]" />
              {t('landing.badge')}
            </p>

            <div className="space-y-2">
              <AnimatedHeading
                as="h1"
                scrollTriggered={false}
                className="text-hero-editorial"
                lines={[
                  <span key="l1" className="text-[#102443]">
                    Awaaz uthao.
                  </span>,
                  <span key="l2" className="text-[#2457E6] inline-block relative">
                    Problem{' '}
                    <span className="relative inline-block">
                      suljhao.
                      <SketchUnderline
                        color="#FFBC42"
                        strokeWidth={5}
                        delay={0.35}
                        showPencil
                        className="-mt-1"
                      />
                    </span>
                  </span>,
                ]}
              />
            </div>

            <p className="text-base sm:text-lg text-[#58677C] max-w-[48ch] leading-relaxed">
              Speak or type your civic issue in your language. LekhSahayak turns your words into a formal complaint and lets you track its progress.
            </p>

            <div className="relative flex flex-wrap items-center gap-3.5 pt-2">
              <Link to={reportHref} className="btn-primary group">
                <span>{t('nav.report_issue')}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>

              <Link to="/track" className="btn-secondary">
                <Search className="w-4 h-4 text-[#2457E6]" aria-hidden="true" />
                <span>{t('nav.track')}</span>
              </Link>

              <SketchArrow
                color="#102443"
                delay={0.65}
                className="hidden sm:inline-block -mt-8 -ml-1"
              />
            </div>

            {/* Verified Platform Capabilities Strip */}
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-5 pt-6 mt-4 border-t border-[#E3E7EE]">
              <div>
                <dt className="text-xs font-medium text-[#58677C]">{t('landing.stat_langs')}</dt>
                <dd className="font-heading text-2xl font-extrabold text-[#102443] mt-0.5">
                  <AnimatedCounter value={8} suffix="+" />
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#58677C]">{t('landing.stat_ai')}</dt>
                <dd className="font-heading text-2xl font-extrabold text-[#102443] mt-0.5">
                  <AnimatedCounter value={5} />
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#58677C]">{t('landing.stat_depts')}</dt>
                <dd className="font-heading text-2xl font-extrabold text-[#102443] mt-0.5">
                  <AnimatedCounter value={8} />
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#58677C]">{t('landing.stat_monitor')}</dt>
                <dd className="font-heading text-2xl font-extrabold text-[#2457E6] mt-0.5">
                  24/7
                </dd>
              </div>
            </dl>
          </div>

          {/* Right Column — ~52% */}
          <div className="lg:col-span-6">
            <HeroIllustration />
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
