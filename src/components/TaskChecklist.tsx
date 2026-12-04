import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Check, Plus, Trash2 } from 'lucide-react';
import type { SessionTask } from '../shared/types';

interface TaskChecklistProps {
  tasks: SessionTask[];
  activeTaskTitle: string;
  onAddTask: (title: string, estimatedPomodoros: number) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onClearCompleted: () => void;
  onSetActiveDeskTask: (title: string) => void;
}

type TaskFilter = 'all' | 'active' | 'completed';

const FILTER_LABELS: Record<TaskFilter, string> = {
  all: 'Tất cả',
  active: 'Đang làm',
  completed: 'Đã xong',
};

export function TaskChecklist({
  tasks,
  activeTaskTitle,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onClearCompleted,
  onSetActiveDeskTask,
}: TaskChecklistProps) {
  const [newTitle, setNewTitle] = useState('');
  const [estimatedPomodoros, setEstimatedPomodoros] = useState(2);
  const [filter, setFilter] = useState<TaskFilter>('all');

  const completedCount = tasks.filter((t) => t.completed).length;

  const filteredTasks = tasks.filter((task) => {
    if (filter === 'active') return !task.completed;
    if (filter === 'completed') return task.completed;
    return true;
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    onAddTask(trimmed, estimatedPomodoros);
    setNewTitle('');
  };

  return (
    <section
      id="tasks"
      aria-label="Quản lý công việc phiên"
      className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Danh sách công việc
          </h2>
          <p className="mt-0.5 text-xs tabular-nums text-slate-500 dark:text-slate-400">
            Đã hoàn thành {completedCount} / {tasks.length} đầu việc
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Lọc công việc"
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80"
          >
            {(['all', 'active', 'completed'] as TaskFilter[]).map((tab) => {
              const active = filter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {FILTER_LABELS[tab]}
                </button>
              );
            })}
          </div>

          {completedCount > 0 && (
            <button
              type="button"
              onClick={onClearCompleted}
              className="whitespace-nowrap shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              Xóa việc đã xong
            </button>
          )}
        </div>
      </div>

      {/* Add Task Form */}
      <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={newTitle}
          maxLength={120}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Thêm đầu việc cần tập trung trong phiên này..."
          aria-label="Công việc mới"
          className="h-10 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
        />

        <div className="flex items-center gap-2">
          <label className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300">
            <span className="whitespace-nowrap">Số phiên</span>
            <select
              value={estimatedPomodoros}
              onChange={(e) => setEstimatedPomodoros(Number(e.target.value))}
              aria-label="Số phiên Pomodoro dự kiến"
              className="bg-transparent font-mono font-medium tabular-nums text-slate-900 focus:outline-none dark:text-slate-100"
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n} className="bg-white dark:bg-slate-900">
                  {n}
                </option>
              ))}
            </select>
          </label>

          <button
            type="submit"
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-4 text-xs font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Thêm việc</span>
          </button>
        </div>
      </form>

      {/* Checklist Items */}
      <div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800/80">
        {filteredTasks.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {tasks.length === 0
                ? 'Chưa có công việc nào. Hãy thêm mục tiêu đầu tiên ở trên để giữ nhịp tập trung.'
                : 'Không có công việc nào khớp với bộ lọc hiện tại.'}
            </p>
            {filter !== 'all' && tasks.length > 0 && (
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="mt-2 text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
              >
                Hiện tất cả công việc
              </button>
            )}
          </div>
        ) : (
          filteredTasks.map((task) => {
            const isCurrentDeskTask =
              !task.completed &&
              task.title.toLowerCase() === activeTaskTitle.trim().toLowerCase();

            return (
              <div
                key={task.id}
                className="group flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={task.completed}
                    aria-label={`Đánh dấu "${task.title}" là ${
                      task.completed ? 'chưa hoàn thành' : 'đã hoàn thành'
                    }`}
                    onClick={() => onToggleTask(task.id)}
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      task.completed
                        ? 'border-sage-600 bg-sage-600 text-white dark:border-sage-500 dark:bg-sage-500 dark:text-slate-950'
                        : 'border-slate-300 bg-white hover:border-indigo-500 dark:border-slate-600 dark:bg-slate-950 dark:hover:border-indigo-400'
                    }`}
                  >
                    {task.completed && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm leading-snug ${
                        task.completed
                          ? 'text-slate-400 line-through dark:text-slate-500'
                          : 'font-medium text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {task.title}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="tabular-nums">
                        {task.completedPomodoros}/{task.estimatedPomodoros} phiên
                      </span>
                      {isCurrentDeskTask && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-indigo-600 dark:text-indigo-400">
                            Đang hiển thị trên bàn
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {!task.completed && !isCurrentDeskTask && (
                    <button
                      type="button"
                      onClick={() => onSetActiveDeskTask(task.title)}
                      title="Đưa lên bàn làm việc"
                      className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-md px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-indigo-50 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-slate-400 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300"
                    >
                      <span>Tập trung</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    aria-label={`Xóa công việc "${task.title}"`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
