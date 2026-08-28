import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { UserPlus, Mail, Shield, Check, Trash2, Crown, Users } from 'lucide-react';
import { Board, BoardMember } from '../types';
import { doc, updateDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';

interface InviteModalProps {
  board: Board;
  onClose: () => void;
  onUpdateBoard: (updated: Board) => void;
}

export const InviteModal: React.FC<InviteModalProps> = ({
  board,
  onClose,
  onUpdateBoard,
}) => {
  const { user } = useAuth();
  const [emailInput, setEmailInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const isOwner = board.ownerId === user?.uid;

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = emailInput.trim().toLowerCase();
    if (!targetEmail) return;

    if (board.memberEmails?.includes(targetEmail)) {
      setErrorMsg('อีเมลนี้เป็นสมาชิกของบอร์ดอยู่แล้ว');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      // Find if user already exists in Firestore users collection
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('email', '==', targetEmail));
      const querySnap = await getDocs(q);

      let newMember: BoardMember;

      if (!querySnap.empty) {
        const foundUser = querySnap.docs[0].data();
        newMember = {
          uid: foundUser.uid,
          email: targetEmail,
          displayName: foundUser.displayName || targetEmail.split('@')[0],
          photoURL: foundUser.photoURL || undefined,
          role: 'member',
          joinedAt: Date.now(),
        };
      } else {
        // Invite as pending email member
        newMember = {
          uid: `invited_${Date.now()}`,
          email: targetEmail,
          displayName: targetEmail.split('@')[0],
          role: 'member',
          joinedAt: Date.now(),
        };
      }

      const updatedMembers = [...(board.members || []), newMember];
      const updatedEmails = Array.from(new Set([...(board.memberEmails || []), targetEmail]));
      const updatedUids = newMember.uid.startsWith('invited_')
        ? board.memberUids || []
        : Array.from(new Set([...(board.memberUids || []), newMember.uid]));

      const boardRef = doc(db, 'boards', board.id);
      await updateDoc(boardRef, {
        members: updatedMembers,
        memberEmails: updatedEmails,
        memberUids: updatedUids,
        updatedAt: Date.now(),
      });

      const updatedBoard: Board = {
        ...board,
        members: updatedMembers,
        memberEmails: updatedEmails,
        memberUids: updatedUids,
      };

      onUpdateBoard(updatedBoard);
      setSuccessMsg(`เพิ่ม ${targetEmail} เข้าสู่บอร์ดเรียบร้อยแล้ว!`);
      setEmailInput('');
    } catch (err: unknown) {
      console.error('Error inviting member:', err);
      setErrorMsg((err as Error).message || 'เกิดข้อผิดพลาดในการเชิญสมาชิก');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveMember = async (memberEmail: string) => {
    if (!isOwner) return;
    if (memberEmail === board.ownerEmail) return;

    try {
      const updatedMembers = board.members.filter((m) => m.email !== memberEmail);
      const updatedEmails = board.memberEmails.filter((e) => e !== memberEmail);
      const targetMember = board.members.find((m) => m.email === memberEmail);
      const updatedUids = targetMember
        ? board.memberUids.filter((uid) => uid !== targetMember.uid)
        : board.memberUids;

      const boardRef = doc(db, 'boards', board.id);
      await updateDoc(boardRef, {
        members: updatedMembers,
        memberEmails: updatedEmails,
        memberUids: updatedUids,
        updatedAt: Date.now(),
      });

      const updatedBoard: Board = {
        ...board,
        members: updatedMembers,
        memberEmails: updatedEmails,
        memberUids: updatedUids,
      };
      onUpdateBoard(updatedBoard);
    } catch (err) {
      console.error('Error removing member:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="w-full max-w-lg bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden text-slate-100"
      >
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-100">เชิญเพื่อนร่วมทีม (Invite to Board)</h2>
              <p className="text-xs text-slate-400">บอร์ด: <span className="text-indigo-400 font-semibold">{board.name}</span></p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 text-sm px-3 py-1.5 rounded-lg hover:bg-slate-800 transition"
          >
            ✕ ปิด
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Invite Form */}
          <form onSubmit={handleInvite} className="space-y-3">
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
              เพิ่มสมาชิกผ่าน Email (Add by Email)
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  placeholder="name@company.com หรือ colleague@gmail.com"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                />
              </div>
              <button
                type="submit"
                disabled={loading || !emailInput.trim()}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/30 transition disabled:opacity-50 flex items-center gap-1.5 shrink-0"
              >
                <UserPlus className="w-4 h-4" />
                <span>{loading ? 'กำลังเพิ่ม...' : 'เชิญเข้าบอร์ด'}</span>
              </button>
            </div>

            {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
            {successMsg && <p className="text-xs text-emerald-400 flex items-center gap-1"><Check className="w-3.5 h-3.5" />{successMsg}</p>}
          </form>

          {/* Members List */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                สมาชิกในบอร์ดทั้งหมด ({board.members?.length || 1})
              </span>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {board.members?.map((member) => {
                const isMemberOwner = member.uid === board.ownerId || member.role === 'owner';
                return (
                  <div
                    key={member.email}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-800/60 border border-slate-700/50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center font-bold text-xs text-white uppercase border border-indigo-400/30">
                        {member.displayName?.slice(0, 2) || member.email?.slice(0, 2)}
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                          {member.displayName || member.email.split('@')[0]}
                          {isMemberOwner && (
                            <span className="flex items-center gap-0.5 text-[10px] text-amber-400 bg-amber-400/10 px-1.5 py-0.2 rounded font-mono">
                              <Crown className="w-2.5 h-2.5" /> เจ้าของบอร์ด
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">{member.email}</div>
                      </div>
                    </div>

                    {isOwner && !isMemberOwner && (
                      <button
                        onClick={() => handleRemoveMember(member.email)}
                        className="text-slate-500 hover:text-rose-400 p-1.5 rounded-lg hover:bg-slate-700/60 transition"
                        title="ลบออกจากบอร์ด"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
