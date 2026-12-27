import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import AnimatedHeading from '../animations/AnimatedHeading';
import SketchUnderline from '../animations/SketchUnderline';
import CityIllustration from '../illustrations/CityIllustration';

const FinalCTA = () => {
  const { isAuthenticated, user } = useAuth();

  const reportHref = isAuthenticated
    ? ['super_admin', 'department_head', 'officer'].includes(user?.role)
      ? '/admin'
      : '/complaint-form'
    : '/register';

  return (
    <section className="relative overflow-hidden bg-[#EAF3FF] border-t border-[#CFE2FF] pt-20 pb-8 lg:pt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto text-center">
          <AnimatedHeading
            as="h2"
            className="text-section-editorial"
            lines={[
              <span key="cta1" className="text-[#102443]">Small actions.</span>,
              <span key="cta2" className="text-[#2457E6]">
                Better{' '}
                <span className="relative inline-block">
                  neighbourhoods.
                  <SketchUnderline color="#FFBC42" strokeWidth={5} scrollTriggered className="-mt-1" />
                </span>
              </span>,
            ]}
          />

          <p className="mt-5 text-base sm:text-lg text-[#263449] max-w-xl mx-auto leading-relaxed">
            Report an issue and stay informed about its progress. Voice or text, in your own language.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Link to={reportHref} className="btn-primary w-full sm:w-auto px-7 py-3.5 text-base group">
              Report an Issue
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link to="/track" className="btn-secondary w-full sm:w-auto px-6 py-3.5 text-base bg-white">
              <Search className="w-4 h-4 text-[#2457E6]" />
              Track Complaint
            </Link>
          </div>
        </div>

        {/* Illustrated Landscape Horizon */}
        <div className="mt-12 max-w-4xl mx-auto">
          <CityIllustration showSkyElements />
        </div>
      </div>
    </section>
  );
};

export default FinalCTA;
