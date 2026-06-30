/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Flame, Plus, Check, Award, TrendingUp, RotateCcw } from 'lucide-react';
import { Habit } from '../types';

interface HabitsTrackerProps {
  habits: Habit[];
  onHabitCompleted: (habitId: string) => void;
  onAddHabit: (name: string, frequency: 'daily' | 'weekly') => void;
}

export default function HabitsTracker({ habits, onHabitCompleted, onAddHabit }: HabitsTrackerProps) {
  const [newHabitName, setNewHabitName] = useState('');
  const [frequency, setFrequency] = useState<'daily' | 'weekly'>('daily');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitName.trim()) {
      setError('Habit name cannot be empty');
      return;
    }
    onAddHabit(newHabitName.trim(), frequency);
    setNewHabitName('');
    setError(null);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <Flame className="w-5 h-5 text-amber-500 fill-amber-100 animate-pulse" />
            Adaptive Habit & Streaks Tracker
          </h3>
          <p className="text-slate-500 text-xs mt-0.5">Track repetitive habits to teach the AI your productivity patterns.</p>
        </div>
        <div className="text-xs font-semibold bg-amber-50 px-2.5 py-1 rounded text-amber-700 font-mono flex items-center gap-1">
          <Award className="w-3.5 h-3.5" /> STREAK FLOWING
        </div>
      </div>

      {/* Habit List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {habits.map((habit) => {
          const todayStr = new Date().toISOString().split('T')[0];
          const isDoneToday = habit.lastCompleted === todayStr;

          return (
            <div
              key={habit.id}
              className={`p-4 rounded-xl border flex items-center justify-between gap-4 transition-all ${isDoneToday ? 'bg-amber-50/20 border-amber-100' : 'bg-slate-50/50 border-slate-100 hover:border-slate-200'}`}
            >
              <div className="space-y-1">
                <p className={`text-xs font-bold ${isDoneToday ? 'text-slate-800' : 'text-slate-700'}`}>{habit.name}</p>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-bold uppercase tracking-wide">
                    {habit.frequency}
                  </span>
                  <span className="text-xs font-bold text-amber-600 font-mono flex items-center gap-0.5">
                    <Flame className="w-3.5 h-3.5 fill-current" /> {habit.streak} Day streak
                  </span>
                </div>
              </div>

              <button
                disabled={isDoneToday}
                onClick={() => onHabitCompleted(habit.id)}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${isDoneToday ? 'bg-amber-500 text-white' : 'border border-slate-200 bg-white text-slate-400 hover:border-amber-400 hover:text-amber-500'}`}
              >
                {isDoneToday ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              </button>
            </div>
          );
        })}
      </div>

      {/* Add Custom Habit Form */}
      <form onSubmit={handleSubmit} className="border-t border-slate-100 pt-4 space-y-3">
        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Initialize Custom Habit Pattern</h4>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={newHabitName}
            onChange={(e) => setNewHabitName(e.target.value)}
            placeholder="e.g. 1h MTech Research Reading"
            className="flex-1 text-xs border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-slate-50"
          />
          <div className="flex gap-2">
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as any)}
              className="text-xs border border-slate-200 rounded-xl px-3 bg-slate-50 font-medium focus:outline-none text-slate-700"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
            <button
              type="submit"
              className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2.5 rounded-xl flex items-center gap-1 transition-all"
            >
              <Plus className="w-4 h-4" /> Add
            </button>
          </div>
        </div>
        {error && <p className="text-[10px] text-red-600">{error}</p>}
      </form>
    </div>
  );
}
