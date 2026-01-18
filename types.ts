export interface UserSettings {
  birthDate: string; // YYYY-MM-DD
  lifeExpectancy: number;
  name: string;
}

export interface LifeStats {
  yearsPassed: number;
  monthsPassed: number;
  weeksPassed: number;
  daysPassed: number;
  hoursPassed: number;
  percentage: number;
  yearsLeft: number;
  daysLeft: number;
  weeksLeft: number;
  totalWeeks: number;
}

export interface NoteMap {
  [date: string]: string; // YYYY-MM-DD -> Content
}

export interface SavedReflection {
  id: string;
  text: string;
  date: string;
}

export enum ViewMode {
  DASHBOARD = 'DASHBOARD',
  GRID = 'GRID',
  ARTICLES = 'ARTICLES',
  SETTINGS = 'SETTINGS'
}

// 文章分析相关类型
export interface Article {
  id: string;
  title: string;
  link: string;
  source: string | null;
  pub_date: string | null;
  content?: string;
  saved_summary: SavedSummary | null;
  is_read?: boolean;
  created_at: string;
}

export interface SavedSummary {
  summary: string;
  insights: {
    point: string;
    evidence: string;
  }[];
  quotes: string[];
  newConcepts: {
    term: string;
    explanation: string;
  }[];
  worthReading: boolean;
  reason: string;
  saved_at: string;
}

export interface ArticleAnalysis {
  summary: string;
  insights: {
    point: string;
    evidence: string;
  }[];
  quotes: string[];
  newConcepts: {
    term: string;
    explanation: string;
  }[];
  worthReading: boolean;
  reason: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface Subscription {
  id: string;
  name: string;
  rss_url: string;
  is_active: boolean;
  created_at: string;
}