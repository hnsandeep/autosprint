/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Clock, Play, CheckCircle, AlertTriangle, Info, Calendar, Mail, FileText, Check } from 'lucide-react';
import { Task, Sprint } from '../types';
import { apiFetch } from '../lib/api';

interface SprintPlannerProps {
  tasks: Task[];
  onSprintCompleted: (sprintId: string) => void;
  onSprintMissed: (sprintId: string) => void;
}

export default function SprintPlanner({ tasks, onSprintCompleted, onSprintMissed }: SprintPlannerProps) {
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [activeSprint, setActiveSprint] = useState<Sprint | null>(null);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerActive, setTimerActive] = useState(false);
  const [copied, setCopied] = useState(false);
  
  // Email template modal
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailDraft, setEmailDraft] = useState<{ subject: string; body: string } | null>(null);
  const [emailLoading, setEmailLoading] = useState(false);
  const [partnerUpdateReason, setPartnerUpdateReason] = useState('Align team members on my estimated research sprints to guarantee delivery.');

  // Auto-select first pending high task if none selected
  useEffect(() => {
    if (!selectedTask && tasks.length > 0) {
      const activeTasks = tasks.filter(t => t.status !== 'completed');
      if (activeTasks.length > 0) {
        // Prefer High/Medium tasks
        const sorted = [...activeTasks].sort((a, b) => {
          const priority = { high: 3, medium: 2, low: 1 };
          return priority[b.importance] - priority[a.importance];
        });
        setSelectedTask(sorted[0]);
      } else {
        setSelectedTask(tasks[0]);
      }
    }
  }, [tasks, selectedTask]);

  // Pomodoro Core Timer Logic
  useEffect(() => {
    let interval: any = null;
    if (timerActive && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds(prev => prev - 1);
      }, 1000);
    } else if (timerActive && timerSeconds === 0) {
      setTimerActive(false);
      // Trigger completion
      if (activeSprint) {
        handleSprintCompleted(activeSprint.id);
      }
    }
    return () => clearInterval(interval);
  }, [timerActive, timerSeconds]);

  const startSprintTimer = (sprint: Sprint) => {
    setActiveSprint(sprint);
    setTimerSeconds(sprint.durationMinutes * 60);
    setTimerActive(true);
    // Beep sound
    playAlertSound(440);
  };

  const playAlertSound = (freq: number) => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.2);
    } catch (e) {
      console.warn(e);
    }
  };

  const handleSprintCompleted = (sprintId: string) => {
    onSprintCompleted(sprintId);
    setActiveSprint(null);
    setTimerActive(false);
    playAlertSound(880); // Higher success tone
  };

  const generateEmailDraft = async (task: Task) => {
    setEmailLoading(true);
    setEmailModalOpen(true);
    try {
      const response = await apiFetch('/api/actions/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task, reason: partnerUpdateReason })
      });
      const contentType = response.headers.get('content-type');
      if (response.ok && contentType && contentType.includes('application/json')) {
        const data = await response.json();
        setEmailDraft(data);
      } else {
        console.warn('Non-JSON response from email draft API:', response.status);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setEmailLoading(false);
    }
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rs = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${rs.toString().padStart(2, '0')}`;
  };

  const urgentSprints = tasks
    .filter(t => t.status !== 'completed')
    .flatMap(t => (t.sprints || []).map(s => ({ ...s, task: t })))
    .filter(s => s.status === 'scheduled')
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    .slice(0, 3);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Task and Sprint Overview Panel */}
      <div className="lg:col-span-2 bg-[#1A1D24] rounded-3xl border border-slate-800/80 shadow-xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h3 className="font-extrabold text-white text-base flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-400" />
              Focus Sprint Planner
            </h3>
            <p className="text-slate-400 text-xs mt-0.5">Select a task below to view its chronological focus map and action status.</p>
          </div>
          <div className="flex gap-2 overflow-x-auto py-1 max-w-full">
            {tasks.map(t => (
              <button
                key={t.id}
                onClick={() => setSelectedTask(t)}
                className={`text-xs px-3.5 py-2 rounded-xl font-bold transition-all shrink-0 border ${selectedTask?.id === t.id ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-950/40 border-indigo-500' : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700/60'}`}
              >
                {t.title.length > 20 ? t.title.slice(0, 18) + '...' : t.title}
              </button>
            ))}
          </div>
        </div>

        {selectedTask ? (
          <div className="space-y-6">
            {/* AI Reasoning Banner */}
            {selectedTask.explainReason && (
              <div className="bg-indigo-500/5 border border-indigo-500/20 rounded-2xl p-4 flex items-start gap-3">
                <div className="p-2 bg-slate-900 rounded-xl text-indigo-400 shrink-0">
                  <Info className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-1">AutoSprint Coordinator Breakdown</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">{selectedTask.explainReason}</p>
                </div>
              </div>
            )}

            {/* Micro-Actions Status Grid */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Sequential Micro-Actions Checklist</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {selectedTask.microActions && selectedTask.microActions.length > 0 ? (
                  selectedTask.microActions.map((act) => (
                    <div
                      key={act.id}
                      className={`p-3.5 rounded-2xl border flex items-center gap-3 transition-all ${act.completed ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-400' : 'bg-[#13161C] border-slate-800 text-slate-300'}`}
                    >
                      <CheckCircle className={`w-5 h-5 shrink-0 ${act.completed ? 'text-emerald-400 fill-emerald-500/10' : 'text-slate-700'}`} />
                      <div className="min-w-0 flex-1">
                        <p className={`text-xs font-bold truncate ${act.completed ? 'line-through text-slate-500' : ''}`}>{act.title}</p>
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5">{act.durationMinutes} mins estimated</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 italic">No micro-actions planned yet. Click 'Optimize with AI' to generate.</p>
                )}
              </div>
            </div>

            {/* Timetable of Sprints */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Focus Sprints Timeline (Calendar Slots)</h4>
                <button
                  onClick={() => generateEmailDraft(selectedTask)}
                  className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/25 rounded-xl px-3.5 py-2 transition-all"
                >
                  <Mail className="w-3.5 h-3.5" />
                  Draft Partner Alert
                </button>
              </div>

              <div className="space-y-4 border-l-2 border-slate-800 pl-4 ml-2">
                {selectedTask.sprints && selectedTask.sprints.length > 0 ? (
                  selectedTask.sprints.map((spr) => {
                    const sTime = new Date(spr.startTime);
                    const eTime = new Date(spr.endTime);
                    const isUpcoming = sTime.getTime() > Date.now();

                    return (
                      <div
                        key={spr.id}
                        className={`relative p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${spr.status === 'completed' ? 'border-emerald-500/15 bg-emerald-500/5' : 'border-slate-800/80 bg-slate-900/30 hover:border-slate-700'}`}
                      >
                        {/* Circle timeline tag */}
                        <div className={`absolute -left-[23px] top-5 w-2.5 h-2.5 rounded-full border-2 bg-slate-900 ${spr.status === 'completed' ? 'border-emerald-500 bg-emerald-500' : 'border-indigo-500 bg-indigo-500'}`} />

                        <div className="space-y-1">
                          <p className={`text-xs font-bold ${spr.status === 'completed' ? 'line-through text-slate-500 font-medium' : 'text-slate-200'}`}>
                            {spr.title}
                          </p>
                          <div className="flex items-center gap-3 text-[10px] text-slate-400 font-mono">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                              {sTime.toLocaleDateString()} {sTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            <span>•</span>
                            <span>{spr.durationMinutes} mins</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-center">
                          {spr.status === 'completed' ? (
                            <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold px-2.5 py-1.5 rounded-xl uppercase tracking-wide flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> Completed
                            </span>
                          ) : (
                            <>
                              <button
                                onClick={() => startSprintTimer(spr)}
                                className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold py-2 px-4 rounded-xl shadow-lg shadow-indigo-950 transition-all"
                              >
                                <Play className="w-3.5 h-3.5 fill-current" /> Start Focus
                              </button>
                              <button
                                onClick={() => onSprintMissed(spr.id)}
                                className="text-xs hover:bg-slate-800 text-slate-400 hover:text-white py-2 px-3.5 rounded-xl border border-slate-800 transition-colors bg-slate-800/20"
                              >
                                Skip
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-slate-500 italic pl-1">No scheduled calendar sprints for this task.</p>
                )}
              </div>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-400 text-center py-8 font-medium">Add some tasks or select a task to configure focus sprint timetable maps.</p>
        )}
      </div>

      {/* Pomodoro Timer and Upcoming Sprints Sidebar */}
      <div className="space-y-6">
        {/* Active Pomodoro Focus Box */}
        <div className="bg-[#1A1D24] text-slate-200 rounded-3xl p-6 shadow-xl border border-slate-800/80 flex flex-col items-center justify-center text-center space-y-4">
          <div className="w-full flex justify-between items-center pb-3 border-b border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">ACTIVE IN-APP POMODORO ENGINE</span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
          </div>

          {activeSprint ? (
            <div className="space-y-4 w-full">
              <p className="text-xs text-indigo-300 font-bold font-mono tracking-wider uppercase">Focusing on: {activeSprint.title}</p>
              <div className="text-5xl font-black font-mono tracking-tight text-white drop-shadow-md">
                {formatTime(timerSeconds)}
              </div>
              <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <div 
                  className="bg-indigo-500 h-full transition-all duration-1000" 
                  style={{ width: `${((activeSprint.durationMinutes * 60 - timerSeconds) / (activeSprint.durationMinutes * 60)) * 100}%` }} 
                />
              </div>

              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  onClick={() => setTimerActive(!timerActive)}
                  className={`text-xs px-4 py-2.5 rounded-xl font-bold transition-all shadow-md ${timerActive ? 'bg-amber-600 hover:bg-amber-500 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white'}`}
                >
                  {timerActive ? 'Pause Session' : 'Resume Focus'}
                </button>
                <button
                  onClick={() => handleSprintCompleted(activeSprint.id)}
                  className="text-xs bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white px-3.5 py-2.5 rounded-xl font-semibold transition-colors"
                >
                  Complete
                </button>
              </div>
            </div>
          ) : (
            <div className="py-6 space-y-3">
              <Clock className="w-10 h-10 text-indigo-400 mx-auto opacity-70 animate-pulse" />
              <p className="text-xs font-bold text-slate-300">Pomodoro Silent Mode</p>
              <p className="text-[11px] text-slate-400 leading-relaxed max-w-[200px] mx-auto">Click "Start Focus" on any sprint scheduled on the left to activate the focused countdown timers.</p>
            </div>
          )}
        </div>

        {/* Immediate Upcoming Sprints Dashboard */}
        <div className="bg-[#1A1D24] rounded-3xl border border-slate-800/80 shadow-xl p-6 space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h4 className="font-bold text-white text-xs uppercase tracking-wider">Chronological Focus Timeline</h4>
            <p className="text-[10px] text-slate-400 mt-0.5">Your immediate scheduled focus slots.</p>
          </div>

          <div className="space-y-3">
            {urgentSprints.length > 0 ? (
              urgentSprints.map((s) => {
                const due = new Date(s.startTime);
                const hrsLeft = (due.getTime() - Date.now()) / (1000 * 60 * 60);

                return (
                  <div key={s.id} className="p-3.5 bg-slate-900/50 border border-slate-800/80 rounded-2xl space-y-2 hover:border-slate-700 transition-colors">
                    <div className="flex justify-between items-start gap-1">
                      <div>
                        <p className="text-xs font-bold text-slate-200">{s.title}</p>
                        <p className="text-[10px] text-slate-400 truncate max-w-[150px]">{s.taskTitle}</p>
                      </div>
                      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase ${hrsLeft < 4 ? 'bg-red-500/15 text-red-400 border border-red-500/20 animate-pulse' : hrsLeft < 12 ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20' : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'}`}>
                        {hrsLeft < 1 ? 'Starting now' : hrsLeft < 24 ? `In ${Math.round(hrsLeft)}h` : 'Upcoming'}
                      </span>
                    </div>
                    <div className="text-[10px] text-indigo-400 font-mono font-bold flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {due.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({s.durationMinutes}m duration)
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-slate-500 italic text-center py-4">No pending focus slots listed on your roadmap.</p>
            )}
          </div>
        </div>
      </div>

      {/* Email / Teammate Notification Modal */}
      {emailModalOpen && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#1A1D24] rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Mail className="w-5 h-5 text-indigo-400" />
                Draft Team Update Email
              </h3>
              <button
                onClick={() => setEmailModalOpen(false)}
                className="text-slate-400 hover:text-white font-bold transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Context / Goal for Teammates</label>
              <textarea
                value={partnerUpdateReason}
                onChange={(e) => setPartnerUpdateReason(e.target.value)}
                rows={2}
                className="w-full text-xs border border-slate-800 bg-slate-900 rounded-xl p-3 focus:ring-1 focus:ring-indigo-500/30 focus:outline-none text-white"
              />
              <button
                onClick={() => selectedTask && generateEmailDraft(selectedTask)}
                className="text-xs bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 px-3.5 py-2 rounded-xl font-bold transition-all"
              >
                Regenerate Update with AI
              </button>
            </div>

            {emailLoading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3">
                <div className="w-6 h-6 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                <p className="text-xs text-slate-400">Drafting coordinate email with AutoSprint partner agent...</p>
              </div>
            ) : emailDraft ? (
              <div className="space-y-3">
                <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
                  <p className="text-xs font-bold text-slate-400 mb-1">Subject: <span className="text-slate-200 font-medium">{emailDraft.subject}</span></p>
                  <pre className="text-[11px] text-slate-300 leading-relaxed font-sans whitespace-pre-wrap select-all">
                    {emailDraft.body}
                  </pre>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-[10px] text-slate-400">💡 Tap on the message text above to select and copy.</p>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(emailDraft.body);
                      playAlertSound(600);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl font-bold flex items-center gap-1 shadow-lg shadow-indigo-950 transition-all"
                  >
                    {copied ? 'Copied to Clipboard!' : 'Copy Message'}
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
