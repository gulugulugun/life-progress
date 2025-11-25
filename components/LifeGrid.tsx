import React, { useMemo } from 'react';
import { LifeStats, NoteMap } from '../types';

interface LifeGridProps {
  stats: LifeStats;
  birthDate: string;
  notes: NoteMap;
  onWeekClick: (weekStartDate: Date) => void;
}

export const LifeGrid: React.FC<LifeGridProps> = ({ stats, birthDate, notes, onWeekClick }) => {
  const { totalWeeks, weeksPassed } = stats;
  
  // Parse birthdate safely
  const birth = useMemo(() => {
    const [y, m, d] = birthDate.split('-').map(Number);
    return new Date(y, m - 1, d);
  }, [birthDate]);

  // Pre-calculate which weeks have notes
  const weeksWithNotes = useMemo(() => {
    const indices = new Set<number>();
    Object.keys(notes).forEach(dateStr => {
      const [y, m, d] = dateStr.split('-').map(Number);
      const noteDate = new Date(y, m - 1, d);
      const diffTime = noteDate.getTime() - birth.getTime();
      const diffWeeks = Math.floor(diffTime / (1000 * 60 * 60 * 24 * 7));
      if (diffWeeks >= 0) indices.add(diffWeeks);
    });
    return indices;
  }, [notes, birth]);

  // Generate grid items
  const gridItems = useMemo(() => {
    const items = [];
    
    for (let i = 0; i < totalWeeks; i++) {
      const isPassed = i < weeksPassed;
      const isCurrent = i === Math.floor(weeksPassed);
      const hasNote = weeksWithNotes.has(i);
      
      // Future: Faint, distant stars
      let baseClass = 'bg-white/5 hover:bg-white/20'; 
      let content = null;
      let extraStyles = {};

      if (isCurrent) {
        // The Rose - Current Moment
        baseClass = 'bg-rose-500 animate-pulse z-10 scale-150'; 
        content = <i className="fas fa-fan text-[4px] text-rose-900 flex items-center justify-center h-full w-full animate-spin-slow"></i>; // Stylized rose center
        extraStyles = { boxShadow: '0 0 10px rgba(244, 63, 94, 0.8), 0 0 20px rgba(244, 63, 94, 0.4)' };
      } else if (isPassed) {
        // Past: Golden Wheat Fields
        // Gradient from pale yellow to golden amber based on age
        if (i < 18 * 52) baseClass = 'bg-yellow-200/50'; // Childhood
        else if (i < 30 * 52) baseClass = 'bg-amber-300/50'; // Youth
        else if (i < 50 * 52) baseClass = 'bg-amber-400/50'; // Adult
        else baseClass = 'bg-orange-300/50'; // Wisdom
      }

      if (hasNote) {
        // Note: A bright star
        content = <i className="fas fa-star text-[6px] text-white flex items-center justify-center h-full w-full drop-shadow-[0_0_2px_gold]"></i>;
        if (!isCurrent) {
             baseClass = 'bg-amber-400/80 z-10'; 
             extraStyles = { boxShadow: '0 0 8px rgba(251, 191, 36, 0.5)' };
        }
      }

      items.push(
        <div
          key={i}
          onClick={() => {
            const weekStart = new Date(birth);
            weekStart.setDate(birth.getDate() + (i * 7));
            onWeekClick(weekStart);
          }}
          className={`w-[0.4rem] h-[0.4rem] rounded-full transition-all duration-500 cursor-pointer hover:scale-150 hover:z-20 ${baseClass}`}
          style={extraStyles}
          title={`Week ${i + 1}`}
        >
          {content}
        </div>
      );
    }
    return items;
  }, [totalWeeks, weeksPassed, weeksWithNotes, birth, onWeekClick]);

  return (
    <div className="glass-panel p-6 md:p-8 rounded-[2.5rem] flex flex-col h-full overflow-hidden border border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.1)] relative">
      {/* Wheat Field Background Pattern */}
      <div className="absolute inset-0 pointer-events-none opacity-5 z-0" style={{
         backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M20 40 C20 30 25 20 30 10 M20 40 C20 30 15 20 10 10' stroke='%23fbbf24' stroke-width='1' fill='none'/%3E%3C/svg%3E")`,
         maskImage: 'linear-gradient(to top, black, transparent)'
      }}></div>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 shrink-0 z-10">
        <div>
          <h3 className="text-xl tracking-wide text-amber-50 flex items-center gap-3 font-serif romantic-font">
            <i className="fas fa-certificate text-amber-300/60"></i>
            Field of Stars
          </h3>
          <p className="text-amber-100/50 text-xs mt-1 font-light ml-1 handwriting text-lg">"The wheat fields have nothing to say to me. And that is sad. But you have hair that is the color of gold..."</p>
        </div>
        
        <div className="flex flex-wrap gap-2 text-[10px] font-medium text-slate-300 bg-white/5 p-2 rounded-xl border border-white/10 backdrop-blur-md">
          <div className="px-2 py-1 flex items-center gap-1.5 text-amber-100/80">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-300/60"></span> The Wheat (Past)
          </div>
          <div className="px-2 py-1 flex items-center gap-1.5 text-rose-100/80">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shadow-[0_0_5px_rgba(244,63,94,0.8)]"></span> The Rose (Now)
          </div>
          <div className="px-2 py-1 flex items-center gap-1.5 text-white/80">
            <span className="w-1.5 h-1.5 rounded-full bg-white/10 border border-white/20"></span> The Unknown
          </div>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 min-h-0 bg-black/10 rounded-2xl p-4 border border-white/5 shadow-inner z-10">
        <div 
          className="grid gap-[4px] mx-auto w-fit"
          style={{ gridTemplateColumns: `repeat(${window.innerWidth < 640 ? 26 : 52}, minmax(0, 1fr))` }}
        >
          {gridItems}
        </div>
      </div>
      
      <p className="text-center text-xs text-amber-100/30 mt-4 flex items-center justify-center gap-2 opacity-80 font-light tracking-wide z-10">
        Each dot is a star in your sky.
      </p>
    </div>
  );
};