import React, { useState, useEffect, useCallback } from 'react';
import { Auth } from '@supabase/auth-ui-react';
import { ThemeSupa } from '@supabase/auth-ui-shared';
import { Session } from '@supabase/supabase-js';
import { supabase } from './services/supabaseClient';
import { Settings } from './components/Settings';
import { Dashboard } from './components/Dashboard';
import { LifeGrid } from './components/LifeGrid';
import { NoteModal } from './components/NoteModal';
import { ReflectionListModal } from './components/ReflectionListModal';
import { ArticleView } from './components/ArticleView';
import { UserSettings, LifeStats, ViewMode, NoteMap, SavedReflection } from './types';
import { DEFAULT_BIRTH_DATE, DEFAULT_LIFE_EXPECTANCY, DEFAULT_NAME } from './constants';
import { generateLifeReflection } from './services/geminiService';

const App: React.FC = () => {
  // Auth State
  const [session, setSession] = useState<Session | null>(null);

  // Settings State
  const [settings, setSettings] = useState<UserSettings>({
    birthDate: DEFAULT_BIRTH_DATE,
    lifeExpectancy: DEFAULT_LIFE_EXPECTANCY,
    name: DEFAULT_NAME
  });

  // Notes State
  const [notes, setNotes] = useState<NoteMap>({});

  // Saved Reflections State
  const [savedReflections, setSavedReflections] = useState<SavedReflection[]>([]);

  // UI State
  const [isFirstRun, setIsFirstRun] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [currentView, setCurrentView] = useState<ViewMode>(ViewMode.DASHBOARD);
  const [stats, setStats] = useState<LifeStats | null>(null);
  const [aiReflection, setAiReflection] = useState<string>("正在连接星空，读取你的时间轨迹...");
  const [loadingReflection, setLoadingReflection] = useState(false);

  // Modal State
  const [selectedWeekStart, setSelectedWeekStart] = useState<Date | null>(null);
  const [showReflectionList, setShowReflectionList] = useState(false);

  // Initialize Session
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Load Data from Supabase
  useEffect(() => {
    if (!session?.user) return;

    const loadData = async () => {
      try {
        // 1. Load Profile
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();

        if (profile) {
          setSettings({
            birthDate: profile.birth_date || DEFAULT_BIRTH_DATE,
            lifeExpectancy: profile.life_expectancy || DEFAULT_LIFE_EXPECTANCY,
            name: profile.name || DEFAULT_NAME
          });
          setIsFirstRun(false);
        } else {
          setIsFirstRun(true);
          setShowSettings(true);
        }

        // 2. Load Notes
        const { data: notesData } = await supabase
          .from('notes')
          .select('date_key, content')
          .eq('user_id', session.user.id);

        if (notesData) {
          const noteMap: NoteMap = {};
          notesData.forEach((n: any) => {
            if (n.content) noteMap[n.date_key] = n.content;
          });
          setNotes(noteMap);
        }

        // 3. Load Reflections
        const { data: reflectionsData } = await supabase
          .from('reflections')
          .select('*')
          .eq('user_id', session.user.id)
          .order('created_at', { ascending: false });

        if (reflectionsData) {
          setSavedReflections(reflectionsData.map((r: any) => ({
            id: r.id,
            text: r.text,
            date: r.created_at
          })));
        }

      } catch (error) {
        console.error('Error loading data:', error);
      }
    };

    loadData();
  }, [session]);

  // Stats Calculation
  const calculateStats = useCallback(() => {
    const [y, m, d] = settings.birthDate.split('-').map(Number);
    const birth = new Date(y, m - 1, d);

    if (isNaN(birth.getTime())) {
      const fallbackBirth = new Date(DEFAULT_BIRTH_DATE);
      return {
        yearsPassed: 0,
        monthsPassed: 0,
        weeksPassed: 0,
        daysPassed: 0,
        hoursPassed: 0,
        percentage: 0,
        yearsLeft: settings.lifeExpectancy,
        daysLeft: settings.lifeExpectancy * 365,
        weeksLeft: settings.lifeExpectancy * 52,
        totalWeeks: settings.lifeExpectancy * 52
      };
    }

    const now = new Date();
    const end = new Date(birth);
    end.setFullYear(birth.getFullYear() + settings.lifeExpectancy);

    const totalMs = end.getTime() - birth.getTime();
    const passedMs = now.getTime() - birth.getTime();

    const msPerDay = 1000 * 60 * 60 * 24;
    const msPerYear = msPerDay * 365.25;
    const msPerWeek = msPerDay * 7;

    const percentage = Math.min(100, Math.max(0, (passedMs / totalMs) * 100));

    const yearsPassed = passedMs / msPerYear;
    const daysPassed = Math.floor(passedMs / msPerDay);
    const weeksPassed = passedMs / msPerWeek;

    const yearsLeft = Math.max(0, settings.lifeExpectancy - yearsPassed);
    const daysLeft = Math.max(0, Math.floor((end.getTime() - now.getTime()) / msPerDay));
    const weeksLeft = Math.max(0, (end.getTime() - now.getTime()) / msPerWeek);

    const totalWeeks = totalMs / msPerWeek;

    return {
      yearsPassed,
      monthsPassed: yearsPassed * 12,
      weeksPassed,
      daysPassed,
      hoursPassed: Math.floor(passedMs / (1000 * 60 * 60)),
      percentage,
      yearsLeft,
      daysLeft,
      weeksLeft,
      totalWeeks
    };
  }, [settings]);

  useEffect(() => {
    setStats(calculateStats());
  }, [calculateStats]);

  // AI Reflection
  const fetchReflection = useCallback(async () => {
    if (!stats) return;
    setLoadingReflection(true);
    try {
      const text = await generateLifeReflection(settings.name, stats);
      setAiReflection(text);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingReflection(false);
    }
  }, [stats, settings.name]);

  useEffect(() => {
    if (stats && !isFirstRun && currentView === ViewMode.DASHBOARD) {
       fetchReflection();
       // eslint-disable-next-line react-hooks/exhaustive-deps
    }
  }, [isFirstRun]);

  // Event Handlers
  const handleSaveSettings = async (newSettings: UserSettings) => {
    setSettings(newSettings);
    setIsFirstRun(false);
    setShowSettings(false);

    if (session?.user) {
      const { error } = await supabase
        .from('profiles')
        .upsert({
          id: session.user.id,
          name: newSettings.name,
          birth_date: newSettings.birthDate,
          life_expectancy: newSettings.lifeExpectancy
        });
      if (error) console.error('Error saving settings:', error);
    }
  };

  const handleSaveNote = async (date: string, content: string) => {
    const updatedNotes = { ...notes };
    if (content.trim()) {
      updatedNotes[date] = content;
    } else {
      delete updatedNotes[date];
    }
    setNotes(updatedNotes);

    if (session?.user) {
      // Check if note exists to decide update vs insert logic
      // Note: If you added a UNIQUE constraint on (user_id, date_key), you could just upsert.
      // Here we do a safe check-then-write approach.
      const { data: existing } = await supabase
        .from('notes')
        .select('id')
        .eq('user_id', session.user.id)
        .eq('date_key', date)
        .single();

      if (content.trim()) {
        const payload = {
          user_id: session.user.id,
          date_key: date,
          content: content
        };

        if (existing) {
          await supabase.from('notes').update({ content }).eq('id', existing.id);
        } else {
          await supabase.from('notes').insert(payload);
        }
      } else if (existing) {
        await supabase.from('notes').delete().eq('id', existing.id);
      }
    }
  };

  const handleSaveReflection = async (text: string) => {
    // Optimistic update
    if (savedReflections.some(r => r.text === text)) return;

    const tempId = Date.now().toString();
    const newReflection: SavedReflection = {
      id: tempId,
      text: text,
      date: new Date().toISOString()
    };
    setSavedReflections([newReflection, ...savedReflections]);

    if (session?.user) {
      const { data, error } = await supabase
        .from('reflections')
        .insert({
          user_id: session.user.id,
          text: text
        })
        .select()
        .single();

      if (data) {
        // Update ID with real ID from DB
        setSavedReflections(prev => prev.map(r => r.id === tempId ? { ...r, id: data.id } : r));
      }
      if (error) console.error('Error saving reflection:', error);
    }
  };

  const handleRemoveReflection = async (id: string) => {
    const newSaved = savedReflections.filter(r => r.id !== id);
    setSavedReflections(newSaved);

    if (session?.user) {
      await supabase.from('reflections').delete().eq('id', id);
    }
  };

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#172554] text-white">
        <div className="w-full max-w-md p-8 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20">
          <h1 className="text-2xl font-bold mb-6 text-center">Life Progress</h1>
          <p className="text-center text-sm text-gray-300 mb-8">Sign in to sync your life timeline across devices.</p>
          <Auth
            supabaseClient={supabase}
            appearance={{
              theme: ThemeSupa,
              variables: {
                default: {
                  colors: {
                    brand: '#4f46e5',
                    brandAccent: '#4338ca',
                  }
                }
              }
            }}
            providers={[]}
          />
        </div>
      </div>
    );
  }

  if (!stats) return <div className="min-h-screen flex items-center justify-center text-indigo-300">Loading your timeline...</div>;

  return (
    <div className="min-h-screen pb-24 md:pb-8 selection:bg-indigo-500/30 selection:text-indigo-200">

      {showSettings && (
        <Settings
          settings={settings}
          onSave={handleSaveSettings}
          onCancel={() => setShowSettings(false)}
          isFirstRun={isFirstRun}
        />
      )}

      {selectedWeekStart && (
        <NoteModal
          weekStartDate={selectedWeekStart}
          notes={notes}
          onSave={handleSaveNote}
          onClose={() => setSelectedWeekStart(null)}
        />
      )}

      {showReflectionList && (
        <ReflectionListModal
          reflections={savedReflections}
          onClose={() => setShowReflectionList(false)}
          onRemove={handleRemoveReflection}
        />
      )}

      {/* Mobile Floating Navbar - Glass Style */}
      <nav className="md:hidden fixed bottom-6 left-6 right-6 h-16 glass-panel rounded-full z-40 flex justify-around items-center backdrop-blur-xl border border-white/10 shadow-2xl">
        <button
          onClick={() => setCurrentView(ViewMode.DASHBOARD)}
          className={`flex flex-col items-center gap-1 transition-all duration-300 ${currentView === ViewMode.DASHBOARD ? 'text-indigo-400 scale-110 drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]' : 'text-slate-400'}`}
        >
          <i className="fas fa-chart-pie text-lg"></i>
          <span className="text-[10px] font-medium">概览</span>
        </button>
        <button
          onClick={() => setCurrentView(ViewMode.GRID)}
          className={`flex flex-col items-center gap-1 transition-all duration-300 ${currentView === ViewMode.GRID ? 'text-indigo-400 scale-110 drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]' : 'text-slate-400'}`}
        >
          <i className="fas fa-th text-lg"></i>
          <span className="text-[10px] font-medium">时光格</span>
        </button>
        <button
          onClick={() => setCurrentView(ViewMode.ARTICLES)}
          className={`flex flex-col items-center gap-1 transition-all duration-300 ${currentView === ViewMode.ARTICLES ? 'text-amber-400 scale-110 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]' : 'text-slate-400'}`}
        >
          <i className="fas fa-book-open text-lg"></i>
          <span className="text-[10px] font-medium">文章</span>
        </button>
        <button
           onClick={() => setShowSettings(true)}
           className="flex flex-col items-center gap-1 text-slate-400 active:text-indigo-300 transition-all"
        >
          <i className="fas fa-cog text-lg"></i>
          <span className="text-[10px] font-medium">设置</span>
        </button>
      </nav>

      {/* Desktop Header - Floating Glass Island */}
      <header className="hidden md:flex justify-between items-center px-8 py-4 sticky top-6 z-30 max-w-6xl mx-auto rounded-2xl glass-panel my-6 transition-all duration-300 hover:bg-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl flex items-center justify-center text-white shadow-[0_0_15px_rgba(99,102,241,0.4)]">
            <i className="fas fa-meteor"></i>
          </div>
          <h1 className="font-bold text-xl tracking-tight text-white/90">Life Progress</h1>
        </div>
        <div className="flex gap-1 bg-black/20 p-1.5 rounded-xl border border-white/5">
          <button
            onClick={() => setCurrentView(ViewMode.DASHBOARD)}
            className={`px-6 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${currentView === ViewMode.DASHBOARD ? 'bg-indigo-600/80 text-white shadow-lg shadow-indigo-500/20' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setCurrentView(ViewMode.GRID)}
            className={`px-6 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${currentView === ViewMode.GRID ? 'bg-indigo-600/80 text-white shadow-lg shadow-indigo-500/20' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
          >
            Life Grid
          </button>
          <button
            onClick={() => setCurrentView(ViewMode.ARTICLES)}
            className={`px-6 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${currentView === ViewMode.ARTICLES ? 'bg-amber-500/80 text-white shadow-lg shadow-amber-500/20' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
          >
            Articles
          </button>
        </div>
        <button
          onClick={() => setShowSettings(true)}
          className="w-10 h-10 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 transition-all"
        >
          <i className="fas fa-cog"></i>
        </button>
      </header>

      <main className="max-w-6xl mx-auto p-4 md:p-8 space-y-8 mt-4 md:mt-0">
        {currentView === ViewMode.DASHBOARD ? (
          <div className="animate-fade-in-up">
            <Dashboard
              stats={stats}
              name={settings.name}
              aiReflection={aiReflection}
              onRefreshReflection={fetchReflection}
              isLoadingAi={loadingReflection}
              notes={notes}
              onSaveNote={handleSaveNote}
              onSaveReflection={handleSaveReflection}
              savedReflections={savedReflections}
              onOpenReflectionList={() => setShowReflectionList(true)}
            />
          </div>
        ) : currentView === ViewMode.GRID ? (
          <div className="h-[calc(100vh-140px)] animate-fade-in-up">
             <LifeGrid
               stats={stats}
               birthDate={settings.birthDate}
               notes={notes}
               onWeekClick={setSelectedWeekStart}
             />
          </div>
        ) : currentView === ViewMode.ARTICLES ? (
          <div className="animate-fade-in-up">
            <ArticleView userId={session.user.id} />
          </div>
        ) : null}
      </main>

    </div>
  );
};

export default App;