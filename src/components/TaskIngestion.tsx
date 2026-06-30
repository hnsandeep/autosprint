/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { Mic, MicOff, Sparkles, Plus, Calendar, AlertTriangle, Check, RotateCcw, Info } from 'lucide-react';
import { Task } from '../types';
import { apiFetch } from '../lib/api';

interface TaskIngestionProps {
  onTaskAdded: (task: Task) => void;
}

export default function TaskIngestion({ onTaskAdded }: TaskIngestionProps) {
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Parsed Preview States
  const [parsedPreview, setParsedPreview] = useState<Partial<Task> | null>(null);
  const [editingPreview, setEditingPreview] = useState(false);

  const recognitionRef = useRef<any>(null);

  // Initialize Speech Recognition
  const startSpeechRecognition = () => {
    setError(null);
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Speech recognition is not supported in this browser. Please type your task description.");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.continuous = false;
      recognition.lang = 'en-US';
      recognition.interimResults = false;

      recognition.onstart = () => {
        setIsRecording(true);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputText((prev) => prev ? `${prev} ${transcript}` : transcript);
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        if (event.error === 'not-allowed') {
          setError('Microphone permission was denied. Please allow mic access in your browser header.');
        } else {
          setError(`Voice capture failed: ${event.error}`);
        }
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognition.start();
    } catch (err: any) {
      setError(`Failed to start recording: ${err.message}`);
      setIsRecording(false);
    }
  };

  const stopSpeechRecognition = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleAISuggest = async () => {
    if (!inputText.trim()) {
      setError('Please type or speak a task description first (e.g. "Submit assignment by Friday 5pm")');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/api/tasks/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: inputText, currentTime: new Date().toISOString() })
      });

      if (!res.ok) {
        throw new Error('Failed to parse task with AutoSprint AI parser.');
      }

      const data = await res.json();
      setParsedPreview(data);
    } catch (err: any) {
      setError(err.message || 'Error parsing task.');
    } finally {
      setLoading(false);
    }
  };

  const saveParsedTask = async () => {
    if (!parsedPreview) return;
    setLoading(true);
    try {
      // Fetch automated sequential sprints for this task
      const planRes = await apiFetch('/api/sprints/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task: parsedPreview, currentTime: new Date().toISOString() })
      });

      let microActions = [];
      let sprints = [];
      let explainReason = parsedPreview.explainReason || '';

      if (planRes.ok) {
        const planData = await planRes.json();
        microActions = planData.microActions || [];
        sprints = planData.sprints || [];
        explainReason = planData.explainReason || explainReason;
      }

      // Save task to server
      const finalTask = {
        ...parsedPreview,
        microActions,
        sprints,
        explainReason
      };

      const saveRes = await apiFetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(finalTask)
      });

      if (saveRes.ok) {
        const savedTask = await saveRes.json();
        onTaskAdded(savedTask);
        // Reset state
        setInputText('');
        setParsedPreview(null);
      } else {
        throw new Error('Failed to persist task in the database.');
      }
    } catch (err: any) {
      setError(err.message || 'Error planning task sprints.');
    } finally {
      setLoading(false);
    }
  };

  const handleManualAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    setLoading(true);
    setError(null);
    try {
      const basicTask: Partial<Task> = {
        title: inputText.length > 50 ? inputText.substring(0, 47) + '...' : inputText,
        description: inputText,
        deadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        importance: 'medium',
        effort: 'medium',
        category: 'General',
        explainReason: 'Manually added quick task. Tap "Optimize with AI" to generate sprint schedules!'
      };

      const res = await apiFetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(basicTask)
      });

      if (res.ok) {
        const data = await res.json();
        onTaskAdded(data);
        setInputText('');
      } else {
        throw new Error('Failed to create manual task.');
      }
    } catch (err: any) {
      setError(err.message || 'Error adding task.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#1A1D24] rounded-3xl border border-slate-800/80 p-6 shadow-xl transition-all">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-extrabold text-white text-base flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" />
            Intelligent Task Ingestion
          </h3>
          <p className="text-slate-400 text-xs mt-0.5">Type or speak your deadlines. AutoSprint parses and plans focus sprints instantly.</p>
        </div>
        <div className="text-xs font-bold bg-slate-800/80 px-2.5 py-1.5 border border-slate-700/80 rounded-xl text-slate-400 font-mono">
          AI‑COORDINATOR READY
        </div>
      </div>

      {!parsedPreview ? (
        <form onSubmit={handleManualAdd} className="space-y-4">
          <div className="relative">
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder='e.g., "Submit MTech assignment by tomorrow 5pm. Needs 2 hours of drafting and citations."'
              rows={3}
              className="w-full text-sm border border-slate-800/80 rounded-2xl p-4 pr-12 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-slate-900/60 resize-none placeholder-slate-500 text-slate-200"
            />
            <div className="absolute right-3.5 bottom-4.5 flex items-center gap-1.5">
              <button
                type="button"
                onClick={isRecording ? stopSpeechRecognition : startSpeechRecognition}
                className={`p-2.5 rounded-xl transition-colors ${isRecording ? 'bg-red-600 text-white animate-pulse' : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700/60'}`}
                title="Voice Ingest (Speak task)"
              >
                {isRecording ? <MicOff className="w-4.5 h-4.5" /> : <Mic className="w-4.5 h-4.5" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3.5 text-xs bg-red-950/20 text-red-400 border border-red-900/30 rounded-xl flex items-start gap-2">
              <AlertTriangle className="w-4.5 h-4.5 shrink-0 text-red-500 mt-0.5" />
              <div>{error}</div>
            </div>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              disabled={loading || !inputText.trim()}
              onClick={handleAISuggest}
              className="flex-1 text-sm bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold py-3.5 px-6 rounded-2xl shadow-lg shadow-indigo-900/20 disabled:opacity-50 disabled:shadow-none transition-all flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99]"
            >
              <Sparkles className="w-4.5 h-4.5" />
              {loading ? 'Optimizing Plan...' : 'Analyze & Schedule with AI'}
            </button>
            <button
              type="submit"
              disabled={loading || !inputText.trim()}
              className="text-sm border border-slate-800 bg-slate-800/20 hover:bg-slate-800 text-slate-300 font-extrabold py-3.5 px-6 rounded-2xl disabled:opacity-50 transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-4.5 h-4.5" />
              Add Quick
            </button>
          </div>
        </form>
      ) : (
        <div className="p-5 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <Sparkles className="w-4 h-4" />
              </div>
              <h4 className="font-extrabold text-white text-sm">Review AI Suggested Plan</h4>
            </div>
            <button
              onClick={() => setParsedPreview(null)}
              className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-slate-800 transition-all"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="text-slate-400 font-bold uppercase tracking-wider block mb-1">Task Title</label>
              {editingPreview ? (
                <input
                  type="text"
                  value={parsedPreview.title || ''}
                  onChange={(e) => setParsedPreview({ ...parsedPreview, title: e.target.value })}
                  className="w-full border border-slate-700 bg-slate-900 rounded-xl p-2 font-semibold text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              ) : (
                <p className="font-extrabold text-white text-base">{parsedPreview.title}</p>
              )}
            </div>

            <div>
              <label className="text-slate-400 font-bold uppercase tracking-wider block mb-1">Estimated Deadline</label>
              {editingPreview ? (
                <input
                  type="datetime-local"
                  value={parsedPreview.deadline ? parsedPreview.deadline.slice(0, 16) : ''}
                  onChange={(e) => setParsedPreview({ ...parsedPreview, deadline: new Date(e.target.value).toISOString() })}
                  className="w-full border border-slate-700 bg-slate-900 rounded-xl p-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              ) : (
                <p className="font-medium text-slate-300 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-indigo-400" />
                  {parsedPreview.deadline ? new Date(parsedPreview.deadline).toLocaleString() : 'No deadline'}
                </p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="text-slate-400 font-bold uppercase tracking-wider block mb-1">AI Calculated Urgency / Complexity</label>
              <div className="flex items-center gap-3.5 flex-wrap pt-0.5">
                <span className="flex items-center gap-1.5">
                  <span className="text-slate-400 font-medium">Importance:</span>
                  <span className={`px-2.5 py-0.5 rounded-lg font-bold uppercase tracking-wide text-[10px] border ${parsedPreview.importance === 'high' ? 'bg-red-500/10 text-red-400 border-red-500/20' : parsedPreview.importance === 'medium' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>
                    {parsedPreview.importance}
                  </span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="text-slate-400 font-medium">Estimated Effort:</span>
                  <span className="px-2.5 py-0.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-lg font-bold uppercase tracking-wide text-[10px]">
                    {parsedPreview.effort}
                  </span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="text-slate-400 font-medium">Category:</span>
                  <span className="px-2.5 py-0.5 bg-slate-800 border border-slate-700 text-slate-300 rounded-lg font-bold uppercase tracking-wide text-[10px]">
                    {parsedPreview.category}
                  </span>
                </span>
              </div>
            </div>

            <div className="md:col-span-2 bg-slate-900/60 p-3.5 rounded-xl border border-slate-800">
              <div className="flex items-center gap-1.5 mb-1.5 text-slate-400 font-bold uppercase tracking-wide text-[10px]">
                <Info className="w-4 h-4 text-indigo-400" />
                AI Priority Reasoning
              </div>
              <p className="text-slate-300 leading-relaxed italic">{parsedPreview.explainReason}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={() => setEditingPreview(!editingPreview)}
              className="text-xs font-bold px-4 py-2 border border-slate-800 bg-slate-800/30 hover:bg-slate-800 text-slate-300 rounded-xl transition-colors"
            >
              {editingPreview ? 'Done Editing' : 'Fine-Tune Details'}
            </button>
            <button
              onClick={saveParsedTask}
              disabled={loading}
              className="flex-1 text-xs bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 px-5 rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-950 transition-all hover:scale-[1.01]"
            >
              <Check className="w-4 h-4" />
              {loading ? 'Sheduling focus plan...' : 'Approve & Sprint!'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
