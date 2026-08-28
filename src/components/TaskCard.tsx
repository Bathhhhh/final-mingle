import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { Task, TaskPriority, TaskStatus, BoardMember, TaskTimer } from '../types';
import { EmbeddedPomodoroTimer } from './EmbeddedPomodoroTimer';
import {
  Calendar,
  Clock,
  MoreVertical,
  Trash2,
  Edit2,
  Tag,
  User,
  CheckCircle,
  AlertCircle,
  Flag,
  Flame
} from 'lucide-react';
import { formatDurationHuman } from '../lib/sound';

interface TaskCardProps {
  task: Task;
  members: BoardMember[];
  onUpdateTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onEditTask: (task: Task) => void;
  onDragStart: (e: React.DragEvent, taskId: string) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  members,
  onUpdateTask,
  onDeleteTask,
  onEditTask,
  onDragStart,
}) => {
  const { user } = useAuth();
  const [showMenu, setShowMenu] = useState(false);

  const getPriorityBadge = (priority: TaskPriority) => {
    switch (priority) {
      case 'urgent':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-400 border border-rose-500/30">
            <Flame className="w-3 h-3 text-rose-400" /> ด่วนมาก
          </span>
        );
      case 'high':
        return (
          <span className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-400 border border-amber-500/30">
            <Flag className="w-3 h-3 text-amber-400" /> สูง
          </span>
        );
      case 'medium':
        return (
          <span className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-400 border border-blue-500/30">
            <Flag className="w-3 h-3 text-blue-400" /> ปานกลาง
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-700/60 text-slate-400 border border-slate-700">
            <Flag className="w-3 h-3" /> ทั่วไป
          </span>
        );
    }
  };

  const handleUpdateTimer = (updatedTimer: TaskTimer) => {
    const updated: Task = {
      ...task,
      timer: updatedTimer,
      updatedAt: Date.now(),
    };
    onUpdateTask(updated);
  };

  const handleAssigneeChange = (assignedUid: string) => {
    const selectedMember = members.find((m) => m.uid === assignedUid || m.email === assignedUid);
    const updated: Task = {
      ...task,
      assignedTo: selectedMember ? selectedMember.uid : assignedUid ? assignedUid : undefined,
      assigneeName: selectedMember ? selectedMember.displayName : assignedUid ? assignedUid.split('@')[0] : undefined,
      assigneeEmail: selectedMember ? selectedMember.email : assignedUid ? assignedUid : undefined,
      updatedAt: Date.now(),
    };
    onUpdateTask(updated);
  };

  const isAssignedToMe = task.assignedTo === user?.uid || task.assigneeEmail === user?.email;

  return (
    <motion.div
      layout
      draggable
      onDragStart={(e) => onDragStart(e as unknown as React.DragEvent, task.id)}
      className={`group relative bg-slate-900/90 border rounded-xl p-4 transition-all shadow-md hover:shadow-xl ${
        task.timer?.isRunning
          ? 'border-rose-500/80 shadow-rose-950/40 ring-1 ring-rose-500/50'
          : isAssignedToMe
          ? 'border-indigo-500/50 hover:border-indigo-400'
          : 'border-slate-800 hover:border-slate-700'
      }`}
    >
      {/* Header & Badges */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {getPriorityBadge(task.priority)}

          {isAssignedToMe && (
            <span className="text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 px-2 py-0.5 rounded-md">
              งานของคุณ (Assigned to You)
            </span>
          )}
        </div>

        {/* Action Menu */}
        <div className="relative">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {showMenu && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-full mt-1 w-32 bg-slate-900 border border-slate-700 rounded-xl shadow-xl z-20 py-1 text-xs"
            >
              <button
                onClick={() => {
                  setShowMenu(false);
                  onEditTask(task);
                }}
                className="w-full text-left px-3 py-1.5 hover:bg-slate-800 text-slate-300 flex items-center gap-2"
              >
                <Edit2 className="w-3.5 h-3.5" /> แก้ไข
              </button>
              <button
                onClick={() => {
                  setShowMenu(false);
                  onDeleteTask(task.id);
                }}
                className="w-full text-left px-3 py-1.5 hover:bg-rose-500/20 text-rose-400 flex items-center gap-2"
              >
                <Trash2 className="w-3.5 h-3.5" /> ลบงาน
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Task Title */}
      <h3 className="font-semibold text-slate-100 text-sm leading-snug group-hover:text-indigo-200 transition">
        {task.title}
      </h3>

      {/* Task Description */}
      {task.description && (
        <p className="text-xs text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
          {task.description}
        </p>
      )}

      {/* Tags */}
      {task.tags && task.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2.5">
          {task.tags.map((t) => (
            <span
              key={t}
              className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-mono"
            >
              #{t}
            </span>
          ))}
        </div>
      )}

      {/* EMBEDDED POMODORO TIMER IN TASK */}
      <EmbeddedPomodoroTimer
        task={task}
        onUpdateTimer={handleUpdateTimer}
        currentUserUid={user?.uid}
        currentUserName={user?.displayName || user?.email?.split('@')[0]}
      />

      {/* Footer Info: Assignee & Due Date */}
      <div className="flex items-center justify-between gap-2 mt-3.5 pt-3 border-t border-slate-800/80 text-xs">
        {/* Assignee Selector / Indicator */}
        <div className="flex items-center gap-1.5">
          <div className="relative group/assignee">
            <select
              value={task.assignedTo || task.assigneeEmail || ''}
              onChange={(e) => handleAssigneeChange(e.target.value)}
              className="appearance-none bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 rounded-lg pl-6 pr-2 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-indigo-500 cursor-pointer max-w-[130px] truncate"
              title="เปลี่ยนผู้รับผิดชอบงาน"
            >
              <option value="">👤 ไม่ได้ระบุ</option>
              {members.map((m) => (
                <option key={m.email} value={m.uid || m.email}>
                  {m.displayName || m.email}
                </option>
              ))}
            </select>
            <User className="w-3 h-3 text-indigo-400 absolute left-2 top-2 pointer-events-none" />
          </div>
        </div>

        {/* Due Date & Time Spent */}
        <div className="flex items-center gap-2 text-[11px] text-slate-400">
          {task.timer?.totalTimeSpentSeconds > 0 && (
            <span
              className="flex items-center gap-1 text-slate-400 font-mono"
              title="เวลาที่ใช้ในการ Focus กับงานนี้ทั้งหมด"
            >
              <Clock className="w-3 h-3 text-rose-400" />
              {formatDurationHuman(task.timer.totalTimeSpentSeconds)}
            </span>
          )}

          {task.dueDate && (
            <span
              className={`flex items-center gap-1 font-mono ${
                new Date(task.dueDate).getTime() < Date.now()
                  ? 'text-rose-400 font-semibold'
                  : 'text-slate-400'
              }`}
              title="กำหนดส่งงาน"
            >
              <Calendar className="w-3 h-3" />
              {task.dueDate}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
};
