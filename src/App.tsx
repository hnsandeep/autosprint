/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Sparkles, Calendar, Clock, Flame, Award, HelpCircle, Activity, Play, Zap, Users, Plus, Trash2, Check } from 'lucide-react';
import TaskIngestion from './components/TaskIngestion';
import Dashboard from './components/Dashboard';
import SprintPlanner from './components/SprintPlanner';
import HabitsTracker from './components/HabitsTracker';
import ContextNudge from './components/ContextNudge';
import { Task, Habit, ProductivityStats } from './types';
import { apiFetch } from './lib/api';

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [stats, setStats] = useState<ProductivityStats>({
    tasksCompleted: 0,
    sprintsCompleted: 0,
    completionRate: 0,
    deadlinesBeaten: 0,
    currentStreak: 0
  });

  const [activeTab, setActiveTab] = useState<'dashboard' | 'planner' | 'habits'>('dashboard');
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Profile selection state
  const [profiles, setProfiles] = useState<string[]>(() => {
    const saved = localStorage.getItem('autosprint_profiles');
    return saved ? JSON.parse(saved) : ['default'];
  });
  const [activeProfile, setActiveProfile] = useState<string>(() => {
    return localStorage.getItem('autosprint_profile') || 'default';
  });
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');

  // Clock tick
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [tasksRes, habitsRes, statsRes] = await Promise.all([
        apiFetch('/api/tasks'),
        apiFetch('/api/habits'),
        apiFetch('/api/stats')
      ]);

      if (tasksRes.ok && tasksRes.headers.get('content-type')?.includes('application/json')) setTasks(await tasksRes.json());
      if (habitsRes.ok && habitsRes.headers.get('content-type')?.includes('application/json')) setHabits(await habitsRes.json());
      if (statsRes.ok && statsRes.headers.get('content-type')?.includes('application/json')) setStats(await statsRes.json());
    } catch (err) {
      console.error('Error fetching dashboard state:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [activeProfile]);

  const handleSwitchProfile = (pName: string) => {
    localStorage.setItem('autosprint_profile', pName);
    setActiveProfile(pName);
    setShowProfileMenu(false);
  };

  const handleCreateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newProfileName.trim().toLowerCase().replace(/[^a-zA-Z0-9-_]/g, '').slice(0, 20);
    if (!cleaned) return;
    if (!profiles.includes(cleaned)) {
      const updated = [...profiles, cleaned];
      setProfiles(updated);
      localStorage.setItem('autosprint_profiles', JSON.stringify(updated));
    }
    localStorage.setItem('autosprint_profile', cleaned);
    setActiveProfile(cleaned);
    setNewProfileName('');
    setShowProfileMenu(false);
  };

  const handleDeleteProfile = (pName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (pName === 'default') return;
    const updated = profiles.filter(p => p !== pName);
    setProfiles(updated);
    localStorage.setItem('autosprint_profiles', JSON.stringify(updated));
    if (activeProfile === pName) {
      localStorage.setItem('autosprint_profile', 'default');
      setActiveProfile('default');
    }
  };

  const handleTaskAdded = (newTask: Task) => {
    setTasks((prev) => [newTask, ...prev]);
    // Refetch state for accurate metrics
    fetchAllData();
  };

  const handleTaskCompleted = async (taskId: string) => {
    try {
      const res = await apiFetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'completed' })
      });
      if (res.ok) {
        fetchAllData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleTaskDelete = async (taskId: string) => {
    try {
      const res = await apiFetch(`/api/tasks/${taskId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setTasks((prev) => prev.filter(t => t.id !== taskId));
        fetchAllData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSprintCompleted = async (sprintId: string) => {
    try {
      const res = await apiFetch(`/api/sprints/${sprintId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'completed' })
      });
      if (res.ok) {
        fetchAllData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSprintMissed = async (sprintId: string) => {
    try {
      const res = await apiFetch(`/api/sprints/${sprintId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'missed' })
      });
      if (res.ok) {
        fetchAllData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleHabitCompleted = async (habitId: string) => {
    try {
      const res = await apiFetch(`/api/habits/${habitId}/complete`, {
        method: 'POST'
      });
      if (res.ok) {
        fetchAllData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddHabit = async (name: string, freq: 'daily' | 'weekly') => {
    try {
      const res = await apiFetch('/api/habits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, frequency: freq })
      });
      if (res.ok) {
        fetchAllData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F1115] text-slate-200 font-sans flex flex-col">
      {/* Top Professional Header */}
      <header className="sticky top-0 bg-[#1A1D24] border-b border-slate-800/80 z-40 px-6 py-4 shadow-xl backdrop-blur-md/80">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 text-white rounded-2xl shadow-lg shadow-indigo-500/20 flex items-center justify-center">
              <Zap className="w-5 h-5 fill-current text-white animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-xl text-white tracking-tight">AutoSprint</h1>
                <span className="text-[10px] bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                  AI‑First Scheduler
                </span>
              </div>
              <p className="text-slate-400 text-xs font-medium">Missed deadlines, forgotten commitments – solved with agentic planning.</p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold">
            {/* Multi-User Profile Switcher */}
            <div className="relative">
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 px-3.5 py-1.5 rounded-xl transition-all cursor-pointer shadow-sm font-bold capitalize"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Profile: {activeProfile}</span>
              </button>

              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-64 bg-[#1E222B] border border-slate-800 rounded-2xl shadow-2xl z-50 p-4 space-y-3.5 text-slate-300">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="font-extrabold text-slate-200">Switch Workspace</span>
                    <span className="text-[10px] text-slate-500 font-mono font-semibold">Multi-User</span>
                  </div>
                  
                  {/* List profiles */}
                  <div className="max-h-36 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                    {profiles.map((pName) => (
                      <div
                        key={pName}
                        onClick={() => handleSwitchProfile(pName)}
                        className={`flex items-center justify-between px-2.5 py-2 rounded-xl cursor-pointer transition-all ${
                          activeProfile === pName 
                            ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30' 
                            : 'hover:bg-slate-800/80 text-slate-300 border border-transparent'
                        }`}
                      >
                        <span className="capitalize truncate font-semibold text-xs">{pName}</span>
                        <div className="flex items-center gap-1.5">
                          {activeProfile === pName && <Check className="w-3 h-3 text-indigo-400" />}
                          {pName !== 'default' && (
                            <button
                              onClick={(e) => handleDeleteProfile(pName, e)}
                              className="p-1 hover:text-red-400 rounded transition-colors text-slate-500 cursor-pointer"
                              title="Delete Profile"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Create custom profile */}
                  <form onSubmit={handleCreateProfile} className="flex gap-1.5 pt-2 border-t border-slate-800">
                    <input
                      type="text"
                      placeholder="New profile name..."
                      value={newProfileName}
                      onChange={(e) => setNewProfileName(e.target.value)}
                      className="flex-1 bg-slate-900/95 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500/50 placeholder-slate-600"
                      maxLength={15}
                    />
                    <button
                      type="submit"
                      className="p-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-all flex items-center justify-center cursor-pointer shadow-md shadow-indigo-500/10"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* Real-time Status Badge */}
            <div className="flex items-center gap-1.5 bg-slate-800/60 text-slate-300 px-3 py-1.5 rounded-xl border border-slate-700 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
              <span className="font-mono text-slate-200">{currentTime.toLocaleTimeString()}</span>
            </div>

            {/* AI Health Check */}
            <div className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1.5 rounded-xl flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
              <span>Gemini Engine Active</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 space-y-8">
        {/* Dynamic Context‑Aware Coaching Alerts */}
        <ContextNudge tasks={tasks} />

        {/* Task Input Sandbox */}
        <TaskIngestion onTaskAdded={handleTaskAdded} />

        {/* View Navigation Switch */}
        <div className="border-b border-slate-800 pb-px">
          <nav className="flex gap-6 text-sm font-semibold">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`pb-3 border-b-2 transition-all ${activeTab === 'dashboard' ? 'border-indigo-500 text-indigo-400 font-extrabold' : 'border-transparent text-slate-400 hover:text-white'}`}
            >
              Today's Overview & Roadmap
            </button>
            <button
              onClick={() => setActiveTab('planner')}
              className={`pb-3 border-b-2 transition-all ${activeTab === 'planner' ? 'border-indigo-500 text-indigo-400 font-extrabold' : 'border-transparent text-slate-400 hover:text-white'}`}
            >
              Focus Sprint timetables
            </button>
            <button
              onClick={() => setActiveTab('habits')}
              className={`pb-3 border-b-2 transition-all ${activeTab === 'habits' ? 'border-indigo-500 text-indigo-400 font-extrabold' : 'border-transparent text-slate-400 hover:text-white'}`}
            >
              Habit Streaks & Flow
            </button>
          </nav>
        </div>

        {/* Loading overlay / spinner */}
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-400 text-sm font-medium">Synchronizing AutoSprint cloud databases...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {activeTab === 'dashboard' && (
              <Dashboard
                tasks={tasks}
                stats={stats}
                onTaskCompleted={handleTaskCompleted}
                onTaskDelete={handleTaskDelete}
              />
            )}
            {activeTab === 'planner' && (
              <SprintPlanner
                tasks={tasks}
                onSprintCompleted={handleSprintCompleted}
                onSprintMissed={handleSprintMissed}
              />
            )}
            {activeTab === 'habits' && (
              <HabitsTracker
                habits={habits}
                onHabitCompleted={handleHabitCompleted}
                onAddHabit={handleAddHabit}
              />
            )}
          </div>
        )}
      </main>

      {/* Footer Info Box */}
      <footer className="bg-[#1A1D24] border-t border-slate-800/80 py-6 text-center text-xs text-slate-500 font-semibold mt-auto">
        <p>© 2026 AutoSprint Companion. Google AI Studio Hackathon Entry – The Last‑Minute Life Saver.</p>
      </footer>
    </div>

  );
}
