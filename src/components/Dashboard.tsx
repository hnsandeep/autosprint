/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Task, ProductivityStats } from '../types';
import { Award, CheckCircle, Clock, Trash2, Calendar, AlertTriangle, Play, Sparkles } from 'lucide-react';

interface DashboardProps {
  tasks: Task[];
  stats: ProductivityStats;
  onTaskCompleted: (taskId: string) => void;
  onTaskDelete: (taskId: string) => void;
}

export default function Dashboard({ tasks, stats, onTaskCompleted, onTaskDelete }: DashboardProps) {
  
  const activeTasks = tasks.filter(t => t.status !== 'completed');
  const completedTasks = tasks.filter(t => t.status === 'completed');

  // Find High-Risk tasks (deadline < 24 hours from now)
  const highRiskTasks = activeTasks.filter(t => {
    const diff = new Date(t.deadline).getTime() - Date.now();
    return diff > 0 && diff < 24 * 60 * 60 * 1000;
  });

  const getPriorityBadge = (importance: string) => {
    switch (importance) {
      case 'high':
        return 'bg-red-500/10 text-red-400 border-red-500/20';
      case 'medium':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Dynamic Productivity Scoreboard */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#1A1D24] rounded-3xl border border-slate-800/80 shadow-md p-5 flex items-center gap-4">
          <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-2xl">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Tasks Done</p>
            <p className="text-2xl font-extrabold text-white font-mono">{stats.tasksCompleted}</p>
          </div>
        </div>

        <div className="bg-[#1A1D24] rounded-3xl border border-slate-800/80 shadow-md p-5 flex items-center gap-4">
          <div className="p-3 bg-violet-500/10 text-violet-400 rounded-2xl">
            <Play className="w-5 h-5 fill-current" />
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Sprints Run</p>
            <p className="text-2xl font-extrabold text-white font-mono">{stats.sprintsCompleted}</p>
          </div>
        </div>

        {/* Breathtaking Emerald Highlighter Bento Card */}
        <div className="bg-emerald-500 rounded-3xl border border-emerald-400 shadow-lg shadow-emerald-500/10 p-5 flex items-center justify-between text-emerald-950 col-span-1">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-emerald-400/50 rounded-2xl">
              <Award className="w-5 h-5 text-emerald-950" />
            </div>
            <div>
              <p className="text-[10px] text-emerald-900/85 font-black uppercase tracking-wider">Beaten Deadlines</p>
              <p className="text-2xl font-black font-mono">{stats.deadlinesBeaten}</p>
            </div>
          </div>
        </div>

        <div className="bg-[#1A1D24] rounded-3xl border border-slate-800/80 shadow-md p-5 flex items-center gap-4">
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-2xl animate-pulse">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Streak Efficiency</p>
            <p className="text-2xl font-extrabold text-white font-mono">{stats.completionRate}%</p>
          </div>
        </div>
      </div>

      {/* Bento Layout Grid for High-Risk & Ingestion status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* High Risk Panel (Looming Lifesavers) */}
        <div className="bg-[#1A1D24] rounded-3xl border border-slate-800/80 shadow-lg p-6 space-y-4 md:col-span-1">
          <div className="border-b border-slate-800/80 pb-3">
            <h3 className="font-extrabold text-white text-sm flex items-center gap-1.5">
              <AlertTriangle className="w-5 h-5 text-red-500 animate-bounce" />
              Looming High‑Risk Deadlines
            </h3>
            <p className="text-slate-400 text-[11px] mt-0.5">Tasks with less than 24 hours remaining.</p>
          </div>

          <div className="space-y-3">
            {highRiskTasks.length > 0 ? (
              highRiskTasks.map((t) => {
                const hoursLeft = Math.round((new Date(t.deadline).getTime() - Date.now()) / (1000 * 60 * 60));
                return (
                  <div key={t.id} className="p-3.5 bg-red-950/20 border border-red-900/30 rounded-2xl space-y-2 hover:scale-[1.01] transition-transform">
                    <div className="flex justify-between items-start gap-1">
                      <p className="text-xs font-bold text-red-100 truncate max-w-[150px]">{t.title}</p>
                      <span className="text-[9px] bg-red-500/20 text-red-300 font-black px-2 py-0.5 rounded-lg border border-red-500/30 uppercase">
                        {hoursLeft <= 0 ? 'Overdue!' : `${hoursLeft}h Left`}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-red-400 font-semibold">
                      <Clock className="w-4 h-4" />
                      {new Date(t.deadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({t.effort} Effort)
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-8 text-center space-y-2">
                <CheckCircle className="w-8 h-8 text-emerald-400 mx-auto opacity-70" />
                <p className="text-xs font-bold text-slate-300">Zero High-Risk Deadlines</p>
                <p className="text-[10px] text-slate-500">All imminent deadlines are safely managed on the scheduler.</p>
              </div>
            )}
          </div>
        </div>

        {/* General Active Tasks List */}
        <div className="bg-[#1A1D24] rounded-3xl border border-slate-800/80 shadow-lg p-6 space-y-4 md:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
            <div>
              <h3 className="font-extrabold text-white text-sm flex items-center gap-1.5">
                <Calendar className="w-5 h-5 text-indigo-400" />
                Current Active Roadmap
              </h3>
              <p className="text-slate-400 text-[11px] mt-0.5">Focus priority roadmap backed up by AutoSprint AI scheduler.</p>
            </div>
            <div className="text-xs font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1.5 rounded-xl">
              {activeTasks.length} Pending
            </div>
          </div>

          <div className="space-y-3 overflow-y-auto max-h-[350px] pr-1">
            {activeTasks.length > 0 ? (
              activeTasks.map((t) => {
                const hasSprints = t.sprints && t.sprints.length > 0;
                return (
                  <div key={t.id} className="p-4 bg-slate-900/40 hover:bg-slate-900/70 border border-slate-800/60 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-200 hover:border-slate-700/80">
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-[9px] font-bold border rounded-lg px-2 py-0.5 uppercase tracking-wide ${getPriorityBadge(t.importance)}`}>
                          {t.importance}
                        </span>
                        <span className="text-[10px] font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-lg uppercase">
                          {t.category}
                        </span>
                        {hasSprints && (
                          <span className="text-[9px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold px-2 py-0.5 rounded-lg flex items-center gap-1">
                            <Sparkles className="w-3 h-3 animate-pulse" /> AI‑SCHEDULED
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-extrabold text-white truncate">{t.title}</p>
                      <p className="text-[10px] text-slate-400 truncate">{t.description || 'No description provided.'}</p>
                    </div>

                    <div className="flex items-center gap-4 self-end sm:self-center">
                      <div className="text-right">
                        <p className="text-xs font-bold text-slate-300">Due: {new Date(t.deadline).toLocaleDateString()}</p>
                        <p className="text-[10px] font-mono text-slate-500">{new Date(t.deadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                      </div>

                      <div className="flex gap-1.5">
                        <button
                          onClick={() => onTaskCompleted(t.id)}
                          className="p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-lg shadow-indigo-950 transition-all hover:scale-105"
                          title="Complete Task"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onTaskDelete(t.id)}
                          className="p-2 hover:bg-red-500/10 text-slate-400 hover:text-red-400 rounded-xl transition-colors"
                          title="Delete Task"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-slate-500 italic text-center py-10 font-bold">All tasks cleared. Speak or type above to add a new goal!</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
