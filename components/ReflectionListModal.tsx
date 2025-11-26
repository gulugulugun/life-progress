import React from 'react';
import { SavedReflection } from '../types';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface ReflectionListModalProps {
  reflections: SavedReflection[];
  onClose: () => void;
  onRemove: (id: string) => void;
}

const markdownComponents = {
  p: ({node, ...props}: any) => <p className="text-amber-50 italic leading-relaxed text-sm font-medium font-serif mb-2 last:mb-0" {...props} />,
  ul: ({node, ...props}: any) => <ul className="list-disc list-inside mb-2 space-y-1 text-amber-50 text-sm" {...props} />,
  ol: ({node, ...props}: any) => <ol className="list-decimal list-inside mb-2 space-y-1 text-amber-50 text-sm" {...props} />,
  li: ({node, ...props}: any) => <li className="" {...props} />,
  strong: ({node, ...props}: any) => <strong className="font-bold text-amber-100" {...props} />,
  em: ({node, ...props}: any) => <em className="italic text-indigo-200" {...props} />,
};

export const ReflectionListModal: React.FC<ReflectionListModalProps> = ({ reflections, onClose, onRemove }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 transition-all">
      <div className="glass-panel rounded-[2rem] shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col animate-fade-in-up overflow-hidden border border-white/10">
        <div className="bg-indigo-900/40 p-5 border-b border-white/5 flex justify-between items-center shrink-0">
          <h3 className="text-lg font-serif font-bold flex items-center gap-2 text-amber-50">
            <div className="w-8 h-8 rounded-full bg-rose-500/20 flex items-center justify-center border border-rose-500/20">
              <i className="fas fa-heart text-rose-400 text-sm"></i>
            </div>
            Collected Wisdom
          </h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center transition-colors">
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4 custom-scrollbar bg-black/20">
          {reflections.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-500">
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4 border border-white/5">
                 <i className="fas fa-star text-2xl opacity-50"></i>
              </div>
              <p className="font-medium handwriting text-xl">No stars collected yet</p>
              <p className="text-xs opacity-50 mt-1">Explore the galaxy to find wisdom</p>
            </div>
          ) : (
            reflections.map((item) => (
              <div key={item.id} className="glass-card p-5 rounded-2xl relative group hover:bg-white/5 transition-all duration-300 border border-white/5">
                <i className="fas fa-quote-left absolute top-4 left-4 text-white/5 text-2xl z-0"></i>
                <div className="relative z-10 pl-2">
                  <div className="text-amber-50 italic leading-relaxed text-sm font-medium font-serif">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={markdownComponents}
                    >
                      {item.text}
                    </ReactMarkdown>
                  </div>
                  <div className="mt-3 pt-3 border-t border-white/5 flex justify-between items-center">
                     <span className="text-[10px] text-amber-100/50 bg-white/5 px-2 py-1 rounded-md border border-white/5">
                       {new Date(item.date).toLocaleDateString()}
                     </span>
                     <button
                      onClick={() => onRemove(item.id)}
                      className="text-slate-500 hover:text-rose-400 transition-colors p-1.5 rounded-full hover:bg-rose-500/10"
                      title="Delete"
                    >
                      <i className="fas fa-trash-alt text-xs"></i>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
