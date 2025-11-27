import React, { useEffect, useState, useRef } from 'react';
import { LifeStats, NoteMap, SavedReflection, ChatSession, ChatMessage } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { chatWithGemini, generateDailySummary } from '../services/geminiService';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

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

export const Dashboard: React.FC<DashboardProps> = ({
  stats, name, aiReflection, onRefreshReflection, isLoadingAi, notes, onSaveNote,
  onSaveReflection, savedReflections, onOpenReflectionList
}) => {
  // Animation state for progress bar
  const [animatedPercent, setAnimatedPercent] = useState(0);

  // Daily Note State (for saving summary)
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  // Clock State
  const [currentTime, setCurrentTime] = useState(new Date());
  const [todayProgress, setTodayProgress] = useState(0);

  // Chat State - Multi-session support
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [showSessionList, setShowSessionList] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Get current session messages
  const currentSession = chatSessions.find(s => s.id === currentSessionId);
  const chatMessages = currentSession?.messages || [];

  // Speech Recognition State
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Load chat sessions from localStorage on mount
  useEffect(() => {
    const savedSessions = localStorage.getItem('chatSessions');
    if (savedSessions) {
      try {
        const sessions = JSON.parse(savedSessions) as ChatSession[];
        if (sessions.length > 0) {
          setChatSessions(sessions);
          setCurrentSessionId(sessions[0].id);
        } else {
          // Create first session if none exist
          const newSession: ChatSession = {
            id: Date.now().toString(),
            title: `Chat ${new Date().toLocaleDateString()}`,
            messages: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };
          setChatSessions([newSession]);
          setCurrentSessionId(newSession.id);
        }
      } catch (e) {
        console.error('Failed to load chat sessions:', e);
        // Create first session on error
        const newSession: ChatSession = {
          id: Date.now().toString(),
          title: `Chat ${new Date().toLocaleDateString()}`,
          messages: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        setChatSessions([newSession]);
        setCurrentSessionId(newSession.id);
      }
    } else {
      // Create first session if none exist
      const newSession: ChatSession = {
        id: Date.now().toString(),
        title: `Chat ${new Date().toLocaleDateString()}`,
        messages: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      setChatSessions([newSession]);
      setCurrentSessionId(newSession.id);
    }
  }, []);

  // Save chat sessions to localStorage whenever they change
  useEffect(() => {
    if (chatSessions.length > 0) {
      localStorage.setItem('chatSessions', JSON.stringify(chatSessions));
    }
  }, [chatSessions]);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now);
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const msPassed = now.getTime() - startOfDay.getTime();
      const totalMs = 24 * 60 * 60 * 1000;
      setTodayProgress((msPassed / totalMs) * 100);
    };

    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Chat session management functions
  const createNewSession = () => {
    const newSession: ChatSession = {
      id: Date.now().toString(),
      title: `Chat ${new Date().toLocaleDateString()}`,
      messages: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setChatSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
    return newSession.id;
  };

  const updateSessionMessages = (sessionId: string, messages: ChatMessage[]) => {
    setChatSessions(prev => prev.map(session => {
      if (session.id === sessionId) {
        const firstUserMessage = messages.find(m => m.role === 'user');
        const title = firstUserMessage?.text.slice(0, 20) || `Chat ${new Date(session.createdAt).toLocaleDateString()}`;
        return {
          ...session,
          messages,
          title,
          updatedAt: new Date().toISOString()
        };
      }
      return session;
    }));
  };

  const deleteSession = (sessionId: string) => {
    if (window.confirm('Are you sure you want to delete this conversation?')) {
      setChatSessions(prev => {
        const filtered = prev.filter(s => s.id !== sessionId);
        if (currentSessionId === sessionId) {
          setCurrentSessionId(filtered.length > 0 ? filtered[0].id : null);
        }
        return filtered;
      });
    }
  };

  // Speech Recognition Setup
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'zh-CN'; // Default to Chinese

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setChatInput((prev) => prev + transcript);
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, []);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (e) {
        console.error("Failed to start speech recognition", e);
      }
    }
  };

  // Check if current reflection is already saved
  const isReflectionSaved = savedReflections.some(r => r.text === aiReflection);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedPercent(stats.percentage);
    }, 300);
    return () => clearTimeout(timer);
  }, [stats.percentage]);

  const handleSendMessage = async () => {
    if (!chatInput.trim() || isChatLoading || !currentSessionId) return;

    const newMessage: ChatMessage = { role: 'user', text: chatInput };
    const newHistory = [...chatMessages, newMessage];
    updateSessionMessages(currentSessionId, newHistory);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const aiResponse = await chatWithGemini(chatMessages, chatInput);
      updateSessionMessages(currentSessionId, [...newHistory, { role: 'ai', text: aiResponse }]);
    } catch (e) {
      console.error(e);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleResetChat = () => {
    if (!currentSessionId) return;
    if (window.confirm('Are you sure you want to clear this conversation?')) {
      updateSessionMessages(currentSessionId, []);
      setLastSummaryIndex(null);
      setSavedSummaryIndex(null);
      setShowSaveSuccess(false);
    }
  };

  const [lastSummaryIndex, setLastSummaryIndex] = useState<number | null>(null);
  const [savedSummaryIndex, setSavedSummaryIndex] = useState<number | null>(null);
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);

  const handleGenerateSummary = async () => {
    if (chatMessages.length === 0 || !currentSessionId) return;
    setIsChatLoading(true);
    try {
      const summary = await generateDailySummary(chatMessages);
      const newMessages = [...chatMessages, { role: 'ai' as const, text: summary }];
      updateSessionMessages(currentSessionId, newMessages);
      setLastSummaryIndex(newMessages.length - 1);
    } catch (e) {
      console.error(e);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleSaveSummaryToNote = (summaryText: string, messageIndex: number) => {
    const currentNote = (notes[todayKey] || '').trim();
    const separator = currentNote ? '\n\n---\n\n' : '';
    const newNote = currentNote + separator + summaryText;
    onSaveNote(todayKey, newNote);
    setSavedSummaryIndex(messageIndex);
    setShowSaveSuccess(true);
    setTimeout(() => {
      setShowSaveSuccess(false);
    }, 3000);
  };

  // Scroll to bottom of chat
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [chatMessages]);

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
      <div className="relative overflow-hidden glass-panel p-8 md:p-10 rounded-[2.5rem] text-white border border-amber-100/10 shadow-[0_15px_50px_rgba(0,0,0,0.2)] transition-all duration-500 hover:scale-[1.01] hover:shadow-[0_20px_60px_rgba(251,191,36,0.15)] hover:border-amber-200/20 active:scale-[0.99] cursor-pointer group">
        {/* Scarf Flow Background */}
        <div className="absolute inset-0 bg-gradient-to-r from-amber-200/5 via-transparent to-rose-300/5 pointer-events-none transition-opacity duration-500 group-hover:opacity-80"></div>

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

      {/* Today's Clock Section */}
      <div className="glass-panel p-6 rounded-3xl flex flex-col sm:flex-row items-center justify-between gap-6 border border-white/10 relative overflow-hidden group hover:bg-white/5 transition-colors">
         <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-indigo-500/5 to-purple-500/5 pointer-events-none"></div>

         <div className="flex items-center gap-4 z-10">
            <div className="w-12 h-12 rounded-full bg-indigo-400/20 flex items-center justify-center text-indigo-200 shadow-[0_0_15px_rgba(99,102,241,0.3)] group-hover:scale-110 transition-transform duration-500">
               <i className="fas fa-clock text-xl"></i>
            </div>
            <div>
               <h3 className="text-amber-50 font-medium text-lg romantic-font">Today's Orbit</h3>
               <p className="text-amber-100/50 text-xs uppercase tracking-wider">24 Hour Cycle</p>
            </div>
         </div>

         <div className="flex-1 w-full sm:w-auto flex flex-col items-end z-10">
            <div className="flex items-baseline gap-2 mb-2">
               <span className="text-3xl font-light text-white tabular-nums tracking-widest font-mono drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]">
                  {currentTime.toLocaleTimeString('en-GB', { hour12: false })}
               </span>
               <span className="text-indigo-200 text-sm font-medium bg-indigo-500/20 px-2 py-0.5 rounded-full border border-indigo-500/20">
                  {todayProgress.toFixed(1)}%
               </span>
            </div>

            <div className="w-full sm:w-64 h-2 bg-black/20 rounded-full overflow-hidden backdrop-blur-sm border border-white/5">
               <div
                  className="h-full bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 transition-all duration-1000 relative shadow-[0_0_10px_rgba(168,85,247,0.5)]"
                  style={{ width: `${todayProgress}%` }}
               >
                  <div className="absolute right-0 top-0 bottom-0 w-[2px] bg-white blur-[1px]"></div>
               </div>
            </div>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        <div className="lg:col-span-2 space-y-6">

          {/* Chat with the Fox Card */}
          <div className="glass-card p-6 rounded-[2rem] relative group border border-white/10 transition-all duration-500 min-h-[500px]">
            <div className="flex items-center justify-between mb-5 border-b border-white/5 pb-4">
              <div className="flex items-center gap-4 flex-1">
                <div className="w-10 h-10 rounded-2xl bg-indigo-500/30 text-indigo-100 flex items-center justify-center border border-white/10">
                  <i className="fas fa-comments"></i>
                </div>
                <div className="flex-1">
                   <h3 className="font-medium text-amber-50 text-lg handwriting tracking-wide text-2xl">
                     {currentSession?.title || "Chat with the Fox"}
                   </h3>
                   <p className="text-xs text-amber-100/50">
                     {chatMessages.length > 0 ? `${chatMessages.length} messages` : "Discovering thoughts together..."}
                   </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowSessionList(!showSessionList)}
                  className="px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 border bg-white/5 text-slate-400 border-white/5 hover:bg-white/10 hover:text-indigo-400"
                  title="Conversations"
                >
                  <i className="fas fa-list"></i>
                  Conversations
                </button>
                <button
                  onClick={createNewSession}
                  className="px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 border bg-indigo-500/20 text-indigo-100 border-indigo-500/20 hover:bg-indigo-500/30"
                  title="New Chat"
                >
                  <i className="fas fa-plus"></i>
                  New
                </button>
                <button
                  onClick={handleResetChat}
                  className="px-2.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 border bg-white/5 text-slate-400 border-white/5 hover:bg-white/10 hover:text-rose-400"
                  title="Clear Chat"
                >
                  <i className="fas fa-trash-alt"></i>
                </button>
                <button
                  onClick={handleGenerateSummary}
                  disabled={chatMessages.length === 0 || isChatLoading}
                  className="px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 border bg-indigo-500/20 text-indigo-100 border-indigo-500/20 hover:bg-indigo-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Generate Summary"
                >
                  <i className="fas fa-magic"></i> Summary
                </button>
              </div>
            </div>

            {/* Session List Sidebar */}
            {showSessionList && (
              <div className="absolute right-0 top-20 z-50 w-64 bg-black/90 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl max-h-[400px] overflow-y-auto custom-scrollbar">
                <div className="p-3 border-b border-white/5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-amber-100/70 uppercase tracking-wider">Conversations</span>
                    <button
                      onClick={() => setShowSessionList(false)}
                      className="w-6 h-6 flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-all"
                    >
                      <i className="fas fa-times text-xs"></i>
                    </button>
                  </div>
                </div>
                <div className="p-2 space-y-1">
                  {chatSessions.map((session) => (
                    <div
                      key={session.id}
                      className={`p-3 rounded-xl cursor-pointer transition-all group ${
                        currentSessionId === session.id
                          ? 'bg-indigo-500/20 border border-indigo-500/30'
                          : 'bg-white/5 border border-transparent hover:bg-white/10'
                      }`}
                      onClick={() => {
                        setCurrentSessionId(session.id);
                        setShowSessionList(false);
                        setLastSummaryIndex(null);
                        setSavedSummaryIndex(null);
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-amber-50 truncate">{session.title}</div>
                          <div className="text-xs text-amber-100/50 mt-1">
                            {session.messages.length} messages
                          </div>
                          <div className="text-[10px] text-amber-100/30 mt-1">
                            {new Date(session.updatedAt).toLocaleDateString()}
                          </div>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteSession(session.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 w-6 h-6 flex items-center justify-center rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 transition-all"
                        >
                          <i className="fas fa-trash-alt text-xs"></i>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="relative h-full">
              <div className="flex flex-col h-[400px]">
                {/* Success Toast */}
                {showSaveSuccess && (
                  <div className="mb-3 px-4 py-2 bg-emerald-500/30 border border-emerald-500/50 rounded-lg flex items-center gap-2 text-emerald-100 text-sm transition-all duration-300 animate-pulse">
                    <i className="fas fa-check-circle"></i>
                    <span>Summary saved to today's note!</span>
                  </div>
                )}

                {/* Chat Messages Area */}
                <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4 mb-4 pr-2" ref={chatContainerRef}>
                   {chatMessages.length === 0 && (
                      <div className="text-center text-amber-100/40 text-sm mt-10 italic">
                        <i className="fas fa-star text-amber-200/20 text-4xl mb-3 block"></i>
                        Say hello to the stars...<br/>
                        Share your day, your worries, or your joy.
                      </div>
                   )}
                   {chatMessages.map((msg, idx) => (
                     <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                       <div className={`max-w-[85%] p-3 rounded-2xl text-sm leading-relaxed ${
                         msg.role === 'user'
                           ? 'bg-indigo-600/40 text-white rounded-br-none border border-indigo-500/30'
                           : 'bg-white/10 text-amber-50 rounded-bl-none border border-white/10'
                       }`}>
                         <ReactMarkdown
                           remarkPlugins={[remarkGfm]}
                           components={markdownComponents}
                         >
                           {msg.text}
                         </ReactMarkdown>
                       </div>
                       {msg.role === 'ai' && idx === lastSummaryIndex && (
                         <button
                           onClick={() => handleSaveSummaryToNote(msg.text, idx)}
                           disabled={savedSummaryIndex === idx}
                           className={`mt-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 border ${
                             savedSummaryIndex === idx
                               ? 'bg-emerald-500/40 text-emerald-50 border-emerald-500/50 cursor-not-allowed'
                               : 'bg-emerald-500/20 text-emerald-100 border border-emerald-500/30 hover:bg-emerald-500/30 hover:text-emerald-50'
                           }`}
                           title={savedSummaryIndex === idx ? "Saved!" : "Save to Today's Note"}
                         >
                           <i className={`fas ${savedSummaryIndex === idx ? 'fa-check' : 'fa-save'}`}></i>
                           {savedSummaryIndex === idx ? 'Saved!' : "Save to Today's Note"}
                         </button>
                       )}
                     </div>
                   ))}
                   {isChatLoading && (
                      <div className="flex justify-start">
                        <div className="bg-white/5 text-amber-100/50 px-4 py-2 rounded-2xl rounded-bl-none text-xs italic">
                          Thinking... <i className="fas fa-circle-notch animate-spin ml-1"></i>
                        </div>
                      </div>
                   )}
                </div>

                {/* Chat Input Area */}
                <div className="mt-auto relative">
                  <input
                    type="text"
                    className={`w-full p-3 pr-24 bg-black/30 border border-white/10 rounded-xl focus:ring-1 focus:ring-amber-300/30 focus:border-amber-300/30 outline-none text-sm text-slate-100 placeholder:text-white/20 ${isListening ? 'ring-1 ring-rose-500/50 border-rose-500/50' : ''}`}
                    placeholder={isListening ? "Listening..." : "Type your thoughts..."}
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    disabled={isChatLoading}
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    <button
                      onClick={toggleListening}
                      disabled={isChatLoading}
                      className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${
                        isListening
                          ? 'bg-rose-500 text-white animate-pulse'
                          : 'bg-white/5 text-amber-100/50 hover:bg-white/10 hover:text-amber-100'
                      } disabled:opacity-50 disabled:cursor-not-allowed`}
                      title="Voice Input"
                    >
                      <i className={`fas ${isListening ? 'fa-microphone-slash' : 'fa-microphone'}`}></i>
                    </button>
                    <button
                      onClick={handleSendMessage}
                      disabled={isChatLoading || !chatInput.trim()}
                      className="w-8 h-8 flex items-center justify-center rounded-lg bg-indigo-500/40 text-white hover:bg-indigo-500/60 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <i className="fas fa-paper-plane text-xs"></i>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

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
                <div className="text-sm text-amber-50 leading-relaxed italic relative z-10 pl-2 min-h-[60px] flex items-center font-serif tracking-wide">
                  {isLoadingAi ? (
                    <span className="flex items-center gap-2 text-amber-100/40">
                      Listening to the stars<span className="animate-pulse">...</span>
                    </span>
                  ) : (
                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                      {aiReflection}
                    </ReactMarkdown>
                  )}
                </div>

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
