import React from 'react';

const StatsCard = ({ icon, title, value, desc, trend, alert = false }) => {
  return (
    <div
      className={`p-6 rounded-2xl flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 ${
        alert
          ? 'bg-[#FDF2F2] border border-[#F5C6C6]'
          : 'bg-white border border-[#E3E7EE]'
      } shadow-xs`}
    >
      <div className="flex justify-between items-start mb-4">
        <div
          className={`p-3 rounded-xl border ${
            alert
              ? 'bg-white border-[#F5C6C6]'
              : 'bg-[#F8F5EC] border-[#E3E7EE]'
          }`}
        >
          {icon}
        </div>
        {trend && (
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#DDF5E9] text-[#16805B] border border-[#BCE8D1]">
            {trend}
          </span>
        )}
      </div>

      <div>
        <h4 className="text-xs font-bold uppercase tracking-wider text-[#58677C] mb-1">
          {title}
        </h4>
        <div className="flex items-baseline gap-2">
          <p
            className={`text-3xl font-extrabold tabular-nums font-[var(--font-heading)] ${
              alert ? 'text-[#C63737]' : 'text-[#102443]'
            }`}
          >
            {value}
          </p>
          {desc && <p className="text-xs font-medium text-[#58677C]">{desc}</p>}
        </div>
      </div>
    </div>
  );
};

export default StatsCard;
