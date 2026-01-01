
import React from 'react';

interface StatCardProps {
  title: string;
  value: number;
  icon: string;
  colorClass: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, colorClass }) => {
  return (
    <div className={`
      p-6 rounded-2xl bg-white border border-pink-100 shadow-sm
      transition-all duration-300 ease-out
      hover:shadow-xl hover:-translate-y-1.5 hover:scale-[1.02]
      cursor-default group
    `}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-2xl transition-transform duration-500 group-hover:scale-125 group-hover:rotate-12 inline-block">
          {icon}
        </span>
        <h3 className="text-gray-500 text-sm font-medium tracking-wide uppercase">{title}</h3>
      </div>
      <div className="flex items-baseline gap-1">
        <span className={`text-sm font-bold ${colorClass}`}>$</span>
        <p className={`text-3xl font-bold tracking-tight ${colorClass}`}>
          {value.toLocaleString()}
        </p>
      </div>
      <div className="mt-4 h-1 w-0 bg-pink-200 rounded-full transition-all duration-500 group-hover:w-full opacity-50" />
    </div>
  );
};

export default StatCard;
