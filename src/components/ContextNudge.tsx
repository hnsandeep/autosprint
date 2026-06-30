/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { AlertTriangle, Sparkles, Volume2, VolumeX, Info } from 'lucide-react';
import { NudgeMessage, Task } from '../types';
import { apiFetch } from '../lib/api';

interface ContextNudgeProps {
  tasks: Task[];
}

export default function ContextNudge({ tasks }: ContextNudgeProps) {
  const [nudge, setNudge] = useState<NudgeMessage | null>(null);
  const [loading, setLoading] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);

  const fetchNudge = async () => {
    if (tasks.length === 0) return;
    setLoading(true);
    try {
      const response = await apiFetch('/api/reminders/nudge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tasks, currentTime: new Date().toISOString() })
      });
      const contentType = response.headers.get('content-type');
      if (response.ok && contentType && contentType.includes('application/json')) {
        const data = await response.json();
        setNudge(data);
        if (soundEnabled) {
          playAlertSound(data.urgency);
        }
      } else {
        console.warn('Non-JSON or error response from nudge API:', response.status, contentType);
      }
    } catch (err) {
      console.error('Error fetching nudge:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNudge();
    // Auto-refresh every 60 seconds
    const interval = setInterval(fetchNudge, 60000);
    return () => clearInterval(interval);
  }, [tasks.length]);

  const playAlertSound = (urgency: 'gentle' | 'assertive' | 'panic') => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      if (urgency === 'panic') {
        // High-pitch dual sirens
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(880, audioCtx.currentTime);
        osc.frequency.linearRampToValueAtTime(1200, audioCtx.currentTime + 0.3);
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.4);
      } else if (urgency === 'assertive') {
        // Warning double beep
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
        gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.15);
      } else {
        // Low cozy chime
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, audioCtx.currentTime); // A4
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.25);
      }
    } catch (e) {
      console.warn('Audio context error:', e);
    }
  };

  if (!nudge && !loading) return null;

  const bgColors = {
    gentle: 'bg-emerald-950/20 text-emerald-300 border-emerald-900/40 shadow-sm shadow-emerald-950/30',
    assertive: 'bg-amber-950/20 text-amber-300 border-amber-800/40 shadow-sm shadow-amber-950/30 animate-pulse',
    panic: 'bg-red-950/30 text-red-200 border-red-800/60 shadow-md shadow-red-950/30 border-2'
  };

  const badgeColors = {
    gentle: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider',
    assertive: 'bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider',
    panic: 'bg-red-500/10 text-red-400 border border-red-500/20 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider animate-bounce'
  };

  const urgencyText = {
    gentle: 'Supportive Nudge',
    assertive: 'Assertive Alert',
    panic: 'CRITICAL ESCALATION'
  };

  return (
    <div className={`p-4 rounded-2xl border transition-all duration-300 ${nudge ? bgColors[nudge.urgency] : 'bg-[#1A1D24] border-slate-800 text-slate-200'}`}>
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-xl bg-slate-900/60 shadow-inner mt-0.5">
          {loading ? (
            <div className="w-5 h-5 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
          ) : nudge?.urgency === 'panic' ? (
            <AlertTriangle className="w-5 h-5 text-red-500 animate-bounce" />
          ) : (
            <Sparkles className="w-5 h-5 text-indigo-400" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="font-bold text-sm text-white">AutoSprint AI Assistant</span>
            {nudge && (
              <span className={badgeColors[nudge.urgency]}>
                {urgencyText[nudge.urgency]}
              </span>
            )}
          </div>
          {loading ? (
            <p className="text-slate-400 text-xs italic">Consulting AutoSprint coordinator agent...</p>
          ) : nudge ? (
            <p className="text-sm font-medium leading-relaxed">{nudge.text}</p>
          ) : (
            <p className="text-slate-400 text-sm">Add tasks to initialize the context-aware coach.</p>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              setSoundEnabled(!soundEnabled);
              if (!soundEnabled && nudge) playAlertSound(nudge.urgency);
            }}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 transition-colors"
            title={soundEnabled ? "Mute alert audio" : "Enable alert audio chime"}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-indigo-400" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            onClick={fetchNudge}
            className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-2.5 py-1.5 rounded-xl font-semibold shadow-md transition-all"
          >
            Refresh
          </button>
        </div>
      </div>
    </div>
  );
}
