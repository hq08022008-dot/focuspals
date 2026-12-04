import { useState } from 'react';
import { Award, Clock, Flame } from 'lucide-react';
import type { RoomDesk } from '../shared/types';
import { AvatarWithFallback } from './AvatarWithFallback';

interface SidebarStatsLeaderboardProps {
  desks: RoomDesk[];
  currentDeskId: string;
  globalFocusMinutesToday: number;
  globalSessionsToday: number;
}

type LeaderboardRange = 'week' | 'today';

function formatHoursDecimal(minutes: number): string {
  const hours = minutes / 60;
  return hours.toFixed(1);
}

function formatDurationReadable(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}p`;
  return `${hrs}g ${String(mins).padStart(2, '0')}p`;
}

export function SidebarStatsLeaderboard({
  desks,
  currentDeskId,
  globalFocusMinutesToday,
  globalSessionsToday,
}: SidebarStatsLeaderboardProps) {
  const [range, setRange] = useState<LeaderboardRange>('week');

  const myDesk = desks.find((d) => d.id === currentDeskId);
  const myMinutesToday = myDesk?.focusMinutesToday ?? 0;

  const deepWorkingCount = desks.filter((d) => d.status === 'Deep Working').length;
  const onBreakCount = desks.filter((d) => d.status === 'On Break').length;
  const doneCount = desks.filter((d) => d.status === 'Done for the day').length;
  const totalDesks = Math.max(1, desks.length);

  const rankedDesks = [...desks].sort((a, b) => {
    const aVal = range === 'week' ? a.weeklyFocusMinutes : a.focusMinutesToday;
    const bVal = range === 'week' ? b.weeklyFocusMinutes : b.focusMinutesToday;
    return bVal - aVal;
  });

  const topMinutes = Math.max(
    1,
    rankedDesks[0]
      ? range === 'week'
        ? rankedDesks[0].weeklyFocusMinutes
        : rankedDesks[0].focusMinutesToday
      : 1
  );

  const myRank = rankedDesks.findIndex((d) => d.id === currentDeskId) + 1;

  return (
    <aside className="space-y-6" aria-label="Thống kê tập trung và bảng xếp hạng">
      {/* Global Focus Stats Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Tập trung hôm nay
          </h2>
          <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
        </div>

        <div className="mt-4">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-4xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
              {formatHoursDecimal(globalFocusMinutesToday)}
            </span>
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              giờ tích lũy toàn phòng
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 divide-x divide-slate-200 border-t border-slate-200/80 pt-4 dark:divide-slate-800 dark:border-slate-800">
          <div className="pr-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Phiên toàn phòng</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {globalSessionsToday}
            </p>
          </div>
          <div className="pl-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Thời gian của bạn</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
              {formatDurationReadable(myMinutesToday)}
            </p>
          </div>
        </div>

        {/* Room Activity Breakdown Bar */}
        <div className="mt-5 border-t border-slate-200/80 pt-4 dark:border-slate-800">
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              style={{ width: `${(deepWorkingCount / totalDesks) * 100}%` }}
              className="bg-indigo-600 transition-all duration-300 dark:bg-indigo-400"
            />
            <div
              style={{ width: `${(onBreakCount / totalDesks) * 100}%` }}
              className="bg-sage-500 transition-all duration-300 dark:bg-sage-400"
            />
            <div
              style={{ width: `${(doneCount / totalDesks) * 100}%` }}
              className="bg-slate-300 transition-all duration-300 dark:bg-slate-600"
            />
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums">Tập trung {deepWorkingCount}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Nghỉ {onBreakCount}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Xong {doneCount}</span>
          </div>
        </div>
      </section>

      {/* Weekly Leaderboard Card */}
      <section
        id="leaderboard"
        className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              Bảng xếp hạng
            </h2>
            <p className="mt-0.5 text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {myRank > 0
                ? `Hạng của bạn: #${myRank} / ${rankedDesks.length}`
                : 'Thứ hạng hiện tại'}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Khung thời gian xếp hạng"
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80"
          >
            <button
              type="button"
              role="tab"
              aria-selected={range === 'week'}
              onClick={() => setRange('week')}
              className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                range === 'week'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Tuần này
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={range === 'today'}
              onClick={() => setRange('today')}
              className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                range === 'today'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Hôm nay
            </button>
          </div>
        </div>

        <div className="mt-5 space-y-2.5">
          {rankedDesks.map((desk, index) => {
            const rank = index + 1;
            const isMe = desk.id === currentDeskId;
            const minutes =
              range === 'week' ? desk.weeklyFocusMinutes : desk.focusMinutesToday;
            const barWidth = Math.max(4, Math.round((minutes / topMinutes) * 100));

            return (
              <div
                key={desk.id}
                className={`rounded-lg px-3 py-2.5 transition-colors ${
                  isMe
                    ? 'bg-indigo-50/80 ring-1 ring-indigo-200/80 dark:bg-indigo-950/40 dark:ring-indigo-800/70'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`w-5 shrink-0 font-mono text-xs font-semibold tabular-nums ${
                        rank === 1
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : rank <= 3
                          ? 'text-sage-600 dark:text-sage-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {rank}
                    </span>

                    <AvatarWithFallback
                      src={desk.avatarUrl}
                      name={desk.name}
                      sizeClass="h-8 w-8"
                      roundedClass="rounded-md"
                    />

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {desk.name}
                        </span>
                        {rank === 1 && (
                          <Award
                            className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400"
                            aria-label="Dẫn đầu tuần"
                          />
                        )}
                      </div>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {desk.sessionsCompletedToday} phiên hôm nay · {desk.role}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <span className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {formatHoursDecimal(minutes)}g
                    </span>
                  </div>
                </div>

                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    style={{ width: `${barWidth}%` }}
                    className={`h-full rounded-full transition-all duration-300 ${
                      isMe
                        ? 'bg-indigo-600 dark:bg-indigo-400'
                        : rank === 1
                        ? 'bg-sage-600 dark:bg-sage-400'
                        : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-center gap-2 border-t border-slate-200/80 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <Flame className="h-3.5 w-3.5 shrink-0 text-sage-600 dark:text-sage-400" aria-hidden="true" />
          <span>Hoàn thành các phiên Pomodoro để tích lũy giờ tập trung hằng tuần.</span>
        </div>
      </section>
    </aside>
  );
}
