export type TaskStatus = 'todo' | 'in-progress' | 'review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface BoardMember {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: 'owner' | 'admin' | 'member';
  joinedAt: number;
}

export interface Board {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  ownerId: string;
  ownerEmail: string;
  members: BoardMember[];
  memberEmails: string[]; // For querying boards by user email or UID
  memberUids: string[];
  createdAt: number;
  updatedAt: number;
  customColumns?: { id: TaskStatus; title: string; color: string }[];
}

export interface TaskTimer {
  mode: 'pomodoro' | 'shortBreak' | 'longBreak';
  durationMinutes: number;
  remainingSeconds: number;
  isRunning: boolean;
  activeUserId?: string;
  activeUserName?: string;
  lastStartedAt?: number;
  totalTimeSpentSeconds: number;
  pomodorosCompleted: number;
  targetPomodoros: number;
}

export interface Task {
  id: string;
  boardId: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  order: number;
  createdBy: string;
  creatorName: string;
  creatorEmail: string;
  assignedTo?: string; // UID
  assigneeName?: string;
  assigneeEmail?: string;
  assigneePhoto?: string;
  dueDate?: string;
  tags?: string[];
  timer: TaskTimer;
  createdAt: number;
  updatedAt: number;
}

export interface PomodoroLog {
  id: string;
  taskId: string;
  taskTitle: string;
  boardId: string;
  userId: string;
  userName: string;
  userEmail: string;
  durationMinutes: number;
  completedAt: number;
  type: 'pomodoro' | 'shortBreak' | 'longBreak';
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  createdAt: number;
  preferences?: {
    pomodoroDuration: number;
    shortBreakDuration: number;
    longBreakDuration: number;
    autoStartBreaks: boolean;
    soundEnabled: boolean;
  };
}
