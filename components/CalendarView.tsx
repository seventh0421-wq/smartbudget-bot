
import React, { useState } from 'react';
import { Transaction } from '../types';

interface CalendarViewProps {
  transactions: Transaction[];
  goals: Record<string, number>;
}

const CalendarView: React.FC<CalendarViewProps> = ({ transactions, goals }) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const monthName = currentDate.toLocaleString('zh-TW', { month: 'long' });

  const days = [];
  const totalDays = daysInMonth(year, month);
  const startOffset = firstDayOfMonth(year, month);

  // Padding for start of month
  for (let i = 0; i < startOffset; i++) {
    days.push(null);
  }
  for (let i = 1; i <= totalDays; i++) {
    days.push(i);
  }

  const getDayTransactions = (day: number) => {
    return transactions.filter(t => {
      const d = new Date(t.date);
      return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day;
    });
  };

  // Fix: Explicitly type sum and g as numbers to resolve "Operator '+' cannot be applied to types 'unknown' and 'unknown'" error.
  const totalMonthlyGoal = Object.values(goals).reduce((sum: number, g: number) => sum + g, 0);
  const totalSpent = transactions
    .filter(t => t.type === 'expense' && new Date(t.date).getMonth() === month && new Date(t.date).getFullYear() === year)
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="bg-white p-6 rounded-3xl shadow-lg border border-pink-100">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">{year}年 {monthName}</h2>
          <p className="text-sm text-gray-500 mt-1">
            本月支出進度: ${totalSpent.toLocaleString()} / ${totalMonthlyGoal.toLocaleString()}
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={prevMonth} className="p-2 hover:bg-pink-50 rounded-full text-pink-500 transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          </button>
          <button onClick={nextMonth} className="p-2 hover:bg-pink-50 rounded-full text-pink-500 transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-px bg-pink-50 rounded-2xl overflow-hidden border border-pink-50">
        {['日', '一', '二', '三', '四', '五', '六'].map(d => (
          <div key={d} className="bg-pink-50 py-3 text-center text-xs font-bold text-pink-400 uppercase tracking-widest">
            {d}
          </div>
        ))}
        {days.map((day, idx) => {
          if (day === null) return <div key={`empty-${idx}`} className="bg-white h-24 md:h-32" />;
          
          const dayTx = getDayTransactions(day);
          const dailyIncome = dayTx.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
          const dailyExpense = dayTx.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

          return (
            <div key={day} className="bg-white h-24 md:h-32 p-2 border-t border-pink-50 hover:bg-pink-50/30 transition-colors relative group">
              <span className="text-sm font-medium text-gray-400 group-hover:text-pink-400 transition-colors">{day}</span>
              <div className="mt-1 space-y-1">
                {dailyIncome > 0 && (
                  <div className="text-[10px] md:text-xs font-bold text-green-500 bg-green-50 px-1 rounded truncate">
                    +${dailyIncome.toLocaleString()}
                  </div>
                )}
                {dailyExpense > 0 && (
                  <div className="text-[10px] md:text-xs font-bold text-red-400 bg-red-50 px-1 rounded truncate">
                    -${dailyExpense.toLocaleString()}
                  </div>
                )}
              </div>
              {dayTx.length > 0 && (
                <div className="absolute bottom-1 right-1 flex gap-0.5">
                  <div className="w-1 h-1 rounded-full bg-pink-300" />
                </div>
              )}
            </div>
          );
        })}
      </div>
      
      <div className="mt-6 flex flex-wrap gap-4 text-xs text-gray-400 italic">
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-green-500"></div> 收入總計
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-red-400"></div> 支出總計
        </div>
        <p className="ml-auto">💡 點擊上方箭頭可以切換月份喔！</p>
      </div>
    </div>
  );
};

export default CalendarView;
