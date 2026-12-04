import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Check,
  Coffee,
  Laptop,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { DeskStatus, TimerMode, TimerSettings } from '../shared/types';
import { playCompletionChime } from '../utils/sound';

interface PomodoroTimerProps {
  settings: TimerSettings;
  onUpdateSettings: (next: TimerSettings) => void;
  currentTask: string;
  currentStatus: DeskStatus;
  onUpdateTask: (task: string) => void;
  onUpdateStatus: (status: DeskStatus) => void;
  onFocusSessionComplete: (minutesCompleted: number) => void;
}

const MODE_LABELS: Record<TimerMode, string> = {
  focus: 'Tập trung sâu',
  shortBreak: 'Nghỉ ngắn',
  longBreak: 'Nghỉ dài',
};

const STATUS_OPTIONS: DeskStatus[] = [
  'Deep Working',
  'On Break',
  'Done for the day',
];

const STATUS_LABELS: Record<DeskStatus, string> = {
  'Deep Working': 'Đang tập trung',
  'On Break': 'Đang nghỉ',
  'Done for the day': 'Đã xong hôm nay',
};

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function PomodoroTimer({
  settings,
  onUpdateSettings,
  currentTask,
  currentStatus,
  onUpdateTask,
  onUpdateStatus,
  onFocusSessionComplete,
}: PomodoroTimerProps) {
  const [mode, setMode] = useState<TimerMode>('focus');
  const [isRunning, setIsRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(settings.focusMinutes * 60);
  const [showSettings, setShowSettings] = useState(false);
  const [taskDraft, setTaskDraft] = useState(currentTask);
  const [completionBanner, setCompletionBanner] = useState<string | null>(null);
  const [draftSettings, setDraftSettings] = useState<TimerSettings>(settings);

  const endTimestampRef = useRef<number | null>(null);
  const modeRef = useRef<TimerMode>(mode);
  modeRef.current = mode;

  useEffect(() => {
    setTaskDraft(currentTask);
  }, [currentTask]);

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  const totalModeSeconds =
    mode === 'focus'
      ? settings.focusMinutes * 60
      : mode === 'shortBreak'
      ? settings.shortBreakMinutes * 60
      : settings.longBreakMinutes * 60;

  useEffect(() => {
    if (!isRunning) {
      setSecondsLeft(totalModeSeconds);
    }
  }, [totalModeSeconds, isRunning]);

  const handleIntervalComplete = (completedMode: TimerMode) => {
    setIsRunning(false);
    endTimestampRef.current = null;

    if (settings.soundEnabled) {
      playCompletionChime(completedMode === 'focus' ? 'focus' : 'break');
    }

    if (completedMode === 'focus') {
      onFocusSessionComplete(settings.focusMinutes);
      onUpdateStatus('On Break');
      setCompletionBanner(
        `Hoàn thành phiên tập trung (+${settings.focusMinutes} phút đã ghi nhận). Đã đến giờ nghỉ ngơi.`
      );
      setMode('shortBreak');
      const nextBreakSecs = settings.shortBreakMinutes * 60;
      setSecondsLeft(nextBreakSecs);
      if (settings.autoStartBreaks) {
        endTimestampRef.current = Date.now() + nextBreakSecs * 1000;
        setIsRunning(true);
      }
    } else {
      onUpdateStatus('Deep Working');
      setCompletionBanner('Đã hết giờ nghỉ. Sẵn sàng cho phiên tập trung tiếp theo.');
      setMode('focus');
      setSecondsLeft(settings.focusMinutes * 60);
    }
  };

  useEffect(() => {
    if (!isRunning) {
      endTimestampRef.current = null;
      return;
    }

    if (endTimestampRef.current === null) {
      endTimestampRef.current = Date.now() + secondsLeft * 1000;
    }

    const intervalId = window.setInterval(() => {
      if (endTimestampRef.current === null) return;
      const remaining = Math.ceil((endTimestampRef.current - Date.now()) / 1000);
      if (remaining <= 0) {
        window.clearInterval(intervalId);
        handleIntervalComplete(modeRef.current);
      } else {
        setSecondsLeft(remaining);
      }
    }, 250);

    return () => window.clearInterval(intervalId);
  }, [isRunning]);

  useEffect(() => {
    if (isRunning) {
      document.title = `${formatClock(secondsLeft)} · ${MODE_LABELS[mode]} — FocusPals`;
    } else {
      document.title = 'FocusPals — Không gian Pomodoro & Đồng hành trực tuyến';
    }
  }, [isRunning, secondsLeft, mode]);

  const switchMode = (nextMode: TimerMode) => {
    setIsRunning(false);
    endTimestampRef.current = null;
    setCompletionBanner(null);
    setMode(nextMode);
    const nextSeconds =
      nextMode === 'focus'
        ? settings.focusMinutes * 60
        : nextMode === 'shortBreak'
        ? settings.shortBreakMinutes * 60
        : settings.longBreakMinutes * 60;
    setSecondsLeft(nextSeconds);

    if (nextMode === 'focus' && currentStatus === 'On Break') {
      onUpdateStatus('Deep Working');
    } else if (nextMode !== 'focus' && currentStatus === 'Deep Working') {
      onUpdateStatus('On Break');
    }
  };

  const toggleStartPause = () => {
    setCompletionBanner(null);
    if (!isRunning) {
      endTimestampRef.current = Date.now() + secondsLeft * 1000;
      setIsRunning(true);
      if (mode === 'focus' && currentStatus !== 'Deep Working') {
        onUpdateStatus('Deep Working');
      } else if (mode !== 'focus' && currentStatus !== 'On Break') {
        onUpdateStatus('On Break');
      }
    } else {
      setIsRunning(false);
      endTimestampRef.current = null;
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    endTimestampRef.current = null;
    setCompletionBanner(null);
    setSecondsLeft(totalModeSeconds);
  };

  const handleCompleteNow = () => {
    if (mode === 'focus') {
      const elapsedMinutes = Math.max(
        1,
        Math.round((totalModeSeconds - secondsLeft) / 60) || settings.focusMinutes
      );
      setIsRunning(false);
      endTimestampRef.current = null;
      if (settings.soundEnabled) {
        playCompletionChime('focus');
      }
      onFocusSessionComplete(elapsedMinutes);
      onUpdateStatus('On Break');
      setCompletionBanner(
        `Đã ghi nhận phiên (+${elapsedMinutes} phút). Chúc bạn nghỉ ngơi thư giãn.`
      );
      setMode('shortBreak');
      setSecondsLeft(settings.shortBreakMinutes * 60);
    } else {
      handleIntervalComplete(mode);
    }
  };

  const handleSaveTask = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = taskDraft.trim();
    if (trimmed) {
      onUpdateTask(trimmed);
    }
  };

  const handleApplySettings = (e: FormEvent) => {
    e.preventDefault();
    const clamped: TimerSettings = {
      focusMinutes: Math.max(1, Math.min(90, Number(draftSettings.focusMinutes) || 25)),
      shortBreakMinutes: Math.max(
        1,
        Math.min(30, Number(draftSettings.shortBreakMinutes) || 5)
      ),
      longBreakMinutes: Math.max(
        5,
        Math.min(60, Number(draftSettings.longBreakMinutes) || 15)
      ),
      soundEnabled: draftSettings.soundEnabled,
      autoStartBreaks: draftSettings.autoStartBreaks,
    };
    onUpdateSettings(clamped);
    setIsRunning(false);
    endTimestampRef.current = null;
    const nextSecs =
      mode === 'focus'
        ? clamped.focusMinutes * 60
        : mode === 'shortBreak'
        ? clamped.shortBreakMinutes * 60
        : clamped.longBreakMinutes * 60;
    setSecondsLeft(nextSecs);
    setShowSettings(false);
  };

  const progress =
    totalModeSeconds > 0
      ? Math.min(1, Math.max(0, (totalModeSeconds - secondsLeft) / totalModeSeconds))
      : 0;
  const radius = 88;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  const isFocusMode = mode === 'focus';
  const ringStrokeClass = isFocusMode
    ? 'stroke-indigo-600 dark:stroke-indigo-400'
    : 'stroke-sage-600 dark:stroke-sage-400';

  const primaryBtnClass = isFocusMode
    ? 'bg-indigo-600 hover:bg-indigo-700 text-white focus-visible:ring-indigo-500 dark:bg-indigo-500 dark:hover:bg-indigo-400 dark:text-slate-950'
    : 'bg-sage-600 hover:bg-sage-700 text-white focus-visible:ring-sage-500 dark:bg-sage-500 dark:hover:bg-sage-400 dark:text-slate-950';

  const projectedEnd = new Date(Date.now() + secondsLeft * 1000).toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <section
      id="timer"
      aria-label="Đồng hồ tập trung Pomodoro"
      className="rounded-xl border border-slate-200 bg-white p-6 transition-colors sm:p-8 dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Mode Switcher & Settings Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Chế độ đồng hồ"
          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80"
        >
          {(['focus', 'shortBreak', 'longBreak'] as TimerMode[]).map((item) => {
            const active = mode === item;
            return (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => switchMode(item)}
                className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {MODE_LABELS[item]}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })
            }
            aria-label={
              settings.soundEnabled ? 'Tắt âm báo hoàn thành' : 'Bật âm báo hoàn thành'
            }
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            {settings.soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{settings.soundEnabled ? 'Bật âm báo' : 'Đã tắt tiếng'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSettings((prev) => !prev)}
            aria-expanded={showSettings}
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Thời lượng</span>
          </button>
        </div>
      </div>

      {/* Expandable Duration Settings */}
      {showSettings && (
        <form
          onSubmit={handleApplySettings}
          className="mt-5 rounded-lg border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/60"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Tập trung (phút)
              </span>
              <input
                type="number"
                min={1}
                max={90}
                value={draftSettings.focusMinutes}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    focusMinutes: Number(e.target.value),
                  })
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Nghỉ ngắn (phút)
              </span>
              <input
                type="number"
                min={1}
                max={30}
                value={draftSettings.shortBreakMinutes}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    shortBreakMinutes: Number(e.target.value),
                  })
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Nghỉ dài (phút)
              </span>
              <input
                type="number"
                min={5}
                max={60}
                value={draftSettings.longBreakMinutes}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    longBreakMinutes: Number(e.target.value),
                  })
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </label>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={draftSettings.autoStartBreaks}
                  onChange={(e) =>
                    setDraftSettings({
                      ...draftSettings,
                      autoStartBreaks: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-900"
                />
                <span>Tự động bắt đầu nghỉ sau phiên tập trung</span>
              </label>

              <button
                type="button"
                onClick={() => playCompletionChime('focus')}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
              >
                Nghe thử âm báo
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDraftSettings(settings);
                  setShowSettings(false);
                }}
                className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
              >
                Áp dụng
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Main Countdown Dial & Controls */}
      <div className="mt-6 flex flex-col items-center gap-8 md:flex-row md:justify-between">
        <div className="relative flex h-52 w-52 shrink-0 items-center justify-center">
          <svg
            className="h-full w-full -rotate-90"
            viewBox="0 0 200 200"
            aria-hidden="true"
          >
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              strokeWidth="8"
              className="stroke-slate-100 dark:stroke-slate-800"
            />
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className={`${ringStrokeClass} transition-[stroke-dashoffset] duration-300 ease-out`}
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {MODE_LABELS[mode]}
            </span>
            <span className="mt-1 font-mono text-4xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
              {formatClock(secondsLeft)}
            </span>
            <span className="mt-1.5 text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {isRunning ? `Xong lúc ${projectedEnd}` : 'Sẵn sàng'}
            </span>
          </div>
        </div>

        <div className="flex flex-1 flex-col items-center text-center md:items-start md:text-left">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
            {isFocusMode
              ? 'Giữ vững nhịp độ cùng mọi người'
              : 'Thư giãn và nạp lại năng lượng'}
          </h1>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {isFocusMode
              ? 'Nhiệm vụ và trạng thái của bạn được đồng bộ trực tiếp với cả phòng. Hoàn thành một phiên để ghi nhận phút tập trung lên bảng xếp hạng.'
              : 'Hãy đứng dậy vươn vai hoặc uống chút nước trước khi bắt đầu phiên làm việc sâu tiếp theo.'}
          </p>

          {completionBanner && (
            <div
              role="status"
              className="mt-4 flex items-center gap-2 text-sm font-medium text-sage-700 dark:text-sage-300"
            >
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{completionBanner}</span>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 md:justify-start">
            <button
              type="button"
              onClick={toggleStartPause}
              className={`inline-flex h-11 items-center gap-2 whitespace-nowrap shrink-0 rounded-lg px-6 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${primaryBtnClass}`}
            >
              {isRunning ? (
                <>
                  <Pause className="h-4 w-4" aria-hidden="true" />
                  <span>Tạm dừng</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>{secondsLeft < totalModeSeconds ? 'Tiếp tục' : 'Bắt đầu'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-11 items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Đặt lại</span>
            </button>

            <button
              type="button"
              onClick={handleCompleteNow}
              className="inline-flex h-11 items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>{isFocusMode ? 'Ghi nhận & Xong' : 'Kết thúc nghỉ'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Hairline Divider into Your Live Desk Intent */}
      <div className="mt-8 border-t border-slate-200/80 pt-6 dark:border-slate-800">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <form onSubmit={handleSaveTask} className="flex-1">
            <label
              htmlFor="active-desk-task"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400"
            >
              Nhiệm vụ hiển thị trên bàn
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                id="active-desk-task"
                type="text"
                maxLength={120}
                value={taskDraft}
                onChange={(e) => setTaskDraft(e.target.value)}
                onBlur={() => {
                  const trimmed = taskDraft.trim();
                  if (trimmed && trimmed !== currentTask) {
                    onUpdateTask(trimmed);
                  }
                }}
                placeholder="Bạn đang tập trung làm việc gì?"
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
              />
              <button
                type="submit"
                disabled={taskDraft.trim() === '' || taskDraft.trim() === currentTask}
                className="inline-flex h-10 shrink-0 items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Cập nhật
              </button>
            </div>
          </form>

          <div>
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
              Trạng thái phòng
            </span>
            <div
              role="group"
              aria-label="Trạng thái phòng"
              className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80"
            >
              {STATUS_OPTIONS.map((statusOption) => {
                const isSelected = currentStatus === statusOption;
                return (
                  <button
                    key={statusOption}
                    type="button"
                    onClick={() => onUpdateStatus(statusOption)}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      isSelected
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {statusOption === 'Deep Working' && (
                      <Laptop className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                    )}
                    {statusOption === 'On Break' && (
                      <Coffee className="h-3.5 w-3.5 text-sage-600 dark:text-sage-400" aria-hidden="true" />
                    )}
                    {statusOption === 'Done for the day' && (
                      <Check className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                    )}
                    <span>{STATUS_LABELS[statusOption]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
