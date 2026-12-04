import { useState } from 'react';
import {
  CheckCircle2,
  Coffee,
  Hand,
  Laptop,
  Pencil,
  Search,
} from 'lucide-react';
import type { DeskStatus, RoomDesk } from '../shared/types';
import { AvatarWithFallback } from './AvatarWithFallback';

interface LiveAccountabilityRoomProps {
  desks: RoomDesk[];
  currentDeskId: string;
  isLoading: boolean;
  isConnected: boolean;
  onSendNudge: (toDeskId: string) => void;
  onOpenProfileModal: () => void;
}

type StatusFilter = 'All' | DeskStatus;

const FILTER_LABELS: Record<StatusFilter, string> = {
  All: 'Tất cả',
  'Deep Working': 'Đang tập trung',
  'On Break': 'Đang nghỉ',
  'Done for the day': 'Đã xong',
};

function formatMinutesCompact(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}p`;
  if (mins === 0) return `${hrs}g`;
  return `${hrs}g ${mins}p`;
}

function StatusDisplay({ status }: { status: DeskStatus }) {
  if (status === 'Deep Working') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400">
        <Laptop className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Đang tập trung</span>
      </span>
    );
  }
  if (status === 'On Break') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sage-600 dark:text-sage-400">
        <Coffee className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Đang nghỉ giải lao</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Đã xong việc hôm nay</span>
    </span>
  );
}

export function LiveAccountabilityRoom({
  desks,
  currentDeskId,
  isLoading,
  isConnected,
  onSendNudge,
  onOpenProfileModal,
}: LiveAccountabilityRoomProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [recentCheeredId, setRecentCheeredId] = useState<string | null>(null);

  const deepWorkingCount = desks.filter((d) => d.status === 'Deep Working').length;
  const onBreakCount = desks.filter((d) => d.status === 'On Break').length;

  const filteredDesks = desks.filter((desk) => {
    const matchesStatus = statusFilter === 'All' || desk.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      q === '' ||
      desk.name.toLowerCase().includes(q) ||
      desk.role.toLowerCase().includes(q) ||
      desk.currentTask.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const sortedDesks = [...filteredDesks].sort((a, b) => {
    if (a.id === currentDeskId) return -1;
    if (b.id === currentDeskId) return 1;
    if (a.isLiveConnection !== b.isLiveConnection) {
      return a.isLiveConnection ? -1 : 1;
    }
    return b.updatedAt - a.updatedAt;
  });

  const handleCheer = (deskId: string) => {
    onSendNudge(deskId);
    setRecentCheeredId(deskId);
    window.setTimeout(() => {
      setRecentCheeredId((prev) => (prev === deskId ? null : prev));
    }, 1800);
  };

  return (
    <section
      id="room"
      aria-label="Phòng đồng hành trực tuyến"
      className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Phòng đồng hành trực tuyến
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums">{desks.length} bàn đang mở</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{deepWorkingCount} đang tập trung</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{onBreakCount} đang nghỉ</span>
            <span aria-hidden="true">·</span>
            <span>{isConnected ? 'Đồng bộ thời gian thực' : 'Đang kết nối lại'}</span>
          </div>
        </div>

        <div className="relative w-full sm:w-56">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên hoặc công việc"
            aria-label="Tìm bàn làm việc"
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
          />
        </div>
      </div>

      {/* Filter Segmented Control */}
      <div className="mt-4 flex items-center overflow-x-auto">
        <div
          role="tablist"
          aria-label="Lọc bàn theo trạng thái"
          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80"
        >
          {(['All', 'Deep Working', 'On Break', 'Done for the day'] as StatusFilter[]).map(
            (tab) => {
              const active = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {FILTER_LABELS[tab]}
                </button>
              );
            }
          )}
        </div>
      </div>

      {/* Desk Grid */}
      {isLoading ? (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950/60"
            />
          ))}
        </div>
      ) : sortedDesks.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-slate-200 py-10 text-center dark:border-slate-800">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Không có bàn làm việc nào khớp với bộ lọc hiện tại.
          </p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('All');
              setSearchQuery('');
            }}
            className="mt-3 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            Hiện tất cả các bàn
          </button>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sortedDesks.map((desk) => {
            const isMe = desk.id === currentDeskId;
            const cheered = recentCheeredId === desk.id;

            return (
              <article
                key={desk.id}
                className={`flex flex-col justify-between rounded-xl border p-5 transition-colors ${
                  isMe
                    ? 'border-indigo-300 bg-indigo-50/40 dark:border-indigo-800/80 dark:bg-indigo-950/20'
                    : 'border-slate-200 bg-slate-50/40 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <AvatarWithFallback
                        src={desk.avatarUrl}
                        name={desk.name}
                        sizeClass="h-11 w-11"
                        roundedClass="rounded-lg"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="truncate font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {desk.name}
                          </h3>
                          {isMe && (
                            <span className="shrink-0 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                              (Bạn)
                            </span>
                          )}
                        </div>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {desk.role}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3.5">
                    <StatusDisplay status={desk.status} />
                    <p className="mt-2 line-clamp-2 text-sm leading-snug text-slate-700 dark:text-slate-300">
                      {desk.currentTask}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-3 dark:border-slate-800">
                  <div className="flex items-center gap-1.5 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    <span>{formatMinutesCompact(desk.focusMinutesToday)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{desk.sessionsCompletedToday} phiên</span>
                  </div>

                  {isMe ? (
                    <button
                      type="button"
                      onClick={onOpenProfileModal}
                      className="inline-flex h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-md px-2.5 text-xs font-medium text-indigo-600 transition-colors hover:bg-indigo-100/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-indigo-400 dark:hover:bg-indigo-950/60"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                      <span>Chỉnh sửa</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleCheer(desk.id)}
                      className="inline-flex h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-md px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                    >
                      <Hand className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{cheered ? 'Đã gửi' : 'Cổ vũ'}</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
