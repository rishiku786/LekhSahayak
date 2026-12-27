import React, { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Hero from '../components/landing/Hero';
import CategoryMarquee from '../components/landing/CategoryMarquee';
import HowItWorks from '../components/landing/HowItWorks';
import ScrollTextReveal from '../components/animations/ScrollTextReveal';
import SketchToColor from '../components/animations/SketchToColor';
import FeatureBento from '../components/landing/FeatureBento';
import ComplaintJourney from '../components/landing/ComplaintJourney';
import ProductPreview from '../components/landing/ProductPreview';
import FAQ from '../components/landing/FAQ';
import FinalCTA from '../components/landing/FinalCTA';
import Footer from '../components/layout/Footer';
import indianCityImg from '../assets/illustrations/indian-city.webp';
import { useReducedMotion } from '../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

const LandingPage = () => {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') return undefined;

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      touchMultiplier: 1.2,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) ScrollTrigger.refresh();
      });
    }

    return () => {
      cancelled = true;
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [reducedMotion]);

  return (
    <div className="min-h-screen bg-[#FFFCF5] text-[#102443]">
      <Hero />
      <CategoryMarquee />
      <HowItWorks />

      {/* Editorial Statement & Sketch-to-Color Signature Band */}
      <section className="py-16 lg:py-24 bg-[#FFFCF5] border-t border-[#E3E7EE]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <ScrollTextReveal
              text="Every voice deserves to be heard. Every civic complaint deserves clear attention."
              accentWords={['voice', 'heard', 'civic', 'clear', 'attention']}
              className="text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold tracking-tight leading-[1.18] font-[var(--font-heading)] text-[#B8C4D6]"
            />
            <p className="mt-5 text-sm sm:text-base text-[#58677C] max-w-xl leading-relaxed">
              Watch the sketch come alive as you scroll — turning raw neighbourhood notes into structured public records with transparent department ownership.
            </p>
          </div>
          <div className="lg:col-span-5">
            <SketchToColor
              colorSrc={indianCityImg}
              alt="Pencil sketch transforming into colored Indian city illustration"
              className="w-full"
            />
          </div>
        </div>
      </section>

      <FeatureBento />
      <ComplaintJourney />
      <ProductPreview />
      <FAQ />
      <FinalCTA />
      <Footer />
    </div>
  );
};

export default LandingPage;
