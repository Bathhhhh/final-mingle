import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { Task, TaskStatus, Board, BoardMember, TaskTimer } from '../types';
import { TaskCard } from './TaskCard';
import { TaskModal } from './TaskModal';
import { InviteModal } from './InviteModal';
import { BoardListModal } from './BoardListModal';
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  orderBy
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  Plus,
  Users,
  UserPlus,
  LayoutDashboard,
  Filter,
  Search,
  Sparkles,
  Flame,
  CheckCircle2,
  Clock,
  LogOut,
  LogIn,
  ChevronDown,
  Layers
} from 'lucide-react';

const COLUMNS: { id: TaskStatus; title: string; color: string; bgBadge: string }[] = [
  { id: 'todo', title: '📋 To Do', color: 'border-slate-700', bgBadge: 'bg-slate-800 text-slate-300' },
  { id: 'in-progress', title: '⚡ In Progress', color: 'border-amber-500/40', bgBadge: 'bg-amber-500/20 text-amber-300' },
  { id: 'review', title: '🔍 Review', color: 'border-blue-500/40', bgBadge: 'bg-blue-500/20 text-blue-300' },
  { id: 'done', title: '✅ Done', color: 'border-emerald-500/40', bgBadge: 'bg-emerald-500/20 text-emerald-300' },
];

export const KanbanBoard: React.FC = () => {
  const { user, signInWithGoogle, logout } = useAuth();
  const [boards, setBoards] = useState<Board[]>([]);
  const [currentBoard, setCurrentBoard] = useState<Board | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultTaskStatus, setDefaultTaskStatus] = useState<TaskStatus>('todo');
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [isBoardListModalOpen, setIsBoardListModalOpen] = useState(false);

  // Filter & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAssignee, setFilterAssignee] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');

  // Drag and Drop state
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

  // 1. Subscribe to User's Boards
  useEffect(() => {
    if (!user) {
      setBoards([]);
      setCurrentBoard(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    const boardsRef = collection(db, 'boards');

    // Subscribe to all boards where user is owner or member
    const unsubscribe = onSnapshot(boardsRef, (snapshot) => {
      const allBoards: Board[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as Omit<Board, 'id'>;
        const b: Board = { ...data, id: docSnap.id };
        const isMember =
          b.ownerId === user.uid ||
          b.memberUids?.includes(user.uid) ||
          b.memberEmails?.includes(user.email || '');

        if (isMember) {
          allBoards.push(b);
        }
      });

      setBoards(allBoards);

      // Auto-select or create default board if none
      if (allBoards.length > 0) {
        if (!currentBoard || !allBoards.some((b) => b.id === currentBoard.id)) {
          setCurrentBoard(allBoards[0]);
        } else {
          // Update currentBoard object with fresh snapshot data
          const fresh = allBoards.find((b) => b.id === currentBoard.id);
          if (fresh) setCurrentBoard(fresh);
        }
      } else {
        // Create initial default board
        handleCreateInitialBoard();
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // 2. Subscribe to Tasks for Current Board
  useEffect(() => {
    if (!currentBoard) {
      setTasks([]);
      return;
    }

    const tasksRef = collection(db, 'tasks');
    const q = query(tasksRef, where('boardId', '==', currentBoard.id));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const taskList: Task[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as Omit<Task, 'id'>;
        taskList.push({ ...data, id: docSnap.id });
      });
      // Sort tasks by order or createdAt
      taskList.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (b.createdAt ?? 0) - (a.createdAt ?? 0));
      setTasks(taskList);
    });

    return () => unsubscribe();
  }, [currentBoard]);

  const handleCreateInitialBoard = async () => {
    if (!user) return;
    try {
      const newBoard: Omit<Board, 'id'> = {
        name: '🚀 FlowOS Main Workspace',
        description: 'บอร์ดเริ่มต้นสำหรับจัดการงานและโฟกัสด้วย Pomodoro',
        ownerId: user.uid,
        ownerEmail: user.email || '',
        memberEmails: [user.email || ''],
        memberUids: [user.uid],
        members: [
          {
            uid: user.uid,
            email: user.email || '',
            displayName: user.displayName || user.email?.split('@')[0] || 'User',
            photoURL: user.photoURL || undefined,
            role: 'owner',
            joinedAt: Date.now(),
          },
        ],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      const docRef = await addDoc(collection(db, 'boards'), newBoard);
      const createdBoard: Board = { ...newBoard, id: docRef.id };
      setCurrentBoard(createdBoard);

      // Seed initial sample task with embedded pomodoro
      await addDoc(collection(db, 'tasks'), {
        boardId: docRef.id,
        title: '🎯 เริ่มต้นทดลองใช้ Pomodoro ใน Task นี้',
        description: 'กดปุ่ม Play สีแดงด้านล่างเพื่อเริ่ม Focus Mode 25 นาที เมื่อหมดเวลาระบบจะมีเสียงแจ้งเตือนอัตโนมัติ!',
        status: 'todo',
        priority: 'urgent',
        order: 0,
        createdBy: user.uid,
        creatorName: user.displayName || 'Me',
        creatorEmail: user.email || '',
        assignedTo: user.uid,
        assigneeName: user.displayName || 'Me',
        assigneeEmail: user.email || '',
        dueDate: new Date().toISOString().split('T')[0],
        tags: ['Onboarding', 'Focus'],
        timer: {
          mode: 'pomodoro',
          durationMinutes: 25,
          remainingSeconds: 25 * 60,
          isRunning: false,
          totalTimeSpentSeconds: 0,
          pomodorosCompleted: 0,
          targetPomodoros: 4,
        },
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    } catch (err) {
      console.error('Error creating initial board:', err);
    }
  };

  const handleCreateBoard = async (name: string, description: string) => {
    if (!user) return;
    const newBoard: Omit<Board, 'id'> = {
      name,
      description,
      ownerId: user.uid,
      ownerEmail: user.email || '',
      memberEmails: [user.email || ''],
      memberUids: [user.uid],
      members: [
        {
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || user.email?.split('@')[0] || 'User',
          photoURL: user.photoURL || undefined,
          role: 'owner',
          joinedAt: Date.now(),
        },
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const docRef = await addDoc(collection(db, 'boards'), newBoard);
    const created: Board = { ...newBoard, id: docRef.id };
    setCurrentBoard(created);
  };

  const handleSaveTask = async (taskData: Partial<Task>) => {
    if (!currentBoard || !user) return;

    if (editingTask) {
      // Update existing
      const taskRef = doc(db, 'tasks', editingTask.id);
      await updateDoc(taskRef, {
        ...taskData,
        updatedAt: Date.now(),
      });
    } else {
      // Create new
      const newTask: Omit<Task, 'id'> = {
        boardId: currentBoard.id,
        title: taskData.title || 'Untitled Task',
        description: taskData.description || '',
        status: taskData.status || defaultTaskStatus,
        priority: taskData.priority || 'medium',
        order: tasks.filter((t) => t.status === (taskData.status || defaultTaskStatus)).length,
        createdBy: user.uid,
        creatorName: user.displayName || user.email?.split('@')[0] || 'User',
        creatorEmail: user.email || '',
        assignedTo: taskData.assignedTo,
        assigneeName: taskData.assigneeName,
        assigneeEmail: taskData.assigneeEmail,
        dueDate: taskData.dueDate,
        tags: taskData.tags || [],
        timer: taskData.timer || {
          mode: 'pomodoro',
          durationMinutes: 25,
          remainingSeconds: 25 * 60,
          isRunning: false,
          totalTimeSpentSeconds: 0,
          pomodorosCompleted: 0,
          targetPomodoros: 4,
        },
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await addDoc(collection(db, 'tasks'), newTask);
    }
  };

  const handleUpdateTask = async (task: Task) => {
    try {
      const taskRef = doc(db, 'tasks', task.id);
      await updateDoc(taskRef, {
        ...task,
        updatedAt: Date.now(),
      });
    } catch (err) {
      console.error('Error updating task:', err);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await deleteDoc(doc(db, 'tasks', taskId));
    } catch (err) {
      console.error('Error deleting task:', err);
    }
  };

  // Drag and Drop
  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.setData('text/plain', taskId);
  };

  const handleDragOver = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    setDragOverColumn(status);
  };

  const handleDrop = async (e: React.DragEvent, targetStatus: TaskStatus) => {
    e.preventDefault();
    setDragOverColumn(null);
    if (!draggedTaskId) return;

    const taskToMove = tasks.find((t) => t.id === draggedTaskId);
    if (taskToMove && taskToMove.status !== targetStatus) {
      const updated: Task = {
        ...taskToMove,
        status: targetStatus,
        updatedAt: Date.now(),
      };
      await handleUpdateTask(updated);
    }
    setDraggedTaskId(null);
  };

  // Filtering
  const filteredTasks = tasks.filter((task) => {
    const matchesSearch =
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.tags?.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesAssignee =
      filterAssignee === 'all'
        ? true
        : filterAssignee === 'unassigned'
        ? !task.assignedTo
        : task.assignedTo === filterAssignee || task.assigneeEmail === filterAssignee;

    const matchesPriority = filterPriority === 'all' ? true : task.priority === filterPriority;

    return matchesSearch && matchesAssignee && matchesPriority;
  });

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center shadow-2xl space-y-6"
        >
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-rose-500 to-indigo-600 flex items-center justify-center mx-auto shadow-lg shadow-indigo-500/20">
            <Flame className="w-8 h-8 text-white" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-black text-slate-100 tracking-tight">FlowOS Workspace</h1>
            <p className="text-sm text-slate-400">
              ระบบ Collaborative Kanban Board + Pomodoro Timers ในทุก Task และระบบแชร์บอร์ดพร้อมมอบหมายงาน
            </p>
          </div>

          <div className="pt-2">
            <button
              onClick={signInWithGoogle}
              className="w-full py-3.5 px-6 rounded-2xl bg-white hover:bg-slate-100 text-slate-900 font-bold flex items-center justify-center gap-3 transition shadow-lg shadow-white/10 cursor-pointer"
            >
              <LogIn className="w-5 h-5" />
              <span>เข้าสู่ระบบด้วย Google Account</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-4 text-left text-xs text-slate-400 border-t border-slate-800">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-rose-400" />
              <span>Pomodoro ในตัวงาน</span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-400" />
              <span>แชร์และเชิญทีมผ่าน Email</span>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* TOP WORKSPACE NAVIGATION */}
      <header className="border-b border-slate-800/80 bg-slate-900/80 backdrop-blur-md sticky top-0 z-30 px-4 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
        {/* Left: Brand & Board Switcher */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-rose-500 to-indigo-600 flex items-center justify-center shadow-md shadow-indigo-500/20 text-white font-black text-sm">
            <Flame className="w-5 h-5" />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsBoardListModalOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700/80 transition cursor-pointer text-left group"
            >
              <Layers className="w-4 h-4 text-indigo-400" />
              <div>
                <span className="block text-xs font-bold text-slate-100 group-hover:text-indigo-300 transition">
                  {currentBoard?.name || 'กำลังโหลด Board...'}
                </span>
                <span className="block text-[10px] text-slate-400">
                  {currentBoard?.members?.length || 1} สมาชิก • สลับกระดาน
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-1" />
            </button>
          </div>
        </div>

        {/* Center/Right: Team Members & Invite Button */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Member Avatars */}
          <div className="flex items-center -space-x-2">
            {currentBoard?.members?.slice(0, 5).map((m, idx) => (
              <div
                key={m.email || idx}
                className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 border-2 border-slate-900 flex items-center justify-center text-[10px] font-bold text-white uppercase shadow"
                title={`${m.displayName || m.email} (${m.role})`}
              >
                {m.displayName?.slice(0, 2) || m.email?.slice(0, 2)}
              </div>
            ))}
            {(currentBoard?.members?.length || 0) > 5 && (
              <div className="w-8 h-8 rounded-full bg-slate-800 border-2 border-slate-900 flex items-center justify-center text-[10px] font-bold text-slate-300">
                +{(currentBoard?.members?.length || 0) - 5}
              </div>
            )}
          </div>

          {/* Invite Button */}
          {currentBoard && (
            <button
              onClick={() => setIsInviteModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-semibold transition cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>เชิญเพื่อน (Invite)</span>
            </button>
          )}

          {/* New Task Button */}
          <button
            onClick={() => {
              setEditingTask(null);
              setDefaultTaskStatus('todo');
              setIsTaskModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-lg shadow-indigo-600/30 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>สร้างงานใหม่</span>
          </button>

          {/* User Profile & Logout */}
          <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold text-slate-200">
                {user.displayName || user.email?.split('@')[0]}
              </div>
              <div className="text-[10px] text-slate-400 font-mono">{user.email}</div>
            </div>
            <button
              onClick={logout}
              className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
              title="ออกจากระบบ"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* FILTER & SEARCH BAR */}
      <div className="px-4 lg:px-8 py-3 bg-slate-900/40 border-b border-slate-800/60 flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Search */}
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="ค้นหางาน, แท็ก (#Tag), หรือรายละเอียด..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-800/80 border border-slate-700/60 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Assignee Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">ผู้รับผิดชอบ:</span>
            <select
              value={filterAssignee}
              onChange={(e) => setFilterAssignee(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-slate-200 focus:outline-none"
            >
              <option value="all">ทุกคน (All)</option>
              <option value={user.uid}>เฉพาะงานของฉัน (Mine)</option>
              <option value="unassigned">ยังไม่ได้มอบหมาย (Unassigned)</option>
              {currentBoard?.members?.map((m) => (
                <option key={m.email} value={m.uid || m.email}>
                  {m.displayName || m.email}
                </option>
              ))}
            </select>
          </div>

          {/* Priority Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">ระดับความสำคัญ:</span>
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-slate-200 focus:outline-none"
            >
              <option value="all">ทั้งหมด</option>
              <option value="urgent">🔥 ด่วนมาก (Urgent)</option>
              <option value="high">🔴 สูง (High)</option>
              <option value="medium">🟡 ปานกลาง (Medium)</option>
              <option value="low">🟢 ต่ำ (Low)</option>
            </select>
          </div>

          {(searchQuery || filterAssignee !== 'all' || filterPriority !== 'all') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setFilterAssignee('all');
                setFilterPriority('all');
              }}
              className="text-indigo-400 hover:text-indigo-300 underline font-medium"
            >
              ล้างตัวกรอง
            </button>
          )}
        </div>
      </div>

      {/* KANBAN BOARD 4 COLUMNS */}
      <main className="flex-1 p-4 lg:p-8 overflow-x-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 min-w-[900px] h-full items-start">
          {COLUMNS.map((col) => {
            const columnTasks = filteredTasks.filter((t) => t.status === col.id);
            const isOver = dragOverColumn === col.id;

            return (
              <div
                key={col.id}
                onDragOver={(e) => handleDragOver(e, col.id)}
                onDrop={(e) => handleDrop(e, col.id)}
                className={`bg-slate-900/50 border rounded-2xl p-4 flex flex-col min-h-[550px] transition-all ${
                  isOver
                    ? 'border-indigo-500 bg-indigo-950/20 ring-2 ring-indigo-500/30'
                    : 'border-slate-800/80'
                }`}
              >
                {/* Column Header */}
                <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <h2 className="font-bold text-sm text-slate-200">{col.title}</h2>
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${col.bgBadge}`}>
                      {columnTasks.length}
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      setEditingTask(null);
                      setDefaultTaskStatus(col.id);
                      setIsTaskModalOpen(true);
                    }}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition"
                    title={`เพิ่มงานในช่อง ${col.title}`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {/* Tasks List */}
                <div className="flex-1 space-y-3.5">
                  {columnTasks.length === 0 ? (
                    <div className="h-32 border border-dashed border-slate-800 rounded-xl flex items-center justify-center text-xs text-slate-600">
                      ลากการ์ดมาวางที่นี่
                    </div>
                  ) : (
                    columnTasks.map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        members={currentBoard?.members || []}
                        onUpdateTask={handleUpdateTask}
                        onDeleteTask={handleDeleteTask}
                        onEditTask={(t) => {
                          setEditingTask(t);
                          setIsTaskModalOpen(true);
                        }}
                        onDragStart={handleDragStart}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* MODALS */}
      <AnimatePresence>
        {isTaskModalOpen && (
          <TaskModal
            boardId={currentBoard?.id || ''}
            members={currentBoard?.members || []}
            taskToEdit={editingTask}
            initialStatus={defaultTaskStatus}
            onSave={handleSaveTask}
            onClose={() => setIsTaskModalOpen(false)}
          />
        )}

        {isInviteModalOpen && currentBoard && (
          <InviteModal
            board={currentBoard}
            onClose={() => setIsInviteModalOpen(false)}
            onUpdateBoard={(updated) => setCurrentBoard(updated)}
          />
        )}

        {isBoardListModalOpen && (
          <BoardListModal
            boards={boards}
            currentBoard={currentBoard}
            onSelectBoard={(b) => setCurrentBoard(b)}
            onCreateBoard={handleCreateBoard}
            onClose={() => setIsBoardListModalOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
