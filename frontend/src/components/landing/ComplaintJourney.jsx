import React, { useRef, useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import AnimatedHeading from '../animations/AnimatedHeading';
import HandwrittenNote from '../animations/HandwrittenNote';
import SketchCheck from '../animations/SketchCheck';
import indianCityImg from '../../assets/illustrations/indian-city.webp';
import departmentImg from '../../assets/illustrations/department-building.webp';
import resolvedImg from '../../assets/illustrations/resolved-complaint.webp';

gsap.registerPlugin(ScrollTrigger);

const ComplaintJourney = () => {
  const sectionRef = useRef(null);
  const routePathRef = useRef(null);
  const planeRef = useRef(null);
  const nodesRef = useRef([]);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const path = routePathRef.current;
    const plane = planeRef.current;
    if (!path || !plane || !sectionRef.current) return undefined;

    const length = path.getTotalLength();

    if (reducedMotion) {
      path.style.strokeDasharray = `${length}`;
      path.style.strokeDashoffset = '0';
      const endPt = path.getPointAtLength(length);
      plane.setAttribute('transform', `translate(${endPt.x - 14}, ${endPt.y - 14})`);
      return undefined;
    }

    const ctx = gsap.context(() => {
      gsap.set(path, {
        strokeDasharray: length,
        strokeDashoffset: length,
      });

      const progressObj = { value: 0 };
      gsap.to(progressObj, {
        value: 1,
        ease: 'none',
        onUpdate: () => {
          const dist = length * progressObj.value;
          path.style.strokeDashoffset = `${length - dist}`;
          const pt = path.getPointAtLength(dist);
          const ahead = path.getPointAtLength(Math.min(length, dist + 2));
          const angle = (Math.atan2(ahead.y - pt.y, ahead.x - pt.x) * 180) / Math.PI;
          plane.setAttribute('transform', `translate(${pt.x}, ${pt.y}) rotate(${angle})`);
        },
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 65%',
          end: 'bottom 75%',
          scrub: 0.5,
        },
      });

      gsap.from(nodesRef.current, {
        y: 20,
        opacity: 0,
        stagger: 0.14,
        duration: 0.65,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 72%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="complaint-journey"
      ref={sectionRef}
      className="py-20 lg:py-28 bg-[#FFFCF5] overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <HandwrittenNote rotate={-1.5}>Conceptual Route Map</HandwrittenNote>
          <AnimatedHeading
            as="h2"
            className="text-section-editorial mt-2"
            lines={[
              <span key="cj1" className="text-[#102443]">
                See where your{' '}
                <span className="text-[#2457E6]">complaint goes.</span>
              </span>,
            ]}
          />
          <p className="mt-4 text-sm sm:text-base text-[#58677C] leading-relaxed">
            Follow how an everyday neighbourhood problem moves from a citizen&apos;s phone to the relevant municipal desk and onto a verifiable public timeline.
          </p>
        </div>

        {/* Illustrated Map Container */}
        <div className="relative rounded-3xl bg-white border border-[#E3E7EE] p-6 sm:p-10 shadow-md">
          {/* Desktop Curved Motion Path SVG Overlay */}
          <svg
            viewBox="0 0 1000 130"
            className="hidden md:block w-full h-24 mb-2 overflow-visible pointer-events-none"
            aria-hidden="true"
          >
            <path
              d="M140 85 C310 15, 390 115, 500 65 C610 15, 700 105, 860 55"
              fill="none"
              stroke="#E3E7EE"
              strokeWidth="4"
              strokeDasharray="8 8"
              strokeLinecap="round"
            />
            <path
              ref={routePathRef}
              d="M140 85 C310 15, 390 115, 500 65 C610 15, 700 105, 860 55"
              fill="none"
              stroke="#2457E6"
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* Travelling Paper Plane */}
            <g ref={planeRef} transform="translate(140, 85)">
              <polygon
                points="-14,-9 16,0 -14,9 -8,0"
                fill="#FFBC42"
                stroke="#102443"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </g>
          </svg>

          {/* 3 Illustrated Landmarks */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
            {/* Stop 1: Citizen's Street */}
            <div
              ref={(el) => {
                nodesRef.current[0] = el;
              }}
              className="rounded-2xl bg-[#FFFCF5] border border-[#E3E7EE] p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#EAF3FF] text-[#2457E6]">
                    01. Neighbourhood Pin
                  </span>
                  <span className="w-3 h-3 rounded-full bg-[#2457E6]" />
                </div>
                <div className="h-44 flex items-center justify-center overflow-hidden rounded-xl bg-white border border-[#E3E7EE] p-2">
                  <img
                    src={indianCityImg}
                    alt="Illustrated Indian street and neighbourhood houses"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-auto object-contain mix-blend-multiply"
                  />
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-lg font-bold text-[#102443]">Citizen Files Report</h3>
                <p className="mt-1 text-sm text-[#58677C]">
                  Voice or text description, optional images, and location coordinates form a timestamped record.
                </p>
              </div>
            </div>

            {/* Stop 2: Municipal Department Desk */}
            <div
              ref={(el) => {
                nodesRef.current[1] = el;
              }}
              className="rounded-2xl bg-[#F8F5EC] border border-[#E3E7EE] p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#FFF6DF] text-[#9A5B00]">
                    02. Department Queue
                  </span>
                  <span className="w-3 h-3 rounded-full bg-[#FFBC42]" />
                </div>
                <div className="h-44 flex items-center justify-center overflow-hidden rounded-xl bg-white border border-[#E3E7EE] p-2">
                  <img
                    src={departmentImg}
                    alt="Illustrated civic municipal office building"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-auto object-contain mix-blend-multiply"
                  />
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-lg font-bold text-[#102443]">Assigned to Department</h3>
                <p className="mt-1 text-sm text-[#58677C]">
                  Officers and department heads view priority, translated details, audit trail, and SLA countdown.
                </p>
              </div>
            </div>

            {/* Stop 3: Public Status & Resolution Proof */}
            <div
              ref={(el) => {
                nodesRef.current[2] = el;
              }}
              className="rounded-2xl bg-[#DDF5E9]/45 border border-[#BCE8D1] p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#DDF5E9] text-[#16805B]">
                    03. Public Tracking
                  </span>
                  <SketchCheck size={28} scrollTriggered />
                </div>
                <div className="h-44 flex items-center justify-center overflow-hidden rounded-xl bg-white border border-[#BCE8D1] p-2">
                  <img
                    src={resolvedImg}
                    alt="Illustrated repaired civic streetlight with happy neighbourhood check"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-auto object-contain mix-blend-multiply"
                  />
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-lg font-bold text-[#102443]">Timeline & Feedback</h3>
                <p className="mt-1 text-sm text-[#58677C]">
                  Resolution proof photos and status updates appear on the public tracking page for citizen verification.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ComplaintJourney;
