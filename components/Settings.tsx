import React, { useState, useEffect } from 'react';
import { UserSettings } from '../types';

interface SettingsProps {
  settings: UserSettings;
  onSave: (settings: UserSettings) => void;
  onCancel: () => void;
  isFirstRun: boolean;
}

export const Settings: React.FC<SettingsProps> = ({ settings, onSave, onCancel, isFirstRun }) => {
  const [formData, setFormData] = useState<UserSettings>(settings);
  const [previewAge, setPreviewAge] = useState<string>('');

  useEffect(() => {
    if (formData.birthDate) {
      const [y, m, d] = formData.birthDate.split('-').map(Number);
      if (y && m && d) {
        const birth = new Date(y, m - 1, d);
        const now = new Date();
        const diff = now.getTime() - birth.getTime();
        const age = diff / (1000 * 60 * 60 * 24 * 365.25);
        if (age > 0 && age < 150) {
          setPreviewAge(`${age.toFixed(2)} Years`);
        } else {
          setPreviewAge('Invalid Date');
        }
      }
    }
  }, [formData.birthDate]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'lifeExpectancy' ? parseInt(value) || 0 : value
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 transition-all duration-300">
      <div className="glass-panel rounded-[2rem] w-full max-w-md overflow-hidden animate-fade-in-up border border-amber-200/20 shadow-2xl">
        <div className="bg-gradient-to-r from-indigo-900 to-blue-900 p-8 text-white relative overflow-hidden border-b border-white/10">
          <div className="relative z-10">
            <h2 className="text-2xl font-serif flex items-center gap-2 text-amber-50">
              <i className="fas fa-rocket text-amber-300"></i>
              {isFirstRun ? 'Start Your Journey' : 'Adjust Coordinates'}
            </h2>
            <p className="text-amber-100/60 text-sm mt-2 font-light handwriting text-lg">
              "Straight ahead of him, nobody can go very far..."
            </p>
          </div>
          <i className="fas fa-star absolute right-4 top-4 text-8xl text-amber-300 opacity-10 pointer-events-none rotate-12"></i>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div className="space-y-1">
            <label className="block text-xs font-bold text-amber-100/70 uppercase tracking-wider ml-1">Explorer Name</label>
            <div className="relative">
              <i className="fas fa-user absolute left-4 top-3.5 text-amber-200/50 text-sm"></i>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full pl-10 pr-4 py-3 glass-input rounded-xl focus:ring-2 focus:ring-amber-300/50 outline-none transition-all text-amber-50 font-medium placeholder-amber-200/20 bg-black/20"
                placeholder="The Little Prince"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-amber-100/70 uppercase tracking-wider ml-1">Arrival Date (Birth)</label>
            <div className="relative">
              <i className="fas fa-birthday-cake absolute left-4 top-3.5 text-amber-200/50 text-sm"></i>
              <input
                type="date"
                name="birthDate"
                value={formData.birthDate}
                onChange={handleChange}
                className="w-full pl-10 pr-4 py-3 glass-input rounded-xl focus:ring-2 focus:ring-amber-300/50 outline-none transition-all text-amber-50 font-medium bg-black/20 [color-scheme:dark]"
                required
              />
            </div>
            {previewAge && previewAge !== 'Invalid Date' && (
              <p className="text-xs text-emerald-200 mt-2 flex items-center gap-1.5 pl-1 font-medium bg-emerald-500/10 w-fit px-2 py-1 rounded-md border border-emerald-500/20">
                <i className="fas fa-check-circle"></i>
                Current: {previewAge}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-amber-100/70 uppercase tracking-wider ml-1">
              Journey Duration (Years)
            </label>
            <div className="relative">
              <i className="fas fa-hourglass-half absolute left-4 top-3.5 text-amber-200/50 text-sm"></i>
              <input
                type="number"
                name="lifeExpectancy"
                value={formData.lifeExpectancy}
                onChange={handleChange}
                min="1"
                max="150"
                className="w-full pl-10 pr-4 py-3 glass-input rounded-xl focus:ring-2 focus:ring-amber-300/50 outline-none transition-all text-amber-50 font-medium bg-black/20"
                required
              />
            </div>
          </div>

          <div className="flex gap-4 pt-4">
            {!isFirstRun && (
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 px-4 py-3 text-slate-300 hover:text-white hover:bg-white/10 border border-white/10 rounded-xl font-bold transition-all"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="flex-1 px-4 py-3 bg-amber-500/80 hover:bg-amber-500 text-white rounded-xl font-bold transition-all shadow-lg shadow-amber-500/20 hover:-translate-y-0.5 backdrop-blur-sm"
            >
              {isFirstRun ? 'Begin Journey' : 'Save Coordinates'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};