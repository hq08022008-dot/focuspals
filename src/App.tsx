import { useEffect, useState } from 'react';
import { Moon, Sun, UserCog, X } from 'lucide-react';
import type { SessionTask, TimerSettings } from './shared/types';
import { useFocusRoomSocket } from './hooks/useFocusRoomSocket';
import { PomodoroTimer } from './components/PomodoroTimer';
import { TaskChecklist } from './components/TaskChecklist';
import { LiveAccountabilityRoom } from './components/LiveAccountabilityRoom';
import { SidebarStatsLeaderboard } from './components/SidebarStatsLeaderboard';
import { ProfileModal } from './components/ProfileModal';

const TASKS_STORAGE_KEY = 'focuspals-session-tasks';
const SETTINGS_STORAGE_KEY = 'focuspals-timer-settings';
const THEME_STORAGE_KEY = 'focuspals-theme';

const DEFAULT_TASKS: SessionTask[] = [
  {
    id: 'task-1',
    title: 'Soạn thảo tài liệu kiến trúc sản phẩm',
    completed: false,
    estimatedPomodoros: 2,
    completedPomodoros: 0,
    createdAt: Date.now() - 1000 * 60 * 20,
  },
  {
    id: 'task-2',
    title: 'Rà soát góp ý pull request và các trường hợp biên',
    completed: false,
    estimatedPomodoros: 1,
    completedPomodoros: 0,
    createdAt: Date.now() - 1000 * 60 * 10,
  },
  {
    id: 'task-3',
    title: 'Sắp xếp hộp thư buổi sáng & ưu tiên sprint',
    completed: true,
    estimatedPomodoros: 1,
    completedPomodoros: 1,
    createdAt: Date.now() - 1000 * 60 * 45,
  },
];

const DEFAULT_TASK_TRANSLATIONS: Record<string, string> = {
  'Drafting product architecture notes': 'Soạn thảo tài liệu kiến trúc sản phẩm',
  'Review pull request feedback & edge cases':
    'Rà soát góp ý pull request và các trường hợp biên',
  'Triage morning inbox & sprint priorities':
    'Sắp xếp hộp thư buổi sáng & ưu tiên sprint',
};

const DEFAULT_SETTINGS: TimerSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  soundEnabled: true,
  autoStartBreaks: false,
};

function loadSavedTasks(): SessionTask[] {
  try {
    const raw = localStorage.getItem(TASKS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SessionTask[];
      if (Array.isArray(parsed)) {
        return parsed.map((task) => ({
          ...task,
          title: DEFAULT_TASK_TRANSLATIONS[task.title] ?? task.title,
        }));
      }
    }
  } catch {
    // Ignore storage error
  }
  return DEFAULT_TASKS;
}

function loadSavedSettings(): TimerSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TimerSettings>;
      return {
        focusMinutes: parsed.focusMinutes ?? 25,
        shortBreakMinutes: parsed.shortBreakMinutes ?? 5,
        longBreakMinutes: parsed.longBreakMinutes ?? 15,
        soundEnabled: parsed.soundEnabled ?? true,
        autoStartBreaks: parsed.autoStartBreaks ?? false,
      };
    }
  } catch {
    // Ignore storage error
  }
  return DEFAULT_SETTINGS;
}

export default function App() {
  const {
    profile,
    desks,
    globalFocusMinutesToday,
    globalSessionsToday,
    isLoading,
    isConnected,
    latestNudge,
    dismissNudge,
    updateMyDesk,
    completeFocusSession,
    sendNudge,
  } = useFocusRoomSocket();

  const [tasks, setTasks] = useState<SessionTask[]>(loadSavedTasks);
  const [settings, setSettings] = useState<TimerSettings>(loadSavedSettings);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  useEffect(() => {
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // Ignore storage error
    }
  }, [tasks]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage error
    }
  }, [settings]);

  useEffect(() => {
    if (!latestNudge) return;
    const timer = window.setTimeout(() => {
      dismissNudge();
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [latestNudge, dismissNudge]);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    if (nextDark) {
      document.documentElement.classList.add('dark');
      try {
        localStorage.setItem(THEME_STORAGE_KEY, 'dark');
      } catch {}
    } else {
      document.documentElement.classList.remove('dark');
      try {
        localStorage.setItem(THEME_STORAGE_KEY, 'light');
      } catch {}
    }
  };

  const handleAddTask = (title: string, estimatedPomodoros: number) => {
    const nextTask: SessionTask = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      completed: false,
      estimatedPomodoros,
      completedPomodoros: 0,
      createdAt: Date.now(),
    };
    setTasks((prev) => [nextTask, ...prev]);
  };

  const handleToggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
      )
    );
  };

  const handleDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== id));
  };

  const handleClearCompleted = () => {
    setTasks((prev) => prev.filter((task) => !task.completed));
  };

  const handleFocusSessionComplete = (minutesCompleted: number) => {
    completeFocusSession(minutesCompleted);
    setTasks((prev) =>
      prev.map((task) => {
        if (
          !task.completed &&
          task.title.toLowerCase() === profile.currentTask.trim().toLowerCase()
        ) {
          return { ...task, completedPomodoros: task.completedPomodoros + 1 };
        }
        return task;
      })
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Top Navigation Bar (3-zone contract) */}
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#timer"
            className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0 text-slate-900 dark:text-slate-50"
          >
            FocusPals
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Khu vực làm việc"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400"
          >
            <a
              href="#timer"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 hover:underline hover:underline-offset-4 dark:hover:text-slate-100"
            >
              Đồng hồ
            </a>
            <a
              href="#tasks"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 hover:underline hover:underline-offset-4 dark:hover:text-slate-100"
            >
              Công việc
            </a>
            <a
              href="#room"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 hover:underline hover:underline-offset-4 dark:hover:text-slate-100"
            >
              Phòng học
            </a>
            <a
              href="#leaderboard"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 hover:underline hover:underline-offset-4 dark:hover:text-slate-100"
            >
              Xếp hạng
            </a>
          </nav>

          {/* Zone 3: Primary action & theme toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              {isDark ? (
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{isDark ? 'Sáng' : 'Tối'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsProfileOpen(true)}
              className="inline-flex h-10 items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-indigo-600 px-4 text-xs font-medium text-white transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:bg-indigo-500 dark:text-slate-950 dark:hover:bg-indigo-400"
            >
              <UserCog className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bàn của bạn</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Dashboard Container */}
      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Primary Workspace (8 cols) */}
          <div className="space-y-6 lg:col-span-8">
            <PomodoroTimer
              settings={settings}
              onUpdateSettings={setSettings}
              currentTask={profile.currentTask}
              currentStatus={profile.status}
              onUpdateTask={(currentTask) => updateMyDesk({ currentTask })}
              onUpdateStatus={(status) => updateMyDesk({ status })}
              onFocusSessionComplete={handleFocusSessionComplete}
            />

            <TaskChecklist
              tasks={tasks}
              activeTaskTitle={profile.currentTask}
              onAddTask={handleAddTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
              onClearCompleted={handleClearCompleted}
              onSetActiveDeskTask={(currentTask) =>
                updateMyDesk({ currentTask, status: 'Deep Working' })
              }
            />

            <LiveAccountabilityRoom
              desks={desks}
              currentDeskId={profile.deskId}
              isLoading={isLoading}
              isConnected={isConnected}
              onSendNudge={sendNudge}
              onOpenProfileModal={() => setIsProfileOpen(true)}
            />
          </div>

          {/* Right Sidebar: Global Focus Stats & Leaderboard (4 cols) */}
          <div className="lg:col-span-4">
            <SidebarStatsLeaderboard
              desks={desks}
              currentDeskId={profile.deskId}
              globalFocusMinutesToday={globalFocusMinutesToday}
              globalSessionsToday={globalSessionsToday}
            />
          </div>
        </div>
      </main>

      {/* Live WebSocket Cheer Toast */}
      {latestNudge && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-4 z-40 flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          <span className="text-slate-800 dark:text-slate-100">
            <strong className="font-semibold">{latestNudge.fromName}</strong> vừa gửi lời cổ
            vũ đến <strong className="font-semibold">{latestNudge.toName}</strong>
          </span>
          <button
            type="button"
            onClick={dismissNudge}
            aria-label="Đóng thông báo"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Desk Profile Customization Modal */}
      <ProfileModal
        key={`${profile.name}-${profile.role}-${profile.avatarUrl}-${isProfileOpen}`}
        isOpen={isProfileOpen}
        profile={profile}
        onClose={() => setIsProfileOpen(false)}
        onSave={(updates) => updateMyDesk(updates)}
      />
    </div>
  );
}
