/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface MicroAction {
  id: string;
  title: string;
  durationMinutes: number;
  completed: boolean;
  order: number;
  status: 'pending' | 'completed';
}

export interface Sprint {
  id: string;
  taskId: string;
  taskTitle: string;
  title: string; // e.g., "Outline paper"
  startTime: string; // ISO string
  endTime: string; // ISO string
  durationMinutes: number;
  status: 'scheduled' | 'in_progress' | 'completed' | 'missed';
  order: number;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  deadline: string; // ISO or date string
  importance: 'low' | 'medium' | 'high';
  effort: 'low' | 'medium' | 'high'; // low (<= 1h), medium (1-3h), high (>3h)
  category: string; // e.g., "MTech", "Work", "Bills", "Personal"
  status: 'pending' | 'in_progress' | 'completed' | 'missed';
  createdAt: string;
  microActions: MicroAction[];
  sprints: Sprint[];
  explainReason?: string; // AI's explanation for priority/schedules
}

export interface Habit {
  id: string;
  name: string;
  frequency: 'daily' | 'weekly';
  streak: number;
  lastCompleted?: string; // Date string
  history: string[]; // List of completed date strings
}

export interface NudgeMessage {
  text: string;
  urgency: 'gentle' | 'assertive' | 'panic';
  timestamp: string;
}

export interface ProductivityStats {
  tasksCompleted: number;
  sprintsCompleted: number;
  completionRate: number; // percentage
  deadlinesBeaten: number;
  currentStreak: number;
}
