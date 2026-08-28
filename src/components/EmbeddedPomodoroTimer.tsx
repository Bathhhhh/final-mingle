import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Pause, RotateCcw, Coffee, Zap, Bell, CheckCircle2, ChevronDown, Award } from 'lucide-react';
import { Task, TaskTimer } from '../types';
import { playTimerCompletionSound, playTickSound, formatTime } from '../lib/sound';
import confetti from 'canvas-confetti';

interface EmbeddedPomodoroTimerProps {
  task: Task;
  onUpdateTimer: (updatedTimer: TaskTimer, completedPomodoro?: boolean) => void;
  currentUserUid?: string;
  currentUserName?: string;
}

export const EmbeddedPomodoroTimer: React.FC<EmbeddedPomodoroTimerProps> = ({
  task,
  onUpdateTimer,
  currentUserUid,
  currentUserName,
}) => {
  const timer = task.timer;
  const [localSeconds, setLocalSeconds] = useState(timer.remainingSeconds ?? 25 * 60);
  const [isRunning, setIsRunning] = useState(timer.isRunning ?? false);
  const [showSettings, setShowSettings] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Sync state when props change
  useEffect(() => {
    setLocalSeconds(timer.remainingSeconds ?? 25 * 60);
    setIsRunning(timer.isRunning ?? false);
  }, [timer.remainingSeconds, timer.isRunning]);

  // Timer Tick Loop
  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setLocalSeconds((prev) => {
          if (prev <= 1) {
            // Timer Finished!
            clearInterval(intervalRef.current!);
            setIsRunning(false);
            playTimerCompletionSound();

            if (timer.mode === 'pomodoro') {
              try {
                confetti({
                  particleCount: 50,
                  spread: 60,
                  origin: { y: 0.7 },
                });
              } catch (e) {}
            }

            const isPomo = timer.mode === 'pomodoro';
            const nextMode = isPomo ? 'shortBreak' : 'pomodoro';
            const nextDuration = nextMode === 'shortBreak' ? 5 : 25;

            const updated: TaskTimer = {
              ...timer,
              remainingSeconds: nextDuration * 60,
              durationMinutes: nextDuration,
              mode: nextMode,
              isRunning: false,
              activeUserId: undefined,
              activeUserName: undefined,
              totalTimeSpentSeconds: (timer.totalTimeSpentSeconds || 0) + (timer.durationMinutes * 60),
              pomodorosCompleted: isPomo ? (timer.pomodorosCompleted || 0) + 1 : (timer.pomodorosCompleted || 0),
            };

            onUpdateTimer(updated, isPomo);
            return nextDuration * 60;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, timer, onUpdateTimer]);

  const handleTogglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextRunning = !isRunning;
    setIsRunning(nextRunning);

    const updated: TaskTimer = {
      ...timer,
      remainingSeconds: localSeconds,
      isRunning: nextRunning,
      activeUserId: nextRunning ? currentUserUid : undefined,
      activeUserName: nextRunning ? currentUserName : undefined,
      lastStartedAt: nextRunning ? Date.now() : timer.lastStartedAt,
    };
    onUpdateTimer(updated);
  };

  const handleReset = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsRunning(false);
    const defaultSec = (timer.durationMinutes || 25) * 60;
    setLocalSeconds(defaultSec);

    const updated: TaskTimer = {
      ...timer,
      remainingSeconds: defaultSec,
      isRunning: false,
      activeUserId: undefined,
      activeUserName: undefined,
    };
    onUpdateTimer(updated);
  };

  const handleSelectMode = (mode: 'pomodoro' | 'shortBreak' | 'longBreak', minutes: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setIsRunning(false);
    setLocalSeconds(minutes * 60);

    const updated: TaskTimer = {
      ...timer,
      mode,
      durationMinutes: minutes,
      remainingSeconds: minutes * 60,
      isRunning: false,
      activeUserId: undefined,
      activeUserName: undefined,
    };
    onUpdateTimer(updated);
    setShowSettings(false);
  };

  const progressPercent = Math.max(
    0,
    Math.min(100, (1 - localSeconds / ((timer.durationMinutes || 25) * 60)) * 100)
  );

  const getModeColor = () => {
    switch (timer.mode) {
      case 'shortBreak':
        return 'from-emerald-500/20 to-teal-500/20 border-emerald-500/40 text-emerald-400';
      case 'longBreak':
        return 'from-cyan-500/20 to-blue-500/20 border-cyan-500/40 text-cyan-400';
      default:
        return 'from-rose-500/20 to-amber-500/20 border-rose-500/40 text-rose-400';
    }
  };

  const getProgressColor = () => {
    switch (timer.mode) {
      case 'shortBreak':
        return 'bg-emerald-500';
      case 'longBreak':
        return 'bg-cyan-500';
      default:
        return 'bg-rose-500';
    }
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`mt-3 p-3 rounded-xl border bg-gradient-to-br ${getModeColor()} transition-all shadow-inner`}
    >
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5">
          {timer.mode === 'pomodoro' ? (
            <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-rose-400">
              <Zap className="w-3.5 h-3.5 fill-rose-500 text-rose-400" />
              Focus Mode ({timer.durationMinutes}m)
            </span>
          ) : (
            <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              <Coffee className="w-3.5 h-3.5 text-emerald-400" />
              {timer.mode === 'shortBreak' ? 'Short Break' : 'Long Break'} ({timer.durationMinutes}m)
            </span>
          )}
        </div>

        {/* Pomodoro Completed Badges */}
        <div className="flex items-center gap-1">
          <div className="flex items-center gap-0.5" title={`สำเร็จแล้ว ${timer.pomodorosCompleted || 0} รอบ Pomodoro`}>
            {Array.from({ length: Math.min(timer.targetPomodoros || 4, 4) }).map((_, idx) => (
              <div
                key={idx}
                className={`w-2.5 h-2.5 rounded-full border transition-all ${
                  idx < (timer.pomodorosCompleted || 0)
                    ? 'bg-rose-500 border-rose-400 shadow-sm shadow-rose-500/50 scale-110'
                    : 'bg-slate-800 border-slate-600'
                }`}
              />
            ))}
          </div>
          <span className="text-[11px] font-mono text-slate-300 ml-1">
            {timer.pomodorosCompleted || 0}/{timer.targetPomodoros || 4}
          </span>
        </div>
      </div>

      {/* Timer Display & Main Controls */}
      <div className="flex items-center justify-between gap-3 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80">
        <div className="flex items-baseline gap-1.5">
          <span className="font-mono text-2xl font-black tracking-wider text-slate-100 drop-shadow">
            {formatTime(localSeconds)}
          </span>
          {isRunning && (
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
          )}
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleTogglePlay}
            className={`p-2 rounded-lg font-bold text-white shadow transition-all cursor-pointer ${
              isRunning
                ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-600/30'
                : timer.mode === 'pomodoro'
                ? 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/30'
                : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/30'
            }`}
            title={isRunning ? 'หยุดชั่วคราว' : 'เริ่มจับเวลา Pomodoro'}
          >
            {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white" />}
          </button>

          <button
            onClick={handleReset}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer border border-slate-700/50"
            title="รีเซ็ตเวลา"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <div className="relative">
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition cursor-pointer border border-slate-700/50 text-xs"
              title="เปลี่ยนโหมด"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {showSettings && (
              <div className="absolute right-0 top-full mt-1.5 w-36 bg-slate-900 border border-slate-700 rounded-xl shadow-xl z-20 py-1 text-xs">
                <button
                  onClick={(e) => handleSelectMode('pomodoro', 25, e)}
                  className="w-full text-left px-3 py-1.5 hover:bg-rose-500/20 text-rose-300 flex items-center justify-between"
                >
                  <span>Focus 25m</span>
                  <Zap className="w-3 h-3" />
                </button>
                <button
                  onClick={(e) => handleSelectMode('shortBreak', 5, e)}
                  className="w-full text-left px-3 py-1.5 hover:bg-emerald-500/20 text-emerald-300 flex items-center justify-between"
                >
                  <span>Break 5m</span>
                  <Coffee className="w-3 h-3" />
                </button>
                <button
                  onClick={(e) => handleSelectMode('longBreak', 15, e)}
                  className="w-full text-left px-3 py-1.5 hover:bg-cyan-500/20 text-cyan-300 flex items-center justify-between"
                >
                  <span>Long 15m</span>
                  <Coffee className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-800/80 h-1.5 rounded-full overflow-hidden mt-2">
        <motion.div
          className={`h-full ${getProgressColor()} transition-all duration-300`}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Active User Indicator */}
      {isRunning && timer.activeUserName && (
        <div className="mt-1.5 text-[10px] text-slate-400 flex items-center gap-1 font-mono">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          กำลังจับเวลาโดย: <span className="text-slate-200 font-semibold">{timer.activeUserName}</span>
        </div>
      )}
    </div>
  );
};
