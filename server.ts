/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'autosprint',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY')
  });
});

// Path to data store
const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'autosprint_store.json');

// Ensure data directory and file exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initial default state
const DEFAULT_STORE = {
  tasks: [
    {
      id: 'task-1',
      title: 'Submit MTech Research Draft',
      description: 'Read research papers on GNNs and write a 5-page introduction draft.',
      deadline: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days from now
      importance: 'high',
      effort: 'high',
      category: 'Academic',
      status: 'in_progress',
      createdAt: new Date().toISOString(),
      explainReason: 'Prioritized due to proximity of the deadline (2 days) and high effort required to write a 5-page draft.',
      microActions: [
        { id: 'act-1-1', title: 'Read GNN foundation papers (Paper 1 & 2)', durationMinutes: 45, completed: true, order: 1, status: 'completed' },
        { id: 'act-1-2', title: 'Outline draft structure & sections', durationMinutes: 30, completed: false, order: 2, status: 'pending' },
        { id: 'act-1-3', title: 'Write 2 pages of Introduction', durationMinutes: 60, completed: false, order: 3, status: 'pending' },
        { id: 'act-1-4', title: 'Write 3 pages of Methodology', durationMinutes: 90, completed: false, order: 4, status: 'pending' },
        { id: 'act-1-5', title: 'Proofread and format citation bibliography', durationMinutes: 30, completed: false, order: 5, status: 'pending' }
      ],
      sprints: [
        {
          id: 'sprint-1-1',
          taskId: 'task-1',
          taskTitle: 'Submit MTech Research Draft',
          title: 'GNN Paper Deep-Dive',
          startTime: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
          endTime: new Date(Date.now() - 1.25 * 60 * 60 * 1000).toISOString(),
          durationMinutes: 45,
          status: 'completed',
          order: 1
        },
        {
          id: 'sprint-1-2',
          taskId: 'task-1',
          taskTitle: 'Submit MTech Research Draft',
          title: 'Draft Outline & Structure Sprint',
          startTime: new Date(Date.now() + 1 * 60 * 60 * 1000).toISOString(), // 1 hour from now
          endTime: new Date(Date.now() + 1.5 * 60 * 60 * 1000).toISOString(),
          durationMinutes: 30,
          status: 'scheduled',
          order: 2
        },
        {
          id: 'sprint-1-3',
          taskId: 'task-1',
          taskTitle: 'Submit MTech Research Draft',
          title: 'Intro Writing Sprint (Part 1)',
          startTime: new Date(Date.now() + 25 * 60 * 60 * 1000).toISOString(), // Tomorrow morning
          endTime: new Date(Date.now() + 26 * 60 * 60 * 1000).toISOString(),
          durationMinutes: 60,
          status: 'scheduled',
          order: 3
        }
      ]
    },
    {
      id: 'task-2',
      title: 'Pay AWS Cloud Bill',
      description: 'Looming billing invoice for startup hosting setup. Prevent account suspension.',
      deadline: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(), // 12 hours from now
      importance: 'high',
      effort: 'low',
      category: 'Finance',
      status: 'pending',
      createdAt: new Date().toISOString(),
      explainReason: 'Flagged as high importance due to risk of immediate service interruption (hosting bill). Effort is low so we recommend doing this immediately.',
      microActions: [
        { id: 'act-2-1', title: 'Verify active invoice totals', durationMinutes: 10, completed: false, order: 1, status: 'pending' },
        { id: 'act-2-2', title: 'Process transaction and save invoice', durationMinutes: 10, completed: false, order: 2, status: 'pending' }
      ],
      sprints: [
        {
          id: 'sprint-2-1',
          taskId: 'task-2',
          taskTitle: 'Pay AWS Cloud Bill',
          title: 'AWS Invoicing Quick Sprint',
          startTime: new Date(Date.now() + 15 * 60 * 1000).toISOString(), // 15 mins from now
          endTime: new Date(Date.now() + 35 * 60 * 1000).toISOString(),
          durationMinutes: 20,
          status: 'scheduled',
          order: 1
        }
      ]
    }
  ],
  habits: [
    { id: 'h-1', name: 'Daily Focus Sprint Completion', frequency: 'daily', streak: 4, lastCompleted: new Date().toISOString().split('T')[0], history: [new Date().toISOString().split('T')[0]] },
    { id: 'h-2', name: 'Review Tomorrow\'s Deadlines', frequency: 'daily', streak: 2, lastCompleted: new Date().toISOString().split('T')[0], history: [new Date().toISOString().split('T')[0]] }
  ],
  stats: {
    tasksCompleted: 4,
    sprintsCompleted: 11,
    completionRate: 85,
    deadlinesBeaten: 4,
    currentStreak: 4
  }
};

// Helper to get sanitized userId from request headers or query
const getUserId = (req: express.Request) => {
  const rawId = req.headers['x-user-id'] || req.query.userId || 'default';
  // sanitize: keep only alphanumeric, hyphens, and underscores, max 32 chars
  const cleanId = String(rawId).replace(/[^a-zA-Z0-9-_]/g, '').slice(0, 32);
  return cleanId || 'default';
};

// Helpers to read/write store per user
const getStore = (userId: string = 'default') => {
  const userFile = path.join(DATA_DIR, `autosprint_store_${userId}.json`);
  if (!fs.existsSync(userFile)) {
    try {
      fs.writeFileSync(userFile, JSON.stringify(DEFAULT_STORE, null, 2));
    } catch (err) {
      console.error(`Error creating user store file for ${userId}:`, err);
    }
    return JSON.parse(JSON.stringify(DEFAULT_STORE));
  }
  try {
    const raw = fs.readFileSync(userFile, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error(`Error reading store for user ${userId}, resetting to default:`, err);
    return JSON.parse(JSON.stringify(DEFAULT_STORE));
  }
};

const saveStore = (userId: string, data: any) => {
  const userFile = path.join(DATA_DIR, `autosprint_store_${userId}.json`);
  try {
    fs.writeFileSync(userFile, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error(`Error saving store for user ${userId}:`, err);
  }
};

// Lazy initialization of Gemini SDK
const getAIClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
};

// Robust helper to check if an error is transient (rate limit, overloaded, etc.)
function isTransientError(error: any): boolean {
  const status = error.status;
  const code = error.code || (error.error && error.error.code);
  
  const transientCodes = [500, 503, 504, 429];
  const transientStrings = ['UNAVAILABLE', 'RESOURCE_EXHAUSTED', 'INTERNAL', 'DEADLINE_EXCEEDED'];

  if (status) {
    if (transientCodes.includes(status) || transientStrings.includes(String(status).toUpperCase())) {
      return true;
    }
  }

  if (code) {
    if (transientCodes.includes(Number(code))) {
      return true;
    }
  }

  if (error.message) {
    const msgUpper = error.message.toUpperCase();
    if (msgUpper.includes('UNAVAILABLE') || 
        msgUpper.includes('RESOURCE_EXHAUSTED') || 
        msgUpper.includes('503') || 
        msgUpper.includes('429') ||
        msgUpper.includes('TEMPORARY') ||
        msgUpper.includes('HIGH DEMAND')) {
      return true;
    }
    try {
      const parsed = JSON.parse(error.message);
      const innerError = parsed.error || parsed;
      const innerStatus = innerError.status;
      const innerCode = innerError.code;
      if (innerStatus && (transientCodes.includes(innerStatus) || transientStrings.includes(String(innerStatus).toUpperCase()))) {
        return true;
      }
      if (innerCode && transientCodes.includes(Number(innerCode))) {
        return true;
      }
    } catch {
      // ignore
    }
  }

  return false;
}

// Robust helper function with retries and fallback models
async function generateContentWithFallback(
  ai: NonNullable<ReturnType<typeof getAIClient>>,
  params: {
    contents: any;
    config?: any;
    defaultModel?: string;
  }
) {
  const modelsToTry = [
    params.defaultModel || 'gemini-3.5-flash',
    'gemini-3.1-flash-lite',
    'gemini-flash-latest'
  ];

  let lastError: any = null;

  for (const model of modelsToTry) {
    let attempts = 2; // 2 attempts per model
    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        console.log(`Attempting generateContent with model ${model} (Attempt ${attempt}/${attempts})...`);
        const response = await ai.models.generateContent({
          model: model,
          contents: params.contents,
          config: params.config,
        });
        return response;
      } catch (error: any) {
        lastError = error;
        console.warn(`Error on model ${model} (Attempt ${attempt}/${attempts}):`, error.message || error);
        
        // If it is NOT a transient error (e.g., auth/invalid API key, syntax error, invalid request), fail fast and throw
        if (!isTransientError(error)) {
          throw error;
        }

        if (attempt < attempts) {
          await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
        }
      }
    }
  }

  throw lastError || new Error('All model attempts failed.');
}

// --- Endpoints ---

// Get all tasks
app.get('/api/tasks', (req, res) => {
  const userId = getUserId(req);
  const store = getStore(userId);
  res.json(store.tasks);
});

// Create task manually
app.post('/api/tasks', (req, res) => {
  const userId = getUserId(req);
  const store = getStore(userId);
  const newTask = {
    id: `task-${Date.now()}`,
    title: req.body.title || 'Untitled Task',
    description: req.body.description || '',
    deadline: req.body.deadline || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    importance: req.body.importance || 'medium',
    effort: req.body.effort || 'medium',
    category: req.body.category || 'General',
    status: 'pending',
    createdAt: new Date().toISOString(),
    microActions: req.body.microActions || [],
    sprints: req.body.sprints || [],
    explainReason: req.body.explainReason || 'Manually created task.'
  };

  store.tasks.push(newTask);
  saveStore(userId, store);
  res.status(201).json(newTask);
});

// Update task
app.put('/api/tasks/:id', (req, res) => {
  const userId = getUserId(req);
  const store = getStore(userId);
  const index = store.tasks.findIndex((t: any) => t.id === req.params.id);
  if (index !== -1) {
    store.tasks[index] = { ...store.tasks[index], ...req.body };
    
    // If status became completed, update statistics
    if (req.body.status === 'completed' && store.tasks[index].status !== 'completed') {
      store.stats.tasksCompleted += 1;
      store.stats.deadlinesBeaten += 1; // Assuming met deadline
      const total = store.stats.tasksCompleted + store.tasks.filter((t: any) => t.status === 'pending' || t.status === 'in_progress').length;
      store.stats.completionRate = Math.round((store.stats.tasksCompleted / (total || 1)) * 100);
    }
    
    saveStore(userId, store);
    res.json(store.tasks[index]);
  } else {
    res.status(404).json({ error: 'Task not found' });
  }
});

// Delete task
app.delete('/api/tasks/:id', (req, res) => {
  const userId = getUserId(req);
  const store = getStore(userId);
  const filtered = store.tasks.filter((t: any) => t.id !== req.params.id);
  store.tasks = filtered;
  saveStore(userId, store);
  res.json({ success: true });
});

// Parse natural language or voice task using Gemini AI
app.post('/api/tasks/parse', async (req, res) => {
  const { input, currentTime } = req.body;
  if (!input) {
    return res.status(400).json({ error: 'Input text is required' });
  }

  const ai = getAIClient();
  const refTime = currentTime || new Date().toISOString();

  if (!ai) {
    // Return mock parsed results if API key is not configured
    console.log('Using simulated task parsing.');
    const estimatedDeadline = new Date(Date.now() + 36 * 60 * 60 * 1000).toISOString();
    const isUrgent = input.toLowerCase().includes('urgent') || input.toLowerCase().includes('today') || input.toLowerCase().includes('asap');
    return res.json({
      title: input.length > 40 ? input.substring(0, 37) + '...' : input,
      description: `Parsed from voice/text: "${input}"`,
      deadline: estimatedDeadline,
      importance: isUrgent ? 'high' : 'medium',
      effort: 'medium',
      category: 'Inbox',
      explainReason: 'Simulation mode: Parsed keyword urgency features.'
    });
  }

  try {
    const prompt = `You are AutoSprint's AI task parser. Parse the following unstructured task input (can be text or transcribed voice).
Current Time Context: ${refTime}
Today's date is Monday, June 29, 2026. Use this to calculate actual dates if user says relative terms like "by Friday at 5pm", "tomorrow noon", "this weekend", "in 3 hours", etc.

Unstructured Input: "${input}"

You must return a valid JSON object matching this schema:
{
  "title": "A short, crisp action-oriented title",
  "description": "More details parsed from the request",
  "deadline": "ISO-8601 string calculated from relative terms, or reasonable estimate",
  "importance": "low" | "medium" | "high",
  "effort": "low" | "medium" | "high",
  "category": "Academic" | "Work" | "Finance" | "Personal" | "Startup",
  "explainReason": "A 1-2 sentence explanation of why we assigned this priority, category, and deadline"
}`;

    const response = await generateContentWithFallback(ai, {
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        systemInstruction: 'You must return only the JSON output strictly adhering to the schema. Do not enclose in markdown blocks.',
      }
    });

    const parsed = JSON.parse(response.text?.trim() || '{}');
    res.json(parsed);
  } catch (error: any) {
    console.error('Gemini parsing error:', error);
    res.status(500).json({ error: 'Failed to parse with Gemini', details: error.message });
  }
});

// Autonomous Sprint planner: break task into micro-actions and timeslots
app.post('/api/sprints/plan', async (req, res) => {
  const { task, currentTime, preferences } = req.body;
  if (!task) {
    return res.status(400).json({ error: 'Task is required' });
  }

  const ai = getAIClient();
  const refTime = currentTime || new Date().toISOString();

  if (!ai) {
    // Mock planner
    const actionsCount = task.effort === 'high' ? 5 : task.effort === 'medium' ? 3 : 2;
    const microActions = [];
    const sprints = [];
    const dur = task.effort === 'high' ? 45 : 30;

    for (let i = 1; i <= actionsCount; i++) {
      const actId = `act-${task.id}-${i}`;
      microActions.push({
        id: actId,
        title: `Sprint ${i}: Work on ${task.title}`,
        durationMinutes: dur,
        completed: false,
        order: i,
        status: 'pending' as const
      });

      // Schedule time slots every few hours
      const startTime = new Date(Date.now() + i * 3 * 60 * 60 * 1000).toISOString();
      const endTime = new Date(Date.now() + i * 3 * 60 * 60 * 1000 + dur * 60 * 1000).toISOString();
      
      sprints.push({
        id: `sprint-${task.id}-${i}`,
        taskId: task.id,
        taskTitle: task.title,
        title: `Focus Sprint: Part ${i}`,
        startTime,
        endTime,
        durationMinutes: dur,
        status: 'scheduled' as const,
        order: i
      });
    }

    return res.json({
      microActions,
      sprints,
      explainReason: 'Simulation Mode: Scheduled sprints at regular intervals to fit user schedule.'
    });
  }

  try {
    const prompt = `You are AutoSprint's autonomous sprint scheduling agent. 
Given the following task details, break it down into 3-6 distinct sequential micro-actions. 
Estimate the duration of each micro-action and suggest specific, realistic time slots for the sprints starting from ${refTime}.
Take into consideration user preferences: Work hours preference is ${preferences?.workHours || 'flexible'}.

Task Title: "${task.title}"
Task Description: "${task.description}"
Task Deadline: ${task.deadline}
Task Importance: ${task.importance}
Task Effort: ${task.effort}

Format your response as a valid JSON object matching the following structure:
{
  "microActions": [
    {
      "title": "Clear action verb step (e.g. Read GNN Paper 1)",
      "durationMinutes": 30,
      "order": 1
    }
  ],
  "sprints": [
    {
      "title": "Topic-focused name of the focus session",
      "startTime": "ISO string",
      "endTime": "ISO string",
      "durationMinutes": 30,
      "order": 1
    }
  ],
  "explainReason": "A 2-sentence breakdown of why this structure is suggested, referencing user energy level, free slots, and proximity to deadline."
}

Important Rules:
- The sprint start times should be formatted as valid ISO-8601 strings.
- Sprints should not overlap.
- Sprints should lead up to the deadline of the task but finish well before it to allow leeway.
- Make the micro-actions sequential and actionable.`;

    const response = await generateContentWithFallback(ai, {
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        systemInstruction: 'You must return only the JSON output strictly adhering to the schema. Do not enclose in markdown blocks.',
      }
    });

    const parsed = JSON.parse(response.text?.trim() || '{}');
    
    // Inject generated IDs so they match expected schema
    const microActions = (parsed.microActions || []).map((m: any, idx: number) => ({
      id: `act-${task.id}-${Date.now()}-${idx}`,
      title: m.title,
      durationMinutes: m.durationMinutes || 30,
      completed: false,
      order: m.order || (idx + 1),
      status: 'pending'
    }));

    const sprints = (parsed.sprints || []).map((s: any, idx: number) => ({
      id: `sprint-${task.id}-${Date.now()}-${idx}`,
      taskId: task.id,
      taskTitle: task.title,
      title: s.title,
      startTime: s.startTime,
      endTime: s.endTime,
      durationMinutes: s.durationMinutes || 30,
      status: 'scheduled',
      order: s.order || (idx + 1)
    }));

    res.json({
      microActions,
      sprints,
      explainReason: parsed.explainReason || 'AI generated a progressive, step-by-step focus sprint plan.'
    });
  } catch (error: any) {
    console.error('Gemini planning error:', error);
    res.status(500).json({ error: 'Failed to plan with Gemini', details: error.message });
  }
});

// Context-aware reminders and Escalated tone Nudge messages generator
app.post('/api/reminders/nudge', async (req, res) => {
  const { tasks, currentTime } = req.body;
  const userId = getUserId(req);
  const store = getStore(userId);
  const refTime = currentTime || new Date().toISOString();

  const ai = getAIClient();

  if (!ai) {
    // Generate simulated adaptive nudge
    const activeTasks = (tasks || []).filter((t: any) => t.status !== 'completed');
    if (activeTasks.length === 0) {
      return res.json({
        text: 'You have cleared all active tasks! Great job maintaining this momentum.',
        urgency: 'gentle',
        timestamp: new Date().toISOString()
      });
    }

    // Find closest deadline
    const sorted = [...activeTasks].sort((a: any, b: any) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());
    const urgentTask = sorted[0];
    const diffHours = (new Date(urgentTask.deadline).getTime() - new Date(refTime).getTime()) / (1000 * 60 * 60);

    let text = `Gentle check-in: ${urgentTask.title} is coming up in ${Math.round(diffHours)} hours. Ready to start your next scheduled sprint?`;
    let urgency: 'gentle' | 'assertive' | 'panic' = 'gentle';

    if (diffHours < 4) {
      text = `🚨 URGENT RED ALERT: ${urgentTask.title} is due in less than ${Math.round(diffHours)} hours! 0% progress. Drop everything and click "Start Sprint" now!`;
      urgency = 'panic' as const;
    } else if (diffHours < 12) {
      text = `⚠️ Push Required: The deadline for "${urgentTask.title}" is in ${Math.round(diffHours)} hours. You need to log at least one sprint to stay on track.`;
      urgency = 'assertive' as const;
    }

    return res.json({ text, urgency, timestamp: new Date().toISOString() });
  }

  try {
    const prompt = `You are AutoSprint's context-aware coaching AI. 
Analyze the user's active tasks and generate a personalized, high-context, adaptive reminder message. 
The tone MUST escalate automatically depending on the time left to the closest deadline, task importance, and completion level of the micro-actions.

Current Time: ${refTime}
Active Tasks: ${JSON.stringify(tasks)}

You must return a valid JSON object matching this schema:
{
  "text": "The custom nudge message text. Be highly contextual. For close deadlines with low progress, make it urgent/panic mode (humorous or intense). For distant ones, keep it encouraging and supportive.",
  "urgency": "gentle" | "assertive" | "panic"
}

Keep the message concise (1-2 sentences). Address the user directly.`;

    const response = await generateContentWithFallback(ai, {
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        systemInstruction: 'You must return only the JSON output strictly adhering to the schema. Do not enclose in markdown blocks.',
      }
    });

    const parsed = JSON.parse(response.text?.trim() || '{}');
    res.json({
      ...parsed,
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    console.error('Gemini nudge error:', error);
    res.status(500).json({ error: 'Failed to generate nudge', details: error.message });
  }
});

// Autonomous task partner notification email generator
app.post('/api/actions/email', async (req, res) => {
  const { task, reason } = req.body;
  const ai = getAIClient();

  if (!ai) {
    return res.json({
      subject: `Project Update: ${task?.title || 'Task Outline'}`,
      body: `Hi team,\n\nI am currently working on "${task?.title || 'the task'}" using AutoSprint. Here is my action plan:\n\n` +
            (task?.microActions || []).map((m: any) => `- [ ] ${m.title} (${m.durationMinutes}m)`).join('\n') +
            `\n\nI will keep you updated as I complete my focused sprints.\n\nBest regards.`
    });
  }

  try {
    const prompt = `You are AutoSprint's partner-coordination agent.
Generate a professional, structured, yet concise email update or message to be sent to teammates, academic group partners, or a manager/mentor.
This update communicates the structured micro-action plan we created to keep them aligned and show proactive commitment, which reduces last-minute friction.

Task details:
Title: "${task.title}"
Description: "${task.description}"
Plan steps: ${JSON.stringify((task.microActions || []).map((m: any) => m.title))}
Reason for update: "${reason || 'General alignment update'}"

Format your response as a valid JSON object matching the following structure:
{
  "subject": "Email subject line",
  "body": "Complete email body draft, professionally styled with spaced lines"
}`;

    const response = await generateContentWithFallback(ai, {
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        systemInstruction: 'You must return only the JSON output strictly adhering to the schema. Do not enclose in markdown blocks.',
      }
    });

    const parsed = JSON.parse(response.text?.trim() || '{}');
    res.json(parsed);
  } catch (error: any) {
    console.error('Gemini email generator error:', error);
    res.status(500).json({ error: 'Failed to generate email', details: error.message });
  }
});

// Get/Update Sprints
app.get('/api/sprints', (req, res) => {
  const userId = getUserId(req);
  const store = getStore(userId);
  const sprints = store.tasks.flatMap((t: any) => t.sprints || []);
  res.json(sprints);
});

app.put('/api/sprints/:id', (req, res) => {
  const userId = getUserId(req);
  const store = getStore(userId);
  let updatedSprint = null;

  // Find the sprint inside tasks
  for (const task of store.tasks) {
    const sIndex = (task.sprints || []).findIndex((s: any) => s.id === req.params.id);
    if (sIndex !== -1) {
      task.sprints[sIndex] = { ...task.sprints[sIndex], ...req.body };
      updatedSprint = task.sprints[sIndex];

      // If the sprint was completed, check if corresponding micro-action or task progress needs update
      if (req.body.status === 'completed') {
        store.stats.sprintsCompleted += 1;
        
        // Mark first matching uncompleted micro action as completed
        const pendingAct = (task.microActions || []).find((m: any) => m.status === 'pending');
        if (pendingAct) {
          pendingAct.status = 'completed';
          pendingAct.completed = true;
        }

        // If all micro actions or sprints are done, mark task completed
        const allActsDone = (task.microActions || []).every((m: any) => m.status === 'completed');
        if (allActsDone && task.microActions.length > 0) {
          task.status = 'completed';
          store.stats.tasksCompleted += 1;
        } else {
          task.status = 'in_progress';
        }

        // Update streaks and habits
        const focusHabit = store.habits.find((h: any) => h.id === 'h-1');
        if (focusHabit) {
          const todayStr = new Date().toISOString().split('T')[0];
          if (focusHabit.lastCompleted !== todayStr) {
            focusHabit.streak += 1;
            focusHabit.lastCompleted = todayStr;
            focusHabit.history.push(todayStr);
          }
        }
      }
      break;
    }
  }

  if (updatedSprint) {
    saveStore(userId, store);
    res.json(updatedSprint);
  } else {
    res.status(404).json({ error: 'Sprint not found' });
  }
});

// Habits endpoints
app.get('/api/habits', (req, res) => {
  const userId = getUserId(req);
  const store = getStore(userId);
  res.json(store.habits);
});

app.post('/api/habits', (req, res) => {
  const userId = getUserId(req);
  const store = getStore(userId);
  const newHabit = {
    id: `habit-${Date.now()}`,
    name: req.body.name || 'New Habit',
    frequency: req.body.frequency || 'daily',
    streak: 0,
    history: []
  };
  store.habits.push(newHabit);
  saveStore(userId, store);
  res.status(201).json(newHabit);
});

app.post('/api/habits/:id/complete', (req, res) => {
  const userId = getUserId(req);
  const store = getStore(userId);
  const index = store.habits.findIndex((h: any) => h.id === req.params.id);
  if (index !== -1) {
    const habit = store.habits[index];
    const todayStr = new Date().toISOString().split('T')[0];
    
    if (habit.lastCompleted !== todayStr) {
      habit.streak += 1;
      habit.lastCompleted = todayStr;
      habit.history.push(todayStr);
      store.stats.currentStreak = Math.max(store.stats.currentStreak, habit.streak);
      saveStore(userId, store);
    }
    res.json(habit);
  } else {
    res.status(404).json({ error: 'Habit not found' });
  }
});

// Stats endpoint
app.get('/api/stats', (req, res) => {
  const userId = getUserId(req);
  const store = getStore(userId);
  res.json(store.stats);
});

// --- Vite Middleware Server Setup ---
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  app.listen(PORT, HOST, () => {
    console.log(`AutoSprint server listening at http://${HOST}:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start AutoSprint server:', error);
  process.exit(1);
});
