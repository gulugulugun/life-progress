import React, { useState } from 'react';
import { NoteMap } from '../types';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface NoteModalProps {
  weekStartDate: Date;
  notes: NoteMap;
  onSave: (date: string, content: string) => void;
  onClose: () => void;
}

const markdownComponents = {
  p: ({node, ...props}: any) => <p className="mb-2 last:mb-0 leading-relaxed" {...props} />,
  ul: ({node, ...props}: any) => <ul className="list-disc list-inside mb-2 space-y-1" {...props} />,
  ol: ({node, ...props}: any) => <ol className="list-decimal list-inside mb-2 space-y-1" {...props} />,
  li: ({node, ...props}: any) => <li className="" {...props} />,
  a: ({node, ...props}: any) => <a className="text-amber-300 hover:underline" target="_blank" rel="noopener noreferrer" {...props} />,
  blockquote: ({node, ...props}: any) => <blockquote className="border-l-2 border-amber-300/50 pl-3 italic my-2 text-white/70" {...props} />,
  code: ({node, inline, className, children, ...props}: any) =>
    inline ? (
      <code className="bg-black/30 rounded px-1 py-0.5 text-xs font-mono text-amber-200" {...props}>{children}</code>
    ) : (
      <pre className="bg-black/30 rounded-lg p-3 mb-2 overflow-x-auto text-xs font-mono text-amber-100 border border-white/5">
        <code className={className} {...props}>{children}</code>
      </pre>
    ),
  strong: ({node, ...props}: any) => <strong className="font-bold text-amber-100" {...props} />,
  em: ({node, ...props}: any) => <em className="italic text-indigo-200" {...props} />,
};

export const NoteModal: React.FC<NoteModalProps> = ({ weekStartDate, notes, onSave, onClose }) => {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStartDate);
    d.setDate(weekStartDate.getDate() + i);
    return d;
  });

  const [selectedDate, setSelectedDate] = useState<Date>(days[0]);
  const [isPreview, setIsPreview] = useState(false);

  const formatDateKey = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const selectedKey = formatDateKey(selectedDate);
  const [currentNote, setCurrentNote] = useState(notes[selectedKey] || '');

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    const note = notes[formatDateKey(date)] || '';
    setCurrentNote(note);
    // Reset to edit mode if empty, or preview if content exists?
    // Keeping user preference or default to edit seems safer.
    // But user said "when I open it again", implying they want to read.
    if (note) {
       // Optional: setIsPreview(true);
    }
  };

  const handleSave = () => {
    onSave(selectedKey, currentNote);
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 transition-all">
      <div className="glass-panel rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden animate-fade-in-up flex flex-col max-h-[90vh] border border-white/10">
        {/* Header */}
        <div className="bg-indigo-900/40 p-6 flex justify-between items-center shrink-0 border-b border-white/10">
          <div>
            <h3 className="text-xl font-serif font-bold flex items-center gap-2 text-amber-50">
              <div className="w-8 h-8 rounded-full bg-amber-400/20 flex items-center justify-center border border-amber-400/20">
                 <i className="fas fa-book-open text-amber-200 text-sm"></i>
              </div>
              Planet Journal
            </h3>
            <p className="text-amber-100/50 text-xs mt-1 ml-10 opacity-80 font-mono tracking-wider">
              SECTOR: {days[0].toLocaleDateString()} — {days[6].toLocaleDateString()}
            </p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors text-slate-300 hover:text-white">
            <i className="fas fa-times text-sm"></i>
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-col md:flex-row h-full overflow-hidden">
          {/* Day Selector Sidebar */}
          <div className="w-full md:w-44 bg-black/20 border-b md:border-b-0 md:border-r border-white/5 p-3 overflow-x-auto md:overflow-y-auto flex md:flex-col gap-2 shrink-0 custom-scrollbar">
            {days.map((day) => {
              const key = formatDateKey(day);
              const hasNote = !!notes[key];
              const isSelected = key === selectedKey;

              return (
                <button
                  key={key}
                  onClick={() => handleDateClick(day)}
                  className={`
                    relative flex-shrink-0 md:w-full p-3 rounded-xl text-left transition-all group border
                    ${isSelected
                      ? 'bg-amber-400/20 border-amber-300/30 shadow-[0_0_10px_rgba(251,191,36,0.1)]'
                      : 'bg-transparent border-transparent hover:bg-white/5 text-slate-400'}
                  `}
                >
                  <div className="flex justify-between items-start">
                    <div className={`font-bold text-sm ${isSelected ? 'text-amber-200' : 'text-slate-400'}`}>
                      {day.toLocaleDateString(undefined, { weekday: 'short' })}
                    </div>
                    {hasNote && <i className="fas fa-star text-[8px] text-amber-300 mt-1 shadow-[0_0_5px_rgba(252,211,77,0.6)]"></i>}
                  </div>

                  <div className="flex items-center gap-2 mt-1">
                     <span className={`text-lg font-bold ${isSelected ? 'text-white' : 'text-slate-400'}`}>{day.getDate()}</span>
                     {isToday(day) && <span className="text-[9px] bg-rose-400 text-white px-1.5 py-0.5 rounded font-bold shadow-md">NOW</span>}
                  </div>

                  {isSelected && <div className="absolute left-0 top-3 bottom-3 w-1 bg-amber-400 rounded-r-full shadow-[0_0_8px_rgba(251,191,36,0.6)]"></div>}
                </button>
              );
            })}
          </div>

          {/* Editor Area */}
          <div className="flex-1 p-6 flex flex-col bg-transparent overflow-hidden relative">
            <div className="mb-4 flex justify-between items-end border-b border-white/5 pb-2">
              <span className="text-lg font-serif font-bold text-amber-50 flex items-center gap-2">
                 {selectedDate.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}
                 <span className="text-amber-200/50 text-sm font-sans font-normal">
                   {selectedDate.toLocaleDateString(undefined, { weekday: 'long' })}
                 </span>
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setIsPreview(!isPreview)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${isPreview ? 'bg-indigo-500/20 text-indigo-100 border-indigo-500/30' : 'bg-white/5 text-slate-400 border-white/5 hover:bg-white/10'}`}
                >
                  <i className={`fas ${isPreview ? 'fa-edit' : 'fa-eye'} mr-1`}></i>
                  {isPreview ? 'Edit' : 'Preview'}
                </button>
              </div>
            </div>

            {isPreview ? (
              <div className="flex-1 w-full p-4 bg-black/20 border border-white/10 rounded-xl overflow-y-auto custom-scrollbar text-amber-50 font-serif">
                {currentNote ? (
                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                    {currentNote}
                  </ReactMarkdown>
                ) : (
                  <span className="text-slate-500 italic">Nothing inscribed yet...</span>
                )}
              </div>
            ) : (
              <textarea
                className="flex-1 w-full p-4 bg-black/20 border border-white/10 rounded-xl resize-none focus:ring-2 focus:ring-amber-300/30 focus:border-amber-300/30 focus:bg-black/30 outline-none text-amber-50 leading-relaxed placeholder:text-slate-500 transition-all font-serif"
                placeholder="Record your observations of the universe... (Markdown supported)"
                value={currentNote}
                onChange={(e) => setCurrentNote(e.target.value)}
              />
            )}

            <div className="mt-4 flex justify-end gap-3">
              <button
                onClick={handleSave}
                className="px-8 py-2.5 bg-amber-500/80 text-white rounded-xl hover:bg-amber-500 transition-colors shadow-lg shadow-amber-500/20 flex items-center gap-2 font-bold text-sm border border-amber-400/20 backdrop-blur-sm"
              >
                <i className="fas fa-save"></i> Inscribe
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
