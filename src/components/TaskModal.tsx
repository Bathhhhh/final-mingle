import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { Task, TaskPriority, TaskStatus, BoardMember } from '../types';
import { Plus, X, Calendar, User, Flag, Tag, Clock } from 'lucide-react';

interface TaskModalProps {
  boardId: string;
  members: BoardMember[];
  taskToEdit?: Task | null;
  initialStatus?: TaskStatus;
  onSave: (taskData: Partial<Task>) => Promise<void>;
  onClose: () => void;
}

export const TaskModal: React.FC<TaskModalProps> = ({
  boardId,
  members,
  taskToEdit,
  initialStatus = 'todo',
  onSave,
  onClose,
}) => {
  const { user } = useAuth();
  const [title, setTitle] = useState(taskToEdit?.title || '');
  const [description, setDescription] = useState(taskToEdit?.description || '');
  const [status, setStatus] = useState<TaskStatus>(taskToEdit?.status || initialStatus);
  const [priority, setPriority] = useState<TaskPriority>(taskToEdit?.priority || 'medium');
  const [assignedTo, setAssignedTo] = useState<string>(taskToEdit?.assignedTo || '');
  const [dueDate, setDueDate] = useState<string>(taskToEdit?.dueDate || '');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(taskToEdit?.tags || []);
  const [targetPomodoros, setTargetPomodoros] = useState<number>(
    taskToEdit?.timer?.targetPomodoros || 4
  );
  const [submitting, setSubmitting] = useState(false);

  const handleAddTag = () => {
    const trimmed = tagInput.trim();
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setSubmitting(true);
    try {
      const selectedMember = members.find((m) => m.uid === assignedTo || m.email === assignedTo);

      const taskData: Partial<Task> = {
        title: title.trim(),
        description: description.trim(),
        status,
        priority,
        assignedTo: selectedMember ? selectedMember.uid : assignedTo ? assignedTo : undefined,
        assigneeName: selectedMember ? selectedMember.displayName : assignedTo ? assignedTo.split('@')[0] : undefined,
        assigneeEmail: selectedMember ? selectedMember.email : assignedTo ? assignedTo : undefined,
        dueDate: dueDate || undefined,
        tags,
        timer: {
          mode: taskToEdit?.timer?.mode || 'pomodoro',
          durationMinutes: taskToEdit?.timer?.durationMinutes || 25,
          remainingSeconds: taskToEdit?.timer?.remainingSeconds ?? 25 * 60,
          isRunning: taskToEdit?.timer?.isRunning || false,
          totalTimeSpentSeconds: taskToEdit?.timer?.totalTimeSpentSeconds || 0,
          pomodorosCompleted: taskToEdit?.timer?.pomodorosCompleted || 0,
          targetPomodoros: targetPomodoros,
        },
      };

      await onSave(taskData);
      onClose();
    } catch (err) {
      console.error('Error saving task:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="w-full max-w-lg bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden text-slate-100"
      >
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-100">
            {taskToEdit ? 'แก้ไขงาน (Edit Task)' : 'สร้างงานใหม่ (New Task)'}
          </h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              ชื่องาน (Task Title) *
            </label>
            <input
              type="text"
              required
              placeholder="เช่น ออกแบบหน้าแดชบอร์ด, เขียน API Authentication"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-medium"
              autoFocus
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              รายละเอียด (Description)
            </label>
            <textarea
              rows={3}
              placeholder="เพิ่มรายละเอียดของงาน จุดที่ต้องระวัง ลิงก์อ้างอิง..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 resize-none"
            />
          </div>

          {/* Assignee & Priority Grid */}
          <div className="grid grid-cols-2 gap-3">
            {/* Assign to Member */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-indigo-400" />
                มอบหมายงาน (Assignee)
              </label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
              >
                <option value="">-- ยังไม่มอบหมาย (Unassigned) --</option>
                {members.map((m) => (
                  <option key={m.email} value={m.uid || m.email}>
                    {m.displayName || m.email} ({m.email})
                  </option>
                ))}
              </select>
            </div>

            {/* Priority */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                <Flag className="w-3.5 h-3.5 text-amber-400" />
                ความสำคัญ (Priority)
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
              >
                <option value="low">🟢 ต่ำ (Low)</option>
                <option value="medium">🟡 ปานกลาง (Medium)</option>
                <option value="high">🔴 สูง (High)</option>
                <option value="urgent">🔥 ด่วนมาก (Urgent)</option>
              </select>
            </div>
          </div>

          {/* Status & Target Pomodoros Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                สถานะ (Status)
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
              >
                <option value="todo">📋 To Do</option>
                <option value="in-progress">⚡ In Progress</option>
                <option value="review">🔍 Review</option>
                <option value="done">✅ Done</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-rose-400" />
                เป้าหมาย Pomodoro (รอบ)
              </label>
              <input
                type="number"
                min={1}
                max={12}
                value={targetPomodoros}
                onChange={(e) => setTargetPomodoros(parseInt(e.target.value) || 4)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>
          </div>

          {/* Due Date & Tags */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-cyan-400" />
              กำหนดส่ง (Due Date)
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 font-mono"
            />
          </div>

          {/* Tags */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <Tag className="w-3.5 h-3.5 text-purple-400" />
              แท็ก / ป้ายกำกับ (Tags)
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                placeholder="เช่น Frontend, Bug, Feature"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
                className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700"
              >
                เพิ่ม
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-950/60 text-purple-300 border border-purple-800/60"
                >
                  #{t}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(t)}
                    className="hover:text-rose-400"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:bg-slate-800 transition"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting || !title.trim()}
              className="px-5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30 transition disabled:opacity-50"
            >
              {submitting ? 'กำลังบันทึก...' : taskToEdit ? 'บันทึกการแก้ไข' : 'สร้างงาน'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
