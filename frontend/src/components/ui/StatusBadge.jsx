import React from 'react';

const STATUS_STYLES = {
  Pending: {
    bg: '#FEF3C7',
    text: '#92400E',
    border: '#FDE68A',
    dot: '#D97706',
  },
  'In Progress': {
    bg: '#EAF3FF',
    text: '#1746C5',
    border: '#BFDBFE',
    dot: '#2457E6',
  },
  Escalated: {
    bg: '#FFE4D1',
    text: '#9A3412',
    border: '#FDBA74',
    dot: '#EA580C',
  },
  Resolved: {
    bg: '#DDF5E9',
    text: '#16805B',
    border: '#A7F3D0',
    dot: '#16805B',
  },
  Closed: {
    bg: '#F1F5F9',
    text: '#334155',
    border: '#CBD5E1',
    dot: '#64748B',
  },
};

const StatusBadge = ({ status, label, className = '' }) => {
  const style = STATUS_STYLES[status] || STATUS_STYLES.Pending;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${className}`}
      style={{
        backgroundColor: style.bg,
        color: style.text,
        borderColor: style.border,
      }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: style.dot }} />
      {label || status}
    </span>
  );
};

export default StatusBadge;
