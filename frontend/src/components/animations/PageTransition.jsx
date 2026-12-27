import React from 'react';
import { motion as Motion } from 'framer-motion';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const PageTransition = ({ children, className = '' }) => {
  const reducedMotion = useReducedMotion();

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <Motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </Motion.div>
  );
};

export default PageTransition;
