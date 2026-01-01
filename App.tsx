
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, 
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';
import { BudgetData, CategoryItem, Transaction } from './types';
import { getSmartAdvice } from './services/geminiService';
import StatCard from './components/StatCard';
import CalendarView from './components/CalendarView';

const COLORS = ['#FF8042', '#0088FE', '#00C49F', '#FFBB28', '#FF6384', '#9B59B6'];

const EXPENSE_CATEGORIES = ['飲食', '購物', '娛樂', '交通', '住屋', '其他'];
const INCOME_CATEGORIES = ['薪水', '獎金', '投資', '其他'];

const App: React.FC = () => {
  // --- State ---
  const [viewMode, setViewMode] = useState<'dashboard' | 'calendar'>('dashboard');
  const [transactions, setTransactions] = useState<Transaction[]>([
    { id: '1', type: 'income', amount: 45000, category: '薪水', description: '本月薪資', date: new Date().toISOString() },
    { id: '2', type: 'expense', amount: 9000, category: '飲食', description: '平日餐費', date: new Date().toISOString() },
    { id: '3', type: 'expense', amount: 5000, category: '購物', description: '買新衣服', date: new Date().toISOString() },
    { id: '4', type: 'expense', amount: 3500, category: '娛樂', description: '看電影與聚餐', date: new Date().toISOString() },
    { id: '5', type: 'expense', amount: 15000, category: '住屋', description: '房租', date: new Date().toISOString() },
  ]);

  const [goals, setGoals] = useState<Record<string, number>>({
    '飲食': 10000,
    '購物': 6000,
    '娛樂': 4000,
    '交通': 3000,
  });

  const [form, setForm] = useState({
    type: 'expense' as 'income' | 'expense',
    amount: '',
    category: EXPENSE_CATEGORIES[0],
    description: ''
  });

  const [editingTransactionId, setEditingTransactionId] = useState<string | null>(null);
  const [editingGoal, setEditingGoal] = useState<{ category: string, value: string } | null>(null);
  const [advice, setAdvice] = useState<string>("正在分析您的收支與目標，準備貼心建議中... ✨");
  const [isLoadingAdvice, setIsLoadingAdvice] = useState<boolean>(false);

  // --- Derived Data (Calculated Stats) ---
  const budgetStats = useMemo((): BudgetData => {
    const totalIncome = transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const totalExpense = transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const categoryMap: Record<string, number> = {};
    let fixedExpense = 0;
    let variableExpense = 0;

    transactions.filter(t => t.type === 'expense').forEach(t => {
      categoryMap[t.category] = (categoryMap[t.category] || 0) + t.amount;
      if (t.category === '住屋') fixedExpense += t.amount;
      else variableExpense += t.amount;
    });

    const topCategoriesStr = Object.entries(categoryMap)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([name, val]) => `${name}: ${val}`)
      .join(', ');

    return {
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      fixedExpense,
      variableExpense,
      topCategories: topCategoriesStr || "尚無支出資料",
      goals
    };
  }, [transactions, goals]);

  const categoryChartData = useMemo(() => {
    const map: Record<string, number> = {};
    transactions.filter(t => t.type === 'expense').forEach(t => {
      map[t.category] = (map[t.category] || 0) + t.amount;
    });
    return Object.entries(map).map(([name, value]) => ({ 
      name, 
      value,
      goal: goals[name] || 0
    }));
  }, [transactions, goals]);

  // --- Handlers ---
  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.amount || parseFloat(form.amount) <= 0) return;

    if (editingTransactionId) {
      setTransactions(transactions.map(t => 
        t.id === editingTransactionId 
          ? { ...t, type: form.type, amount: parseFloat(form.amount), category: form.category, description: form.description || form.category }
          : t
      ));
      setEditingTransactionId(null);
    } else {
      const newTransaction: Transaction = {
        id: Date.now().toString(),
        type: form.type,
        amount: parseFloat(form.amount),
        category: form.category,
        description: form.description || form.category,
        date: new Date().toISOString()
      };
      setTransactions([newTransaction, ...transactions]);
    }

    setForm({
      type: 'expense',
      amount: '',
      category: EXPENSE_CATEGORIES[0],
      description: ''
    });
  };

  const handleEditTransaction = (t: Transaction) => {
    setEditingTransactionId(t.id);
    setForm({
      type: t.type,
      amount: t.amount.toString(),
      category: t.category,
      description: t.description
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setViewMode('dashboard'); // Ensure we are on dashboard to see the form
  };

  const handleCancelEdit = () => {
    setEditingTransactionId(null);
    setForm({
      type: 'expense',
      amount: '',
      category: EXPENSE_CATEGORIES[0],
      description: ''
    });
  };

  const deleteTransaction = (id: string) => {
    if (confirm('確定要刪除這筆紀錄嗎？ 🥺')) {
      setTransactions(transactions.filter(t => t.id !== id));
      if (editingTransactionId === id) {
        handleCancelEdit();
      }
    }
  };

  const handleUpdateGoal = () => {
    if (editingGoal) {
      setGoals({
        ...goals,
        [editingGoal.category]: parseFloat(editingGoal.value) || 0
      });
      setEditingGoal(null);
    }
  };

  const fetchAdvice = useCallback(async () => {
    setIsLoadingAdvice(true);
    const result = await getSmartAdvice(budgetStats);
    setAdvice(result);
    setIsLoadingAdvice(false);
  }, [budgetStats]);

  useEffect(() => {
    fetchAdvice();
  }, []);

  return (
    <div className="min-h-screen bg-[#fffaf0] pb-12">
      <header className="kawaii-gradient pt-12 pb-24 px-4 text-center">
        <h1 className="text-4xl font-bold text-pink-600 mb-2">SmartBudget Bot ✨</h1>
        <p className="text-pink-500 font-medium">您的超可愛貼心理財小助手！</p>
      </header>

      <main className="max-w-5xl mx-auto -mt-16 px-4 space-y-8">
        
        {/* Statistics Grid */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard title="本月收入" value={budgetStats.totalIncome} icon="💰" colorClass="text-green-600" />
          <StatCard title="本月支出" value={budgetStats.totalExpense} icon="💸" colorClass="text-red-500" />
          <StatCard title="剩餘結餘" value={budgetStats.balance} icon="⭐" colorClass="text-blue-600" />
        </section>

        {/* View Toggle */}
        <div className="flex justify-center">
          <div className="inline-flex bg-white p-1 rounded-2xl shadow-sm border border-pink-100">
            <button 
              onClick={() => setViewMode('dashboard')}
              className={`px-6 py-2 rounded-xl font-bold transition-all ${viewMode === 'dashboard' ? 'bg-pink-500 text-white shadow-md' : 'text-gray-400 hover:text-pink-400'}`}
            >
              儀表板
            </button>
            <button 
              onClick={() => setViewMode('calendar')}
              className={`px-6 py-2 rounded-xl font-bold transition-all ${viewMode === 'calendar' ? 'bg-pink-500 text-white shadow-md' : 'text-gray-400 hover:text-pink-400'}`}
            >
              月曆視圖
            </button>
          </div>
        </div>

        {viewMode === 'dashboard' ? (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Transaction Form */}
              <section className={`bg-white p-6 rounded-3xl shadow-lg border-2 h-fit lg:col-span-1 transition-all ${editingTransactionId ? 'border-pink-400 ring-2 ring-pink-100' : 'border-pink-100'}`}>
                <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="bg-pink-100 p-2 rounded-lg text-lg">📝</span> 
                    {editingTransactionId ? '編輯紀錄' : '記帳囉'}
                  </div>
                  {editingTransactionId && (
                    <button 
                      onClick={handleCancelEdit}
                      className="text-xs text-gray-400 hover:text-pink-500 underline"
                    >
                      取消編輯
                    </button>
                  )}
                </h2>
                <form onSubmit={handleSubmitForm} className="space-y-4">
                  <div className="flex bg-gray-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setForm({...form, type: 'expense', category: form.type === 'income' ? EXPENSE_CATEGORIES[0] : form.category})}
                      className={`flex-1 py-2 rounded-lg font-bold transition-all ${form.type === 'expense' ? 'bg-pink-500 text-white shadow-sm' : 'text-gray-500'}`}
                    >
                      支出
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm({...form, type: 'income', category: form.type === 'expense' ? INCOME_CATEGORIES[0] : form.category})}
                      className={`flex-1 py-2 rounded-lg font-bold transition-all ${form.type === 'income' ? 'bg-green-500 text-white shadow-sm' : 'text-gray-500'}`}
                    >
                      收入
                    </button>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">金額 (台幣)</label>
                    <input
                      type="number"
                      required
                      value={form.amount}
                      onChange={(e) => setForm({...form, amount: e.target.value})}
                      className="w-full px-4 py-2 rounded-xl border-2 border-gray-100 focus:border-pink-300 focus:outline-none"
                      placeholder="0"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">分類</label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm({...form, category: e.target.value})}
                      className="w-full px-4 py-2 rounded-xl border-2 border-gray-100 focus:border-pink-300 focus:outline-none bg-white"
                    >
                      {(form.type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES).map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">備註</label>
                    <input
                      type="text"
                      value={form.description}
                      onChange={(e) => setForm({...form, description: e.target.value})}
                      className="w-full px-4 py-2 rounded-xl border-2 border-gray-100 focus:border-pink-300 focus:outline-none"
                      placeholder="買了什麼呢？"
                    />
                  </div>

                  <div className="pt-2 space-y-2">
                    <button
                      type="submit"
                      className={`w-full py-3 rounded-xl font-bold text-white shadow-md transition-all active:scale-95 ${form.type === 'expense' ? 'bg-pink-500 hover:bg-pink-600' : 'bg-green-500 hover:bg-green-600'}`}
                    >
                      {editingTransactionId ? '更新紀錄 ✨' : '儲存紀錄 ✨'}
                    </button>
                    {editingTransactionId && (
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="w-full py-2 rounded-xl font-medium text-gray-400 hover:bg-gray-50 transition-all border border-transparent hover:border-gray-200"
                      >
                        放棄更改
                      </button>
                    )}
                  </div>
                </form>
              </section>

              {/* Budget Goals & Progress */}
              <section className="bg-white p-6 rounded-3xl shadow-lg border border-pink-100 lg:col-span-2 overflow-hidden flex flex-col">
                <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="bg-yellow-100 p-2 rounded-lg text-lg">🎯</span> 預算目標進度
                  </div>
                  <span className="text-xs font-normal text-gray-400">點擊目標金額可進行修改</span>
                </h2>
                
                <div className="space-y-6 overflow-y-auto pr-2 custom-scrollbar">
                  {EXPENSE_CATEGORIES.map((cat, idx) => {
                    const spent = categoryChartData.find(d => d.name === cat)?.value || 0;
                    const goal = goals[cat] || 0;
                    const percent = goal > 0 ? Math.min((spent / goal) * 100, 100) : 0;
                    const isOver = goal > 0 && spent > goal;

                    return (
                      <div key={cat} className="space-y-2">
                        <div className="flex justify-between items-end">
                          <div>
                            <span className="font-bold text-gray-700">{cat}</span>
                            {isOver && <span className="ml-2 text-xs text-red-500 font-bold animate-pulse">⚠️ 已超支！</span>}
                          </div>
                          <div className="text-right">
                            <span className="text-sm font-bold text-gray-800">${spent.toLocaleString()}</span>
                            <span className="text-xs text-gray-400 mx-1">/</span>
                            {editingGoal?.category === cat ? (
                              <div className="inline-flex items-center gap-1">
                                <input 
                                  autoFocus
                                  type="number" 
                                  className="w-20 px-1 border-b-2 border-pink-300 outline-none text-xs"
                                  value={editingGoal.value}
                                  onChange={(e) => setEditingGoal({...editingGoal, value: e.target.value})}
                                  onBlur={handleUpdateGoal}
                                  onKeyDown={(e) => e.key === 'Enter' && handleUpdateGoal()}
                                />
                              </div>
                            ) : (
                              <span 
                                onClick={() => setEditingGoal({ category: cat, value: goal.toString() })}
                                className="text-xs text-pink-400 cursor-pointer hover:underline"
                              >
                                ${goal > 0 ? goal.toLocaleString() : '設定目標'}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
                          <div 
                            className={`h-full transition-all duration-500 rounded-full ${isOver ? 'bg-red-500' : percent > 80 ? 'bg-yellow-400' : 'bg-pink-400'}`}
                            style={{ width: `${percent}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* AI Advice Section */}
            <section className="bg-white p-8 rounded-3xl shadow-lg border-2 border-pink-200 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-2 h-full bg-pink-400"></div>
              <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-pink-100 rounded-full flex items-center justify-center text-2xl animate-bounce">💖</div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-800">小助手的真心話</h2>
                    <p className="text-sm text-gray-500">正在檢查您的預算執行狀況...</p>
                  </div>
                </div>
                <button 
                  onClick={fetchAdvice}
                  disabled={isLoadingAdvice}
                  className="px-6 py-2 bg-pink-500 hover:bg-pink-600 disabled:bg-pink-300 text-white font-bold rounded-xl shadow-md transition-all active:scale-95 text-sm"
                >
                  {isLoadingAdvice ? "正在分析預算..." : "更新建議 ✨"}
                </button>
              </div>
              
              <div className="bg-pink-50 rounded-2xl p-6 min-h-[100px] whitespace-pre-wrap leading-relaxed text-gray-700">
                {isLoadingAdvice ? (
                  <div className="flex items-center justify-center space-x-2 animate-pulse h-20">
                    <div className="w-3 h-3 bg-pink-400 rounded-full"></div>
                    <div className="w-3 h-3 bg-pink-400 rounded-full"></div>
                    <div className="w-3 h-3 bg-pink-400 rounded-full"></div>
                  </div>
                ) : (
                  advice
                )}
              </div>
            </section>

            {/* Bottom Grid: Charts & History */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <section className="bg-white p-6 rounded-3xl shadow-lg border border-pink-100 flex flex-col h-[450px]">
                <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                  <span className="bg-blue-100 p-2 rounded-lg text-lg">🕒</span> 收支明細
                </h2>
                <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                  {transactions.length === 0 ? (
                    <div className="text-center py-12 text-gray-400 italic">尚未有紀錄喔！💖</div>
                  ) : (
                    transactions.map(t => (
                      <div 
                        key={t.id} 
                        className={`flex items-center justify-between p-4 rounded-2xl transition-all group border-2 ${editingTransactionId === t.id ? 'bg-pink-50 border-pink-300 scale-[1.02]' : 'bg-gray-50 border-transparent hover:bg-pink-50'}`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${t.type === 'income' ? 'bg-green-400' : 'bg-pink-300'}`}>
                            {t.category[0]}
                          </div>
                          <div>
                            <p className="font-bold text-gray-800 text-sm">{t.description}</p>
                            <p className="text-[10px] text-gray-400 uppercase">{new Date(t.date).toLocaleDateString()} · {t.category}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`font-bold text-sm ${t.type === 'income' ? 'text-green-600' : 'text-red-500'}`}>
                            {t.type === 'income' ? '+' : '-'}${t.amount.toLocaleString()}
                          </span>
                          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
                            <button 
                              onClick={() => handleEditTransaction(t)}
                              className="text-blue-400 hover:text-blue-600 transition-all text-sm p-1"
                              title="編輯"
                            >
                              ✏️
                            </button>
                            <button 
                              onClick={() => deleteTransaction(t.id)}
                              className="text-gray-300 hover:text-red-400 transition-all text-sm p-1"
                              title="刪除"
                            >
                              🗑️
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>

              <section className="bg-white p-6 rounded-3xl shadow-lg border border-pink-100 h-[450px]">
                 <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <span>📊</span> 支出構成圖
                </h3>
                <div className="h-[350px]">
                  {categoryChartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryChartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={70}
                          outerRadius={100}
                          paddingAngle={5}
                          dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        >
                          {categoryChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ borderRadius: '15px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-gray-400 italic">快開始記帳吧！</div>
                  )}
                </div>
              </section>
            </div>
          </>
        ) : (
          <CalendarView transactions={transactions} goals={goals} />
        )}
      </main>

      <footer className="mt-12 pb-8 text-center text-gray-400 text-sm">
        <p>© 2024 SmartBudget Bot - 讓夢想透過存錢更近一步 💖</p>
      </footer>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #ffd1dc; border-radius: 10px; }
        input[type=number]::-webkit-inner-spin-button, 
        input[type=number]::-webkit-outer-spin-button { 
          -webkit-appearance: none; 
          margin: 0; 
        }
      `}</style>
    </div>
  );
};

export default App;
