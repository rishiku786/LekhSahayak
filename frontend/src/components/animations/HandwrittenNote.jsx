import React from 'react';

const HandwrittenNote = ({ children, className = '', rotate = -3 }) => {
  return (
    <span
      className={`font-hand inline-block text-xl sm:text-2xl font-bold select-none ${className}`}
      style={{
        color: '#2457E6',
        transform: `rotate(${rotate}deg)`,
      }}
    >
      {children}
    </span>
  );
};

export default HandwrittenNote;
