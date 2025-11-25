import React, { useEffect, useState } from 'react';
import { LifeStats, NoteMap, SavedReflection } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface DashboardProps {
  stats: LifeStats;
  name: string;
  aiReflection: string;
  onRefreshReflection: () => void;
  isLoadingAi: boolean;
  notes: NoteMap;
  onSaveNote: (date: string, content: string) => void;
  onSaveReflection: (text: string) => void;
  savedReflections: SavedReflection[];
  onOpenReflectionList: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ 
  stats, name, aiReflection, onRefreshReflection, isLoadingAi, notes, onSaveNote,
  onSaveReflection, savedReflections, onOpenReflectionList
}) => {
  // Animation state for progress bar
  const [animatedPercent, setAnimatedPercent] = useState(0);
  
  // Daily Note State
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const [todayNote, setTodayNote] = useState(notes[todayKey] || '');
  const [isNoteSaved, setIsNoteSaved] = useState(!!notes[todayKey]);

  // Check if current reflection is already saved
  const isReflectionSaved = savedReflections.some(r => r.text === aiReflection);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedPercent(stats.percentage);
    }, 300);
    return () => clearTimeout(timer);
  }, [stats.percentage]);

  const handleSaveTodayNote = () => {
    onSaveNote(todayKey, todayNote);
    setIsNoteSaved(true);
    setTimeout(() => setIsNoteSaved(false), 2000); // Reset 'Saved!' message
  };

  // Little Prince Colors
  const data = [
    { name: 'Tamed Time', value: stats.daysPassed, color: '#fbbf24' }, // Amber/Gold (Wheat)
    { name: 'Untamed', value: stats.daysLeft, color: 'rgba(255,255,255,0.1)' }, // Faint White
  ];

  const yearsInteger = Math.floor(stats.yearsPassed);
  const daysRemainder = Math.floor(stats.daysPassed % 365.25);

  const statCards = [
    { 
      label: 'Years on Earth', 
      value: `${stats.yearsPassed.toFixed(2)}`, 
      unit: 'Years', 
      icon: 'fa-hourglass-start', 
      color: 'text-amber-300',
      bg: 'bg-amber-500/20' 
    },
    { 
      label: 'Time Remaining', 
      value: stats.yearsLeft.toFixed(1), 
      unit: 'Years', 
      icon: 'fa-paper-plane', 
      color: 'text-sky-200', 
      bg: 'bg-sky-400/20'
    },
    { 
      label: 'Sunsets Seen', 
      value: stats.daysPassed.toLocaleString(), 
      unit: 'Days', 
      icon: 'fa-sun', 
      color: 'text-orange-300',
      bg: 'bg-orange-500/20'
    },
    { 
      label: 'Days to Explore', 
      value: stats.daysLeft.toLocaleString(), 
      unit: 'Days', 
      icon: 'fa-star', 
      color: 'text-indigo-200', 
      bg: 'bg-indigo-400/20'
    },
  ];

  const funStats = [
    { label: 'Weekends Left', value: Math.floor(stats.weeksLeft).toLocaleString(), icon: 'fa-mug-hot', color: 'text-emerald-200', bg: 'bg-emerald-400/20' },
    { label: 'Roses to Water', value: (stats.daysLeft * 3).toLocaleString(), icon: 'fa-fan', color: 'text-rose-300', bg: 'bg-rose-500/20' },
    { label: 'Star Gazing (H)', value: (stats.daysLeft * 2).toLocaleString(), icon: 'fa-moon', color: 'text-violet-200', bg: 'bg-violet-400/20' },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Progress Section - Little Prince Theme */}
      <div className="relative overflow-hidden glass-panel p-8 md:p-10 rounded-[2.5rem] text-white border border-amber-100/10 shadow-[0_15px_50px_rgba(0,0,0,0.2)]">
        {/* Scarf Flow Background */}
        <div className="absolute inset-0 bg-gradient-to-r from-amber-200/5 via-transparent to-rose-300/5 pointer-events-none"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-end gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-amber-100/70">
              <span className="text-[11px] font-bold tracking-[0.2em] uppercase">Asteroid B-612 Log</span>
              <div className="h-px w-16 bg-amber-200/30"></div>
            </div>
            <h2 className="text-3xl md:text-5xl font-serif tracking-tight text-amber-50 text-shadow-sm font-medium romantic-font">
              Hello, <span className="handwriting text-5xl md:text-6xl text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-rose-200 ml-2">{name}</span>
            </h2>
            <div className="flex items-center gap-3 mt-2">
              <span className="bg-white/5 backdrop-blur-md px-4 py-2 rounded-full text-xs font-medium border border-white/10 text-amber-50 flex items-center gap-2 shadow-sm">
                 <i className="fas fa-seedling text-emerald-300 text-[10px]"></i>
                 {yearsInteger} Years, {daysRemainder} Days Tamed
              </span>
            </div>
          </div>
          <div className="text-right flex flex-col items-end">
            <span className="text-5xl md:text-7xl font-light text-amber-100 drop-shadow-[0_0_15px_rgba(251,191,36,0.3)] romantic-font">
              {stats.percentage.toFixed(1)}<span className="text-2xl md:text-4xl text-amber-200/50 font-thin ml-1">%</span>
            </span>
            <span className="text-[10px] text-amber-100/50 mt-2 uppercase tracking-[0.2em]">Journey to the Rose</span>
          </div>
        </div>
        
        <div className="mt-12 relative group">
          <div className="flex justify-between text-[10px] text-amber-100/40 font-mono mb-3 px-1 tracking-widest uppercase">
            <span>Origin</span>
            <span>My Rose</span>
          </div>
          <div className="h-[8px] w-full bg-black/20 rounded-full overflow-hidden backdrop-blur-sm border border-white/5">
            <div 
              className="h-full bg-gradient-to-r from-amber-200 via-orange-300 to-rose-400 rounded-full transition-all duration-[1.5s] ease-out relative shadow-[0_0_20px_rgba(251,191,36,0.4)]"
              style={{ width: `${animatedPercent}%` }}
            >
              <div className="absolute right-0 top-0 bottom-0 w-[2px] bg-white blur-[1px]"></div>
              {/* Airplane indicator */}
              <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-8 h-8 flex items-center justify-center transition-transform hover:scale-125 hover:rotate-12 cursor-pointer z-10">
                 <i className="fas fa-plane text-white text-lg drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)] transform rotate-45"></i>
              </div>
            </div>
          </div>
          {/* The Rose Goal */}
          <div className="absolute right-0 top-1/2 -translate-y-[28px] translate-x-2 text-rose-400 text-lg opacity-80 group-hover:scale-125 transition-transform duration-300 drop-shadow-[0_0_8px_rgba(244,63,94,0.6)]">
             <i className="fas fa-fan animate-spin-slow"></i>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        <div className="lg:col-span-2 space-y-6">
           {/* Stats Grid */}
           <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {statCards.map((stat, idx) => (
              <div key={idx} className="glass-card p-5 rounded-3xl flex flex-col justify-between hover:bg-white/10 transition-all duration-300 group border border-white/10">
                <div className="flex justify-between items-start mb-4">
                  <span className="text-amber-100/60 text-[10px] font-bold uppercase tracking-widest">{stat.label}</span>
                  <div className={`w-8 h-8 rounded-full ${stat.bg} flex items-center justify-center group-hover:scale-110 transition-transform opacity-90 shadow-sm`}>
                    <i className={`fas ${stat.icon} ${stat.color} text-xs`}></i>
                  </div>
                </div>
                <div>
                  <span className="text-2xl font-semibold text-amber-50 tracking-tight romantic-font">{stat.value}</span>
                  <span className="text-xs text-amber-100/50 ml-1 font-medium">{stat.unit}</span>
                </div>
              </div>
            ))}
          </div>
          
          {/* Fun Stats Row */}
          <div className="grid grid-cols-3 gap-4">
             {funStats.map((stat, idx) => (
               <div key={idx} className="glass-card p-4 rounded-3xl flex flex-col items-center justify-center text-center hover:bg-white/10 transition-all border border-white/10 relative overflow-hidden group">
                 {/* Subtle glow background */}
                 <div className={`absolute inset-0 ${stat.bg} opacity-0 group-hover:opacity-20 transition-opacity`}></div>
                 <div className={`w-10 h-10 rounded-full ${stat.bg} flex items-center justify-center mb-2 shadow-inner z-10`}>
                    <i className={`fas ${stat.icon} ${stat.color} text-sm opacity-90`}></i>
                 </div>
                 <div className="text-sm font-bold text-slate-100 z-10 romantic-font tracking-wide">{stat.value}</div>
                 <div className="text-[9px] text-slate-400 uppercase tracking-wider mt-1 z-10">{stat.label}</div>
               </div>
             ))}
          </div>

          {/* Today's Journal Card */}
          <div className="glass-card p-6 rounded-[2rem] relative group border border-white/10">
            <div className="flex items-center gap-4 mb-5 border-b border-white/5 pb-4">
              <div className="w-10 h-10 rounded-2xl bg-indigo-500/30 text-indigo-100 flex items-center justify-center border border-white/10">
                <i className="fas fa-feather-alt"></i>
              </div>
              <div>
                 <h3 className="font-medium text-amber-50 text-lg handwriting tracking-wide text-2xl">The Daily Chronicle</h3>
                 <p className="text-xs text-amber-100/50">"It is the time you have wasted for your rose that makes your rose so important."</p>
              </div>
            </div>
            <div className="relative">
              <textarea 
                className="w-full h-32 p-4 bg-black/20 border border-white/10 rounded-2xl resize-none focus:ring-1 focus:ring-amber-300/30 focus:border-amber-300/30 outline-none text-sm transition-all leading-relaxed placeholder:text-white/20 text-slate-100 focus:bg-black/30 font-serif"
                placeholder="What did you tame today?"
                value={todayNote}
                onChange={(e) => setTodayNote(e.target.value)}
              ></textarea>
              <div className="absolute bottom-3 right-3">
                 <button 
                  onClick={handleSaveTodayNote}
                  className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all shadow-lg transform active:scale-95 border ${
                    isNoteSaved 
                    ? 'bg-emerald-500/20 text-emerald-100 border-emerald-500/20' 
                    : 'bg-white/10 text-amber-100 hover:bg-white/20 border-white/10'
                  }`}
                >
                  {isNoteSaved ? <><i className="fas fa-check mr-1"></i> Saved</> : 'Write it Down'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Pie Chart & Reflection */}
        <div className="glass-card p-6 rounded-[2rem] flex flex-col h-full min-h-[400px] border border-white/10 relative overflow-visible">
           {/* Fox Illustration Decoration */}
           <div className="absolute -top-10 -right-4 w-24 h-24 opacity-80 pointer-events-none transform rotate-12">
             <svg viewBox="0 0 100 100" className="drop-shadow-lg">
                <path d="M50,80 Q30,80 20,60 Q10,40 30,30 Q40,25 50,35 Q60,25 70,30 Q90,40 80,60 Q70,80 50,80 Z" fill="#fbbf24" />
                <path d="M30,30 L25,10 L40,25 Z" fill="#fbbf24" />
                <path d="M70,30 L75,10 L60,25 Z" fill="#fbbf24" />
                <circle cx="40" cy="45" r="3" fill="#333" />
                <circle cx="60" cy="45" r="3" fill="#333" />
                <path d="M45,55 Q50,60 55,55" fill="none" stroke="#333" strokeWidth="2" />
             </svg>
           </div>

           <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-amber-50 text-sm">Time Composition</h4>
              <span className="text-[9px] text-amber-200/50 bg-amber-500/10 px-2 py-1 rounded-md border border-amber-500/10 tracking-wider">PLANET STATS</span>
           </div>
           
           <div className="h-56 w-full relative my-4">
             <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                    stroke="none"
                    cornerRadius={100}
                  >
                    {data.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} style={{ filter: index === 0 ? 'drop-shadow(0 0 10px rgba(251, 191, 36, 0.3))' : '' }} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number) => value.toLocaleString() + ' Days'}
                    contentStyle={{ backgroundColor: 'rgba(30, 41, 59, 0.8)', color: '#fef3c7', borderRadius: '12px', padding: '10px 14px', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(12px)' }}
                    itemStyle={{ color: '#fbbf24', fontSize: '12px' }}
                    cursor={false}
                  />
                </PieChart>
             </ResponsiveContainer>
             <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
                <span className="text-amber-100/40 text-[9px] uppercase tracking-widest mb-1">Untamed</span>
                <span className="text-2xl font-light text-amber-50 drop-shadow-sm romantic-font">{stats.daysLeft.toLocaleString()}</span>
                <span className="text-[10px] text-amber-100/50 mt-1">Days</span>
             </div>
           </div>
           
           <div className="mt-auto border-t border-white/5 pt-6 relative">
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-sm font-medium text-amber-100/90 flex items-center gap-2">
                  <i className="fas fa-fox text-[12px] text-orange-400"></i>
                  The Fox's Secret
                </h4>
                
                <div className="flex gap-2">
                   <button 
                    onClick={onOpenReflectionList}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 text-amber-100/70 rounded-full border border-white/5 transition-all text-[10px] font-medium hover:text-amber-50"
                  >
                    <i className="fas fa-bookmark"></i>
                    {savedReflections.length > 0 && (
                      <span className="bg-rose-500/50 text-white px-1.5 rounded-full text-[9px] min-w-[14px] text-center">
                        {savedReflections.length}
                      </span>
                    )}
                  </button>
                  <button 
                    onClick={onRefreshReflection} 
                    disabled={isLoadingAi}
                    className="w-8 h-8 flex items-center justify-center bg-white/5 border border-white/5 text-amber-100/70 rounded-full hover:bg-white/10 hover:text-amber-50 transition-all"
                    title="Ask the Stars"
                  >
                    <i className={`fas fa-sync-alt text-[10px] ${isLoadingAi ? 'animate-spin' : ''}`}></i>
                  </button>
                </div>
              </div>

              <div className="bg-gradient-to-br from-indigo-900/40 to-transparent p-5 rounded-2xl border border-white/5 relative group transition-colors">
                <i className="fas fa-quote-left absolute top-3 left-3 text-amber-200/10 text-xl"></i>
                <p className="text-sm text-amber-50 leading-relaxed italic relative z-10 pl-2 min-h-[60px] flex items-center font-serif tracking-wide">
                  {isLoadingAi ? (
                    <span className="flex items-center gap-2 text-amber-100/40">
                      Listening to the stars<span className="animate-pulse">...</span>
                    </span>
                  ) : (
                    aiReflection
                  )}
                </p>
                
                <div className="flex justify-end mt-3">
                   <button 
                      onClick={() => onSaveReflection(aiReflection)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold transition-all transform active:scale-95 border ${
                        isReflectionSaved 
                        ? 'bg-rose-500/20 text-rose-100 border-rose-500/30' 
                        : 'bg-white/5 text-amber-200/60 hover:text-amber-100 border-white/5 hover:bg-white/10'
                      }`}
                    >
                      <i className={`fas fa-heart ${isReflectionSaved ? 'animate-pulse' : ''}`}></i>
                      {isReflectionSaved ? "Kept in Heart" : "Keep"}
                    </button>
                </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};