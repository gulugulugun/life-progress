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

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  role: 'user' | 'ai';
  text: string;
}

export enum ViewMode {
  DASHBOARD = 'DASHBOARD',
  GRID = 'GRID',
  SETTINGS = 'SETTINGS'
}