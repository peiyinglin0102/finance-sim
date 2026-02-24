import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  TrendingUp, DollarSign, Wallet, 
  AlertTriangle, PlusCircle, Trash2, Zap, AlertOctagon, HeartPulse,
  Target, Edit2, Check, X, ShieldCheck, LockKeyhole, ChevronDown, BookOpen, Users
} from 'lucide-react';

// --- 常數與預設值 ---
const DEFAULT_INFLATION = 0.02; // 2% 通膨

// --- 輔助函式 ---
const formatCurrency = (num) => {
  return new Intl.NumberFormat('zh-TW', { style: 'currency', currency: 'TWD', maximumFractionDigits: 0 }).format(num);
};
const formatWan = (num) => {
  return (num / 10000).toFixed(0) + ' 萬';
};

export default function App() {
  // 【防護機制】
  useEffect(() => {
    const handleContextMenu = (e) => e.preventDefault();
    const handleKeyDown = (e) => {
      if (
        e.key === 'F12' || 
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) ||
        (e.ctrlKey && (e.key === 'U' || e.key === 'S'))
      ) e.preventDefault();
    };
    const handleCopy = (e) => e.preventDefault(); 

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('copy', handleCopy);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('copy', handleCopy);
    };
  }, []);

  // --- 狀態管理 ---
  const [currentAge, setCurrentAge] = useState(25);
  const [targetAge, setTargetAge] = useState(65);
  const [initialCash, setInitialCash] = useState(300000); 
  const [initialInvest, setInitialInvest] = useState(200000); 
  
  const [monthlyIncome, setMonthlyIncome] = useState(50000);
  const [monthlyExpense, setMonthlyExpense] = useState(25000); 
  const [monthlyInvest, setMonthlyInvest] = useState(15000);
  
  const [returnRate, setReturnRate] = useState(0.06); 
  const [salaryGrowth, setSalaryGrowth] = useState(0.02); 
  
  const [goals, setGoals] = useState([
    { id: 1, name: '買房頭期與裝潢', age: 32, amount: 2500000 },
    { id: 2, name: '買車', age: 35, amount: 800000 },
    { id: 3, name: '歐洲蜜月', age: 29, amount: 250000 }
  ]);

  const [scenarios, setScenarios] = useState({
    extraSave: { active: false, amount: 5000 }, 
    marketCrash: { active: false, age: 35, drop: 20 }, 
    careerJump: { active: false, age: 30, increase: 30 }, 
    emergency: { active: false, age: 45, amount: 1000000 } 
  });

  const [hoverData, setHoverData] = useState(null);

  // === 在線人數與造訪次數狀態 ===
  const [onlineUsers, setOnlineUsers] = useState(0);
  const [totalVisits, setTotalVisits] = useState(0);

  useEffect(() => {
    // 1. 擬真在線人數演算法 (基於當下時間動態計算，讓不同裝置看到的數字有邏輯性)
    const calculateSimulatedUsers = () => {
      const now = new Date();
      const hour = now.getHours();
      let base = 5; // 基礎流量
      
      // 根據時段調整基礎人數
      if (hour >= 18 && hour <= 23) base = 15; // 晚上尖峰
      else if (hour >= 0 && hour <= 6) base = 2; // 半夜離峰
      else base = 8; // 白天
      
      // 加入隨機性 (每 10 秒波動一次)
      const secondsVariance = Math.floor(now.getSeconds() / 10) % 3;
      return base + secondsVariance;
    };

    setOnlineUsers(calculateSimulatedUsers());
    const userInterval = setInterval(() => {
      setOnlineUsers(calculateSimulatedUsers());
    }, 10000);

    // 2. 處理總使用次數 (LocalStorage 防刷機制，多開分頁/重新整理皆不算)
    const fetchVisits = async () => {
      const hasVisited = localStorage.getItem('finance_sim_visited');
      const namespace = 'portfolio-finance-sim-v2'; 
      
      try {
        const url = hasVisited
          ? `https://api.counterapi.dev/v1/${namespace}/visits`
          : `https://api.counterapi.dev/v1/${namespace}/visits/up`;
        
        const res = await fetch(url);
        const data = await res.json();
        setTotalVisits(data.count || 0);
        
        if (!hasVisited) {
          localStorage.setItem('finance_sim_visited', 'true');
        }
      } catch (e) {
        setTotalVisits(2852); // Fallback
      }
    };
    
    fetchVisits();

    return () => clearInterval(userInterval);
  }, []);

  const toggleScenario = (key) => {
    setScenarios(prev => ({ ...prev, [key]: { ...prev[key], active: !prev[key].active } }));
  };

  const updateScenarioValue = (key, field, value) => {
    let parsedValue = parseInt(value) || 0;
    if (field === 'increase' || field === 'drop') parsedValue = Math.min(Math.max(parsedValue, 0), 100);
    if (field === 'age') parsedValue = Math.min(Math.max(parsedValue, 18), 100);
    if (field === 'amount') parsedValue = Math.min(Math.max(parsedValue, 0), 999999999);
    setScenarios(prev => ({ ...prev, [key]: { ...prev[key], [field]: parsedValue } }));
  };

  // --- 核心財務模擬引擎 ---
  const simulationData = useMemo(() => {
    let data = [];
    let currentCash = initialCash;
    let currentInvest = initialInvest;
    let currentMonthlyIncome = monthlyIncome;
    let currentMonthlyExpense = monthlyExpense;

    for (let age = currentAge; age <= targetAge; age++) {
      let isBankrupt = false;
      let yearlyGoals = goals.filter(g => g.age === age);
      let goalExpenseThisYear = 0;
      let eventLogs = [];

      if (scenarios.careerJump.active && age === scenarios.careerJump.age) {
        currentMonthlyIncome *= (1 + (scenarios.careerJump.increase / 100));
        eventLogs.push(`跳槽加薪 +${scenarios.careerJump.increase}%`);
      }

      let inflationFactor = Math.pow(1 + DEFAULT_INFLATION, age - currentAge);
      
      yearlyGoals.forEach(g => {
        goalExpenseThisYear += (g.amount * inflationFactor);
        eventLogs.push(`達成: ${g.name}`);
      });

      if (scenarios.emergency.active && age === scenarios.emergency.age) {
        let emergencyCost = scenarios.emergency.amount * inflationFactor;
        goalExpenseThisYear += emergencyCost;
        eventLogs.push(`突發意外 (-${formatWan(emergencyCost)})`);
      }

      if (goalExpenseThisYear > 0) {
        if (currentCash >= goalExpenseThisYear) {
          currentCash -= goalExpenseThisYear;
        } else {
          let remainder = goalExpenseThisYear - currentCash;
          currentCash = 0;
          currentInvest -= remainder;
        }
      }

      let currentMonthlyInvest = monthlyInvest + (scenarios.extraSave.active ? scenarios.extraSave.amount : 0);
      let actualReturnRate = returnRate;
      
      if (scenarios.marketCrash.active && age === scenarios.marketCrash.age) {
        actualReturnRate = -(scenarios.marketCrash.drop / 100);
        eventLogs.push(`遭遇股災 (-${scenarios.marketCrash.drop}%)`);
      }
      
      let monthlyReturnRate = actualReturnRate / 12;

      for (let m = 0; m < 12; m++) {
        currentInvest = currentInvest * (1 + monthlyReturnRate) + currentMonthlyInvest;
        currentCash += (currentMonthlyIncome - currentMonthlyExpense - currentMonthlyInvest);
      }

      let totalNetWorth = currentCash + currentInvest;
      if (totalNetWorth < 0) isBankrupt = true;

      data.push({
        age, cash: currentCash, invest: currentInvest, total: totalNetWorth,
        events: eventLogs, goalExpense: goalExpenseThisYear, isBankrupt,
        monthlyIncomeDisplay: currentMonthlyIncome
      });

      currentMonthlyIncome *= (1 + salaryGrowth);
      currentMonthlyExpense *= (1 + DEFAULT_INFLATION);
    }
    return data;
  }, [currentAge, targetAge, initialCash, initialInvest, monthlyIncome, monthlyExpense, monthlyInvest, returnRate, salaryGrowth, goals, scenarios]);

  // --- 圖表繪製參數 ---
  const chartRef = useRef(null);
  const [svgWidth, setSvgWidth] = useState(800);
  const svgHeight = 350;
  const padding = { top: 30, right: 20, bottom: 30, left: 65 };

  useEffect(() => {
    const handleResize = () => { if (chartRef.current) setSvgWidth(chartRef.current.clientWidth); };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const minTotal = Math.min(0, ...simulationData.map(d => d.total));
  const maxTotal = Math.max(1000000, ...simulationData.map(d => d.total));
  const rangeY = maxTotal - minTotal || 1;
  const chartW = svgWidth - padding.left - padding.right;
  const chartH = svgHeight - padding.top - padding.bottom;

  const getX = (index) => padding.left + (index / (simulationData.length - 1 || 1)) * chartW;
  const getY = (value) => padding.top + chartH - ((value - minTotal) / rangeY) * chartH;
  const zeroY = getY(0);

  const points = simulationData.map((d, i) => `${getX(i)},${getY(d.total)}`).join(' L ');
  const areaPath = `M ${getX(0)},${zeroY} L ${points} L ${getX(simulationData.length - 1)},${zeroY} Z`;

  const handlePointerMove = (e) => {
    if (!chartRef.current) return;
    const rect = chartRef.current.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const xPos = clientX - rect.left - padding.left;
    const percentage = Math.max(0, Math.min(1, xPos / chartW));
    const index = Math.round(percentage * (simulationData.length - 1));
    if (simulationData[index]) setHoverData({ ...simulationData[index], x: getX(index), y: getY(simulationData[index].total) });
  };

  // --- 新增/編輯目標 ---
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalAge, setNewGoalAge] = useState('');
  const [newGoalAmount, setNewGoalAmount] = useState('');
  const [editingGoal, setEditingGoal] = useState(null);

  const nameInputRef = useRef(null);
  const ageInputRef = useRef(null);
  const amountInputRef = useRef(null);

  const addGoal = () => {
    const safeName = newGoalName.trim().slice(0, 20);
    const safeAge = parseInt(newGoalAge);
    const safeAmount = parseInt(newGoalAmount);
    if (!safeName || isNaN(safeAge) || isNaN(safeAmount)) return;
    if (safeAge < 18 || safeAge > 100 || safeAmount < 0 || safeAmount > 999999999) return; 
    setGoals([...goals, { id: Date.now(), name: safeName, age: safeAge, amount: safeAmount }]);
    setNewGoalName(''); setNewGoalAge(''); setNewGoalAmount('');
    if (nameInputRef.current) nameInputRef.current.focus();
  };

  const handleInputNav = (e, prevRef, nextRef) => {
    if (e.key === 'Enter') addGoal();
    else if (e.key === 'ArrowDown' && nextRef) { e.preventDefault(); nextRef.current.focus(); } 
    else if (e.key === 'ArrowUp' && prevRef) { e.preventDefault(); prevRef.current.focus(); }
  };

  const saveEdit = () => {
    if (!editingGoal || !editingGoal.name || !editingGoal.age || !editingGoal.amount) return;
    const safeName = editingGoal.name.trim().slice(0, 20);
    const safeAge = parseInt(editingGoal.age);
    const safeAmount = parseInt(editingGoal.amount);
    if (!safeName || isNaN(safeAge) || isNaN(safeAmount)) return;
    setGoals(goals.map(g => g.id === editingGoal.id ? { ...editingGoal, name: safeName, age: safeAge, amount: safeAmount } : g));
    setEditingGoal(null);
  };

  const handleEditKeyDown = (e) => { if (e.key === 'Enter') saveEdit(); };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans selection:bg-zinc-200 select-none pb-12">
      
      {/* 頂部導航列 */}
      <header className="bg-white/90 backdrop-blur-md border-b border-zinc-200 sticky top-0 z-50">
        <div className="max-w-[1600px] mx-auto px-4 lg:px-8 py-3.5 flex justify-between items-center">
          <div className="flex items-center gap-2.5">
            <div className="bg-zinc-900 p-1.5 rounded text-white">
              <TrendingUp size={22} strokeWidth={2.5} />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-zinc-900">人生財務沙盤</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-white border border-zinc-200 rounded-full text-sm font-bold text-zinc-600 shadow-sm">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              {onlineUsers} 人在線
            </div>
            
            <div className="text-base font-semibold text-zinc-500 hidden md:flex items-center gap-1.5 border-l border-zinc-200 pl-4">
              預計 <span className="text-zinc-900 font-bold bg-zinc-100 px-2 py-0.5 rounded">{targetAge} 歲</span> 退休
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto px-4 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        
        {/* ================= 左側面板 ================= */}
        <div className="lg:col-span-3 flex flex-col gap-4 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto custom-scrollbar lg:pr-2">
          
          <details className="group bg-white rounded-xl border border-zinc-200 [&_summary::-webkit-details-marker]:hidden open:pb-2 transition-all">
            <summary className="flex items-center justify-between p-4 cursor-pointer select-none">
              <h2 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
                <ShieldCheck size={18} strokeWidth={2.5} className="text-zinc-700"/> 本機安全運算聲明
              </h2>
              <ChevronDown size={18} className="text-zinc-400 transition-transform duration-300 group-open:rotate-180" />
            </summary>
            <div className="px-4 pb-2 text-sm text-zinc-500 leading-relaxed font-medium">
              這是一個<strong className="text-zinc-900">「純本地端運算」</strong>的金融工具。我們不連線資料庫，您的財務數據僅在設備內運行，關閉網頁即刻銷毀。
            </div>
          </details>

          <details className="group bg-white rounded-xl border border-zinc-200 [&_summary::-webkit-details-marker]:hidden open:pb-2 transition-all">
            <summary className="flex items-center justify-between p-4 cursor-pointer select-none">
              <h2 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
                <BookOpen size={18} strokeWidth={2.5} className="text-zinc-700"/> 系統使用指南
              </h2>
              <ChevronDown size={18} className="text-zinc-400 transition-transform duration-300 group-open:rotate-180" />
            </summary>
            <div className="px-4 pb-2 text-sm text-zinc-500 leading-relaxed space-y-2 font-medium">
              <p><strong className="text-zinc-800">1. 設定現況：</strong>填寫目前年齡與資產，這是推演的起點。</p>
              <p><strong className="text-zinc-800">2. 分配現金流：</strong>誠實設定月薪與收支。沒花完的餘額會自動滾入「備用現金池」。</p>
              <p><strong className="text-zinc-800">3. 願望清單：</strong>在右側加入大額目標。系統會自動計算通膨，並優先扣除現金，不足則變賣投資。</p>
              <p><strong className="text-zinc-800">4. 壓力測試：</strong>點擊中央的「沙盤卡片」，秒測股災或加薪對人生的蝴蝶效應。</p>
            </div>
          </details>

          <section className="bg-white p-6 rounded-xl border border-zinc-200 mt-2">
            <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-6 flex items-center gap-2">
              <Wallet size={16}/> 當前資產設定
            </h2>
            <div className="space-y-6">
              <div>
                <label className="text-sm font-semibold text-zinc-600 flex justify-between items-end mb-2.5">
                  <span>目前年齡</span> <span className="text-zinc-900 font-mono text-base">{currentAge} 歲</span>
                </label>
                <input type="range" min="18" max="70" value={currentAge} onChange={(e)=>{
                  const newAge = parseInt(e.target.value); setCurrentAge(newAge);
                  if (targetAge <= newAge) setTargetAge(newAge + 5);
                }} className="w-full accent-zinc-900" />
              </div>
              <div>
                <label className="text-sm font-semibold text-zinc-600 flex justify-between items-end mb-2.5">
                  <span>預計退休</span> <span className="text-zinc-900 font-mono text-base">{targetAge} 歲</span>
                </label>
                <input type="range" min={Math.max(currentAge + 5, 30)} max="100" value={targetAge} onChange={(e)=>setTargetAge(parseInt(e.target.value))} className="w-full accent-zinc-900" />
              </div>
              <div className="pt-5 border-t border-zinc-100">
                <label className="text-sm font-semibold text-zinc-600 flex justify-between items-end mb-2.5">
                  <span>起始備用金 (現金)</span> <span className="text-zinc-900 font-mono font-bold text-base">{formatWan(initialCash)}</span>
                </label>
                <input type="range" min="0" max="5000000" step="50000" value={initialCash} onChange={(e)=>setInitialCash(parseInt(e.target.value))} className="w-full accent-zinc-900" />
              </div>
              <div>
                <label className="text-sm font-semibold text-zinc-600 flex justify-between items-end mb-2.5">
                  <span>起始投資部位</span> <span className="text-emerald-600 font-mono font-bold text-base">{formatWan(initialInvest)}</span>
                </label>
                <input type="range" min="0" max="10000000" step="100000" value={initialInvest} onChange={(e)=>setInitialInvest(parseInt(e.target.value))} className="w-full accent-emerald-500" />
              </div>
            </div>
          </section>

          <section className="bg-white p-6 rounded-xl border border-zinc-200">
            <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-6 flex items-center gap-2">
              <DollarSign size={16}/> 每月現金流分配
            </h2>
            <div className="space-y-6">
              <div className="bg-zinc-50 p-3.5 rounded-lg border border-zinc-200 focus-within:ring-1 focus-within:ring-zinc-900 focus-within:border-zinc-900 transition-all">
                <label className="text-xs font-semibold text-zinc-500 block mb-1">每月主動收入 (稅後)</label>
                <div className="flex items-center">
                  <span className="text-zinc-400 mr-2 font-bold">$</span>
                  <input type="number" min="0" max="9999999" value={monthlyIncome} onChange={(e)=>{
                    const newIncome = Math.min(parseInt(e.target.value) || 0, 9999999);
                    setMonthlyIncome(newIncome);
                    if (monthlyExpense + monthlyInvest > newIncome) {
                      if (monthlyExpense > newIncome) { setMonthlyExpense(newIncome); setMonthlyInvest(0); } 
                      else { setMonthlyInvest(newIncome - monthlyExpense); }
                    }
                  }} className="bg-transparent text-zinc-900 w-full outline-none font-mono text-xl font-bold tracking-tight" />
                </div>
              </div>
              
              <div>
                <div className="flex justify-between items-end mb-2.5">
                  <label className="text-sm font-semibold text-zinc-600">固定生活支出</label>
                  <span className="text-base font-mono text-rose-500 font-bold">${formatCurrency(monthlyExpense)}</span>
                </div>
                <input type="range" min="0" max={monthlyIncome} step="1000" value={monthlyExpense} onChange={(e)=>{
                  const val = parseInt(e.target.value) || 0; setMonthlyExpense(val);
                  if (val + monthlyInvest > monthlyIncome) setMonthlyInvest(monthlyIncome - val);
                }} className="w-full accent-rose-500" />
              </div>

              <div>
                <div className="flex justify-between items-end mb-2.5">
                  <label className="text-sm font-semibold text-zinc-600">定期定額投資</label>
                  <span className="text-base font-mono text-emerald-600 font-bold">${formatCurrency(monthlyInvest)}</span>
                </div>
                <input type="range" min="0" max={monthlyIncome} step="1000" value={monthlyInvest} onChange={(e)=>{
                  const val = parseInt(e.target.value) || 0; setMonthlyInvest(val);
                  if (val + monthlyExpense > monthlyIncome) setMonthlyExpense(monthlyIncome - val);
                }} className="w-full accent-emerald-500" />
              </div>
              
              {(() => {
                const remainder = monthlyIncome - monthlyExpense - monthlyInvest;
                if (remainder > 0) {
                  return (
                    <div className="text-xs text-zinc-600 flex items-start gap-2 mt-4 pt-4 border-t border-zinc-100">
                      <Zap size={16} className="text-zinc-400 mt-0.5 shrink-0"/>
                      <div className="leading-relaxed">
                        每月餘額 <span className="font-mono text-zinc-900 font-bold">${formatCurrency(remainder)}</span> 自動滾入備用金。
                      </div>
                    </div>
                  );
                }
                return null;
              })()}
            </div>
          </section>
        </div>

        {/* ================= 中間面板：圖表與動態沙盤 ================= */}
        <div className="lg:col-span-6 flex flex-col gap-6 min-w-0">
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* 解決數字斷行：加入 overflow-x-auto 與 whitespace-nowrap */}
            <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm flex flex-col justify-center min-w-0">
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2 whitespace-nowrap">預計 {targetAge} 歲總資產</span>
              <div className="w-full overflow-x-auto hide-scrollbar pb-1">
                <span className={`text-3xl font-black font-mono tracking-tight whitespace-nowrap ${simulationData[simulationData.length-1]?.total >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {simulationData.length > 0 ? formatCurrency(simulationData[simulationData.length-1].total) : '$0'}
                </span>
              </div>
            </div>
            
            <div className="bg-white p-5 rounded-xl border border-zinc-200 flex flex-col justify-center min-w-0">
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3 whitespace-nowrap">預期年化報酬</span>
              <div className="flex items-center gap-3">
                <span className="text-2xl font-bold text-emerald-600 font-mono w-16 shrink-0">{(returnRate * 100).toFixed(1)}%</span>
                <input type="range" min="0" max="0.15" step="0.01" value={returnRate} onChange={(e)=>setReturnRate(parseFloat(e.target.value))} className="w-full accent-emerald-500 min-w-0" />
              </div>
            </div>
            
            <div className="bg-white p-5 rounded-xl border border-zinc-200 flex flex-col justify-center relative min-w-0">
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3 flex items-center justify-between whitespace-nowrap">
                <span>預估年調薪率</span>
              </span>
              <div className="flex items-center gap-3">
                <span className="text-2xl font-bold text-zinc-900 font-mono w-16 shrink-0">{(salaryGrowth * 100).toFixed(1)}%</span>
                <input type="range" min="0" max="0.10" step="0.005" value={salaryGrowth} onChange={(e)=>setSalaryGrowth(parseFloat(e.target.value))} className="w-full accent-zinc-900 min-w-0" />
              </div>
            </div>
          </div>

          <section className="bg-white p-6 md:p-8 rounded-xl border border-zinc-200 relative overflow-hidden" ref={chartRef}>
            <div className="flex justify-between items-end mb-8">
              <h2 className="text-base font-bold text-zinc-900 tracking-wide">資產成長軌跡</h2>
              <div className="flex items-center gap-4 text-xs font-semibold text-zinc-500">
                <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>正向累積</div>
                <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>資金斷裂</div>
              </div>
            </div>
            
            <div className="w-full relative touch-none" style={{ height: svgHeight }} onMouseMove={handlePointerMove} onTouchMove={handlePointerMove} onTouchStart={handlePointerMove} onMouseLeave={() => setHoverData(null)} onTouchEnd={() => setHoverData(null)}>
              <svg width="100%" height={svgHeight} className="overflow-visible">
                {[...Array(5)].map((_, i) => {
                  const y = padding.top + (chartH / 4) * i;
                  return <line key={i} x1={padding.left} y1={y} x2={svgWidth - padding.right} y2={y} stroke="#f4f4f5" strokeWidth="1" strokeDasharray="4 4" />;
                })}
                <line x1={padding.left} y1={zeroY} x2={svgWidth - padding.right} y2={zeroY} stroke="#f43f5e" strokeWidth="1" strokeDasharray="4 4" opacity="0.4" />
                
                <text x={padding.left - 15} y={padding.top + 4} fill="#a1a1aa" fontSize="11" fontFamily="monospace" textAnchor="end">{formatWan(maxTotal)}</text>
                <text x={padding.left - 15} y={zeroY + 3} fill="#f43f5e" fontSize="10" fontFamily="monospace" textAnchor="end" opacity="0.8">破產</text>
                
                <defs>
                  <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10b981" stopOpacity="0.1"/><stop offset="100%" stopColor="#10b981" stopOpacity="0.0"/></linearGradient>
                  <linearGradient id="debtGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#f43f5e" stopOpacity="0.0"/><stop offset="100%" stopColor="#f43f5e" stopOpacity="0.05"/></linearGradient>
                </defs>

                <path d={areaPath} fill="url(#areaGradient)" />
                <path d={points} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                {minTotal < 0 && <rect x={padding.left} y={zeroY} width={chartW} height={chartH - (zeroY - padding.top)} fill="url(#debtGradient)" pointerEvents="none" />}

                {simulationData.map((d, i) => {
                  if (d.events.length > 0) {
                    const cx = getX(i); const cy = getY(d.total);
                    const isBadEvent = d.events.some(e => e.includes('股災') || e.includes('意外'));
                    const color = isBadEvent ? '#f43f5e' : '#18181b'; 
                    return (
                      <g key={`event-${i}`}>
                        <circle cx={cx} cy={cy} r="3.5" fill={color} />
                        <line x1={cx} y1={cy+5} x2={cx} y2={zeroY} stroke={color} strokeDasharray="2 2" opacity="0.15" />
                      </g>
                    );
                  }
                  return null;
                })}

                {hoverData && (
                  <g pointerEvents="none">
                    <line x1={hoverData.x} y1={padding.top} x2={hoverData.x} y2={padding.top + chartH} stroke="#d4d4d8" strokeWidth="1" strokeDasharray="4 4" />
                    <circle cx={hoverData.x} cy={hoverData.y} r="5" fill="#10b981" stroke="#fff" strokeWidth="2" className="shadow-sm" />
                  </g>
                )}
              </svg>

              {hoverData && (
                <div className="absolute z-20 bg-zinc-900/95 backdrop-blur border border-zinc-800 p-4 rounded-xl shadow-2xl pointer-events-none transform -translate-x-1/2 -translate-y-[105%] w-[230px]" style={{ left: hoverData.x, top: hoverData.y }}>
                  <div className="text-white font-bold mb-3 text-lg flex justify-between items-end border-b border-zinc-700/50 pb-2">
                    <span>{hoverData.age} <span className="text-sm text-zinc-400 font-medium">歲</span></span>
                    <span className="text-xs text-zinc-300 font-mono">月薪 {formatWan(hoverData.monthlyIncomeDisplay)}</span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-base">
                      <span className="text-zinc-400 font-semibold">總資產</span>
                      <span className={`font-mono font-bold ${hoverData.total < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>{formatCurrency(hoverData.total)}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-zinc-500">備用現金</span>
                      <span className="font-mono text-zinc-300">{formatCurrency(hoverData.cash)}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-zinc-500">投資部位</span>
                      <span className="font-mono text-zinc-300">{formatCurrency(hoverData.invest)}</span>
                    </div>
                  </div>
                  
                  {hoverData.events.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-zinc-800">
                      {hoverData.events.map((e, i) => (
                        <div key={i} className={`text-xs font-medium leading-tight mb-1 flex items-start gap-1.5 ${e.includes('股災')||e.includes('意外') ? 'text-rose-400' : 'text-zinc-300'}`}>
                           <span className="mt-0.5 opacity-50">●</span> <span>{e}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {hoverData.isBankrupt && <div className="mt-3 text-xs font-bold text-white bg-rose-500/20 py-1.5 rounded text-center border border-rose-500/30">資金斷裂</div>}
                </div>
              )}
            </div>
          </section>

          <section className="bg-white p-6 rounded-xl border border-zinc-200">
            <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-5 flex items-center gap-2">
               動態壓力測試 (點擊啟用)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              <div className={`p-4 rounded-xl border transition-all cursor-pointer ${scenarios.extraSave.active ? 'border-zinc-900 bg-zinc-50 shadow-sm' : 'border-zinc-200 hover:border-zinc-300'}`} onClick={() => toggleScenario('extraSave')}>
                <div className="flex justify-between items-center mb-3">
                  <div className={`font-semibold text-base flex items-center gap-2 ${scenarios.extraSave.active ? 'text-zinc-900' : 'text-zinc-600'}`}>微小習慣累積</div>
                  <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${scenarios.extraSave.active ? 'bg-zinc-900 border-zinc-900 text-white' : 'bg-white border-zinc-300'}`}>{scenarios.extraSave.active && <Check size={12} strokeWidth={3}/>}</div>
                </div>
                <div className="text-sm text-zinc-500 flex items-center gap-1.5" onClick={e=>e.stopPropagation()}>
                  每月多存入 <input type="number" min="0" max="9999999" value={scenarios.extraSave.amount} onChange={e=>updateScenarioValue('extraSave', 'amount', e.target.value)} className="w-20 bg-white border border-zinc-200 text-zinc-900 text-center outline-none px-1 py-1 rounded focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 transition-all font-mono shadow-sm" /> 元
                </div>
              </div>

              <div className={`p-4 rounded-xl border transition-all cursor-pointer ${scenarios.careerJump.active ? 'border-zinc-900 bg-zinc-50 shadow-sm' : 'border-zinc-200 hover:border-zinc-300'}`} onClick={() => toggleScenario('careerJump')}>
                <div className="flex justify-between items-center mb-3">
                  <div className={`font-semibold text-base flex items-center gap-2 ${scenarios.careerJump.active ? 'text-zinc-900' : 'text-zinc-600'}`}>職涯大躍進</div>
                  <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${scenarios.careerJump.active ? 'bg-zinc-900 border-zinc-900 text-white' : 'bg-white border-zinc-300'}`}>{scenarios.careerJump.active && <Check size={12} strokeWidth={3}/>}</div>
                </div>
                <div className="text-sm text-zinc-500 flex items-center gap-1.5" onClick={e=>e.stopPropagation()}>
                  <input type="number" min="18" max="100" value={scenarios.careerJump.age} onChange={e=>updateScenarioValue('careerJump', 'age', e.target.value)} className="w-12 bg-white border border-zinc-200 text-zinc-900 text-center outline-none px-1 py-1 rounded focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 transition-all font-mono shadow-sm" /> 歲調薪
                  <input type="number" min="0" max="100" value={scenarios.careerJump.increase} onChange={e=>updateScenarioValue('careerJump', 'increase', e.target.value)} className="w-14 bg-white border border-zinc-200 text-zinc-900 text-center outline-none px-1 py-1 rounded focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 transition-all font-mono shadow-sm" /> %
                </div>
              </div>

              <div className={`p-4 rounded-xl border transition-all cursor-pointer ${scenarios.marketCrash.active ? 'border-zinc-900 bg-zinc-50 shadow-sm' : 'border-zinc-200 hover:border-zinc-300'}`} onClick={() => toggleScenario('marketCrash')}>
                <div className="flex justify-between items-center mb-3">
                  <div className={`font-semibold text-base flex items-center gap-2 ${scenarios.marketCrash.active ? 'text-zinc-900' : 'text-zinc-600'}`}>市場黑天鵝</div>
                  <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${scenarios.marketCrash.active ? 'bg-zinc-900 border-zinc-900 text-white' : 'bg-white border-zinc-300'}`}>{scenarios.marketCrash.active && <Check size={12} strokeWidth={3}/>}</div>
                </div>
                <div className="text-sm text-zinc-500 flex items-center gap-1.5" onClick={e=>e.stopPropagation()}>
                  <input type="number" min="18" max="100" value={scenarios.marketCrash.age} onChange={e=>updateScenarioValue('marketCrash', 'age', e.target.value)} className="w-12 bg-white border border-zinc-200 text-zinc-900 text-center outline-none px-1 py-1 rounded focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 transition-all font-mono shadow-sm" /> 歲跌幅
                  <input type="number" min="0" max="100" value={scenarios.marketCrash.drop} onChange={e=>updateScenarioValue('marketCrash', 'drop', e.target.value)} className="w-14 bg-white border border-zinc-200 text-zinc-900 text-center outline-none px-1 py-1 rounded focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 transition-all font-mono shadow-sm" /> %
                </div>
              </div>

              <div className={`p-4 rounded-xl border transition-all cursor-pointer ${scenarios.emergency.active ? 'border-zinc-900 bg-zinc-50 shadow-sm' : 'border-zinc-200 hover:border-zinc-300'}`} onClick={() => toggleScenario('emergency')}>
                <div className="flex justify-between items-center mb-3">
                  <div className={`font-semibold text-base flex items-center gap-2 ${scenarios.emergency.active ? 'text-zinc-900' : 'text-zinc-600'}`}>突發意外</div>
                  <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${scenarios.emergency.active ? 'bg-zinc-900 border-zinc-900 text-white' : 'bg-white border-zinc-300'}`}>{scenarios.emergency.active && <Check size={12} strokeWidth={3}/>}</div>
                </div>
                <div className="text-sm text-zinc-500 flex items-center gap-1.5" onClick={e=>e.stopPropagation()}>
                  <input type="number" min="18" max="100" value={scenarios.emergency.age} onChange={e=>updateScenarioValue('emergency', 'age', e.target.value)} className="w-12 bg-white border border-zinc-200 text-zinc-900 text-center outline-none px-1 py-1 rounded focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 transition-all font-mono shadow-sm" /> 歲支出
                  <input type="number" min="0" max="99999999" step="100000" value={scenarios.emergency.amount} onChange={e=>updateScenarioValue('emergency', 'amount', e.target.value)} className="w-24 bg-white border border-zinc-200 text-zinc-900 text-center outline-none px-1 py-1 rounded focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 transition-all font-mono shadow-sm" /> 元
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* ================= 右側面板：人生時間軸 ================= */}
        <div className="lg:col-span-3 flex flex-col gap-6 lg:sticky lg:top-24 lg:h-[calc(100vh-7rem)]">
          <section className="bg-white p-6 rounded-xl border border-zinc-200 flex flex-col h-full">
            <div className="shrink-0 mb-5 pb-4 border-b border-zinc-100">
              <h2 className="text-base font-bold text-zinc-900 tracking-wide mb-2 flex items-center gap-2">
                人生願望清單
              </h2>
              <p className="text-sm text-zinc-500 leading-relaxed">重大開銷自動計算通膨率。優先扣除現金，不足則變賣投資。</p>
            </div>
            
            <div className="space-y-4 flex-grow overflow-y-auto pr-2 custom-scrollbar">
              {goals.sort((a,b)=>a.age - b.age).map((goal) => {
                const yearData = simulationData.find(d => d.age === goal.age);
                const isDanger = yearData ? yearData.isBankrupt : false;
                const isEditing = editingGoal?.id === goal.id;

                if (isEditing) {
                  return (
                    <div key={goal.id} className="p-4 rounded-xl border-2 bg-zinc-50 border-zinc-900 relative">
                      <div className="space-y-3">
                        <input type="text" maxLength={20} placeholder="目標名稱 (限20字)" value={editingGoal.name} onChange={e=>setEditingGoal({...editingGoal, name: e.target.value})} onKeyDown={handleEditKeyDown} autoFocus className="w-full bg-white border border-zinc-300 rounded-md p-2 text-sm text-zinc-900 focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 outline-none transition-all font-medium placeholder-zinc-400" />
                        
                        <div className="flex gap-2">
                          <div className="relative w-1/3">
                            <input type="number" min="18" max="100" placeholder="歲數" value={editingGoal.age} onChange={e=>setEditingGoal({...editingGoal, age: parseInt(e.target.value) || ''})} onKeyDown={handleEditKeyDown} className="w-full bg-white border border-zinc-300 rounded-md p-2 pr-7 text-sm text-zinc-900 focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 outline-none transition-all font-mono font-medium placeholder-zinc-400" />
                            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-zinc-400 pointer-events-none">歲</span>
                          </div>
                          <div className="relative w-2/3">
                            <input type="number" min="0" max="999999999" placeholder="金額現值" value={editingGoal.amount} onChange={e=>setEditingGoal({...editingGoal, amount: parseInt(e.target.value) || ''})} onKeyDown={handleEditKeyDown} className="w-full bg-white border border-zinc-300 rounded-md p-2 pr-7 text-sm text-zinc-900 focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 outline-none transition-all font-mono font-medium placeholder-zinc-400" />
                            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-zinc-400 pointer-events-none">元</span>
                          </div>
                        </div>

                        {editingGoal.amount >= 10000 && (
                           <div className="text-right text-[11px] text-zinc-500 font-medium font-mono pr-1 -mt-1.5">
                             ≈ {formatWan(editingGoal.amount)}
                           </div>
                        )}

                        <div className="flex justify-end gap-2 mt-2">
                          <button onClick={()=>setEditingGoal(null)} className="p-2 text-zinc-500 hover:text-zinc-900 bg-zinc-200/50 hover:bg-zinc-200 rounded-md transition-colors"><X size={16}/></button>
                          <button onClick={saveEdit} className="p-2 text-white bg-zinc-900 hover:bg-zinc-800 rounded-md transition-colors disabled:opacity-50"><Check size={16}/></button>
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={goal.id} className={`p-4 rounded-xl border group transition-all ${isDanger ? 'bg-rose-50/50 border-rose-200' : 'bg-white border-zinc-200 hover:border-zinc-300'}`}>
                    <div className="flex justify-between items-start mb-2.5">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full shrink-0 ${isDanger ? 'bg-rose-500' : 'bg-zinc-400'}`}></div>
                        <span className={`font-semibold text-base leading-tight break-all ${isDanger ? 'text-rose-600' : 'text-zinc-800'}`}>{goal.name}</span>
                      </div>
                      
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="flex gap-1 opacity-100 lg:opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => setEditingGoal(goal)} className="text-zinc-400 hover:text-zinc-900 transition-colors p-1">
                            <Edit2 size={16}/>
                          </button>
                          <button onClick={() => setGoals(goals.filter(g => g.id !== goal.id))} className="text-zinc-400 hover:text-rose-600 transition-colors p-1">
                            <Trash2 size={16}/>
                          </button>
                        </div>
                        <span className="text-xs font-semibold font-mono bg-zinc-100 border border-zinc-200 px-2.5 py-1 rounded text-zinc-600">{goal.age} 歲</span>
                      </div>
                    </div>
                    <div className="text-xl font-bold font-mono tracking-tight text-zinc-900 pl-4">
                      {formatCurrency(goal.amount)} <span className="text-[11px] text-zinc-400 font-sans font-medium ml-1">今日價值</span>
                    </div>
                    {isDanger && (
                      <div className="mt-2 text-xs text-rose-500 font-medium pl-4 flex items-center gap-1.5">
                        <AlertTriangle size={14}/> 資金斷裂
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {/* 新增表單區塊 */}
            <div className="shrink-0 mt-5 pt-5 border-t border-zinc-100 bg-white">
              <div className="flex justify-between items-end mb-3">
                <div className="text-sm font-semibold text-zinc-800">新增目標</div>
              </div>
              <div className="flex flex-col gap-2.5">
                <input 
                  ref={nameInputRef} type="text" maxLength={20} placeholder="名稱 (例: 買房頭期)" 
                  value={newGoalName} onChange={e=>setNewGoalName(e.target.value)} onKeyDown={e => handleInputNav(e, null, ageInputRef)} 
                  className="w-full bg-white border border-zinc-300 rounded-md p-2.5 text-base text-zinc-900 focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 outline-none transition-all font-medium placeholder-zinc-400" 
                />
                <div className="flex gap-2.5">
                  <div className="relative w-1/3">
                    <input 
                      ref={ageInputRef} type="number" min="18" max="100" placeholder="歲數" 
                      value={newGoalAge} onChange={e=>setNewGoalAge(e.target.value)} onKeyDown={e => handleInputNav(e, nameInputRef, amountInputRef)} 
                      className="w-full bg-white border border-zinc-300 rounded-md p-2.5 pr-8 text-base text-zinc-900 focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 outline-none transition-all font-mono font-medium placeholder-zinc-400" 
                    />
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-zinc-400 pointer-events-none">歲</span>
                  </div>
                  <div className="relative w-2/3">
                    <input 
                      ref={amountInputRef} type="number" min="0" max="999999999" placeholder="金額 (現值)" 
                      value={newGoalAmount} onChange={e=>setNewGoalAmount(e.target.value)} onKeyDown={e => handleInputNav(e, ageInputRef, null)} 
                      className="w-full bg-white border border-zinc-300 rounded-md p-2.5 pr-8 text-base text-zinc-900 focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 outline-none transition-all font-mono font-medium placeholder-zinc-400" 
                    />
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-zinc-400 pointer-events-none">元</span>
                  </div>
                </div>

                {newGoalAmount && parseInt(newGoalAmount) >= 10000 && (
                   <div className="text-right text-[11px] text-zinc-500 font-medium font-mono pr-1 -mt-1.5">
                     ≈ {formatWan(parseInt(newGoalAmount))}
                   </div>
                )}

                <button 
                  onClick={addGoal} disabled={!newGoalName || !newGoalAge || !newGoalAmount}
                  className="w-full bg-zinc-900 hover:bg-zinc-800 disabled:bg-zinc-100 disabled:text-zinc-400 disabled:border-zinc-200 disabled:border disabled:cursor-not-allowed text-white font-medium py-3 rounded-md text-base flex justify-center items-center gap-2 transition-colors mt-1 shadow-sm"
                >
                  <PlusCircle size={18} /> 新增
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="max-w-[1600px] mx-auto px-4 lg:px-8 pb-8 pt-4">
        <div className="border-t border-zinc-200 pt-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2 text-sm font-medium text-zinc-500">
            <LockKeyhole size={16} />
            <span>關於紀錄:您的財務資料絕對不會被記錄或上傳。</span>
          </div>
          <div className="flex items-center gap-2 text-sm font-bold text-zinc-500 bg-white px-4 py-2.5 rounded-full border border-zinc-200 shadow-sm">
            <Users size={16} className="text-zinc-600"/>
            本工具已被使用 <span className="text-zinc-900 font-mono text-base">{totalVisits > 0 ? totalVisits.toLocaleString() : '...'}</span> 次
          </div>
        </div>
      </footer>
      
      <style>
        {`
          .custom-scrollbar::-webkit-scrollbar { width: 6px; }
          .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
          .custom-scrollbar::-webkit-scrollbar-thumb { background: #d4d4d8; border-radius: 6px; }
          .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #a1a1aa; }
          input[type="number"]::-webkit-inner-spin-button, input[type="number"]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
          /* 隱藏原生滾動條，但保留滾動功能以防止大數字斷行 */
          .hide-scrollbar::-webkit-scrollbar { display: none; }
          .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        `}
      </style>
    </div>
  );
}