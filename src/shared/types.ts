export type DeskStatus = 'Deep Working' | 'On Break' | 'Done for the day';

export type TimerMode = 'focus' | 'shortBreak' | 'longBreak';

export interface RoomDesk {
  id: string;
  name: string;
  role: string;
  avatarUrl: string;
  status: DeskStatus;
  currentTask: string;
  focusMinutesToday: number;
  weeklyFocusMinutes: number;
  sessionsCompletedToday: number;
  isLiveConnection: boolean;
  isCommunityMember?: boolean;
  updatedAt: number;
}

export interface SessionTask {
  id: string;
  title: string;
  completed: boolean;
  estimatedPomodoros: number;
  completedPomodoros: number;
  createdAt: number;
}

export interface RoomNudge {
  id: string;
  fromDeskId: string;
  fromName: string;
  toDeskId: string;
  toName: string;
  timestamp: number;
}

export interface FocusRoomSnapshot {
  desks: RoomDesk[];
  globalFocusMinutesToday: number;
  globalSessionsToday: number;
  updatedAt: number;
}

export interface TimerSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  soundEnabled: boolean;
  autoStartBreaks: boolean;
}

export type ClientWsMessage =
  | {
      type: 'desk:join';
      payload: {
        deskId: string;
        name: string;
        role: string;
        avatarUrl: string;
        status: DeskStatus;
        currentTask: string;
      };
    }
  | {
      type: 'desk:update';
      payload: {
        deskId: string;
        name?: string;
        role?: string;
        avatarUrl?: string;
        status?: DeskStatus;
        currentTask?: string;
      };
    }
  | {
      type: 'session:complete';
      payload: {
        deskId: string;
        minutesCompleted: number;
      };
    }
  | {
      type: 'desk:nudge';
      payload: {
        fromDeskId: string;
        fromName: string;
        toDeskId: string;
      };
    };

export type ServerWsMessage =
  | {
      type: 'room:init';
      payload: FocusRoomSnapshot;
    }
  | {
      type: 'room:sync';
      payload: FocusRoomSnapshot;
    }
  | {
      type: 'room:nudge';
      payload: RoomNudge;
    };
