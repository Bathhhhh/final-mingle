import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { Plus, Users, LayoutDashboard, Share2, Sparkles, Clock, CheckCircle2, ChevronRight } from 'lucide-react';
import { Board } from '../types';

interface BoardListModalProps {
  boards: Board[];
  currentBoard: Board | null;
  onSelectBoard: (board: Board) => void;
  onCreateBoard: (name: string, description: string) => Promise<void>;
  onClose: () => void;
}

export const BoardListModal: React.FC<BoardListModalProps> = ({
  boards,
  currentBoard,
  onSelectBoard,
  onCreateBoard,
  onClose,
}) => {
  const { user } = useAuth();
  const [isCreating, setIsCreating] = useState(false);
  const [boardName, setBoardName] = useState('');
  const [boardDesc, setBoardDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!boardName.trim()) return;
    setSubmitting(true);
    try {
      await onCreateBoard(boardName.trim(), boardDesc.trim());
      setBoardName('');
      setBoardDesc('');
      setIsCreating(false);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="w-full max-w-xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden text-slate-100"
      >
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <LayoutDashboard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-100">กระดานของทีม (Workspace Boards)</h2>
              <p className="text-xs text-slate-400">เลือกหรือสร้าง Board ใหม่เพื่อทำงานร่วมกับเพื่อนร่วมทีม</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 text-sm px-3 py-1.5 rounded-lg hover:bg-slate-800 transition"
          >
            ✕ ปิด
          </button>
        </div>

        <div className="p-6 max-h-[70vh] overflow-y-auto space-y-4">
          {!isCreating ? (
            <>
              <button
                onClick={() => setIsCreating(true)}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-dashed border-indigo-500/50 bg-indigo-950/30 hover:bg-indigo-900/40 text-indigo-300 font-medium transition cursor-pointer group"
              >
                <Plus className="w-4 h-4 transition-transform group-hover:rotate-90" />
                <span>สร้างกระดานใหม่ (Create New Board)</span>
              </button>

              <div className="space-y-2 mt-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-1">
                  กระดานที่คุณเข้าร่วม ({boards.length})
                </div>

                {boards.length === 0 ? (
                  <div className="text-center py-8 text-slate-500 text-sm">
                    ยังไม่มีบอร์ด กดสร้างบอร์ดแรกเพื่อเริ่มทำงานร่วมกัน!
                  </div>
                ) : (
                  boards.map((b) => {
                    const isCurrent = currentBoard?.id === b.id;
                    const isOwner = b.ownerId === user?.uid;
                    return (
                      <div
                        key={b.id}
                        onClick={() => {
                          onSelectBoard(b);
                          onClose();
                        }}
                        className={`flex items-center justify-between p-4 rounded-xl border transition cursor-pointer ${
                          isCurrent
                            ? 'bg-indigo-600/20 border-indigo-500/80 shadow-md shadow-indigo-900/20'
                            : 'bg-slate-800/60 border-slate-700/60 hover:bg-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-100">{b.name}</span>
                            {isCurrent && (
                              <span className="text-[10px] bg-indigo-500 text-white font-bold px-2 py-0.5 rounded-full">
                                ใช้งานอยู่
                              </span>
                            )}
                            <span className="text-[10px] px-2 py-0.5 rounded bg-slate-700/60 text-slate-300">
                              {isOwner ? '👑 เจ้าของบอร์ด' : '👥 สมาชิก'}
                            </span>
                          </div>
                          {b.description && (
                            <p className="text-xs text-slate-400 line-clamp-1">{b.description}</p>
                          )}
                          <div className="flex items-center gap-3 text-[11px] text-slate-400 pt-1">
                            <span className="flex items-center gap-1">
                              <Users className="w-3 h-3 text-slate-400" />
                              {b.members?.length || 1} สมาชิก
                            </span>
                          </div>
                        </div>

                        <ChevronRight className="w-5 h-5 text-slate-500" />
                      </div>
                    );
                  })
                )}
              </div>
            </>
          ) : (
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  ชื่อ Board (Board Name) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="เช่น Sprint 24, Team Project, Marketing Launch"
                  value={boardName}
                  onChange={(e) => setBoardName(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  คำอธิบาย (Description - ไม่บังคับ)
                </label>
                <textarea
                  rows={3}
                  placeholder="เป้าหมายของทีม หรือรายละเอียดกระดานนี้..."
                  value={boardDesc}
                  onChange={(e) => setBoardDesc(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-400 hover:bg-slate-800 transition"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={submitting || !boardName.trim()}
                  className="px-5 py-2 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30 transition disabled:opacity-50"
                >
                  {submitting ? 'กำลังสร้าง...' : 'สร้างบอร์ด'}
                </button>
              </div>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
};
