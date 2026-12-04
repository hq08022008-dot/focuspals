import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ClientWsMessage,
  DeskStatus,
  FocusRoomSnapshot,
  RoomDesk,
  RoomNudge,
  ServerWsMessage,
} from '../shared/types';

export const AVATAR_OPTIONS = [
  {
    label: 'Maya',
    url: '/src/assets/images/avatar_maya_lin_1796350622431.jpg',
  },
  {
    label: 'Liam',
    url: '/src/assets/images/avatar_liam_patel_1796350623220.jpg',
  },
  {
    label: 'Sofia',
    url: '/src/assets/images/avatar_sofia_chen_1796350623850.jpg',
  },
  {
    label: 'Marcus',
    url: '/src/assets/images/avatar_marcus_okafor_1796350623531.jpg',
  },
  {
    label: 'Elena',
    url: '/src/assets/images/avatar_elena_rostova_1796350624101.jpg',
  },
  {
    label: 'Noah',
    url: '/src/assets/images/avatar_noah_kim_1796350624106.jpg',
  },
];

export interface UserProfile {
  deskId: string;
  name: string;
  role: string;
  avatarUrl: string;
  status: DeskStatus;
  currentTask: string;
}

const PROFILE_STORAGE_KEY = 'focuspals-user-profile';

function generateDeskId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `user-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `user-${Math.random().toString(36).slice(2, 10)}`;
}

function loadInitialProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserProfile>;
      if (parsed.deskId && parsed.name) {
        const translatedRole =
          !parsed.role || parsed.role === 'Product Builder'
            ? 'Xây dựng sản phẩm'
            : parsed.role;
        const translatedTask =
          !parsed.currentTask ||
          parsed.currentTask === 'Drafting product architecture notes'
            ? 'Soạn thảo tài liệu kiến trúc sản phẩm'
            : parsed.currentTask === 'Planning focused work session'
            ? 'Lên kế hoạch phiên làm việc tập trung'
            : parsed.currentTask;

        return {
          deskId: parsed.deskId,
          name: parsed.name,
          role: translatedRole,
          avatarUrl: parsed.avatarUrl || AVATAR_OPTIONS[0].url,
          status: parsed.status || 'Deep Working',
          currentTask: translatedTask,
        };
      }
    }
  } catch {
    // Ignore storage errors
  }

  const initial: UserProfile = {
    deskId: generateDeskId(),
    name: 'Alex Rivera',
    role: 'Xây dựng sản phẩm',
    avatarUrl: AVATAR_OPTIONS[2].url,
    status: 'Deep Working',
    currentTask: 'Soạn thảo tài liệu kiến trúc sản phẩm',
  };

  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(initial));
  } catch {
    // Ignore storage errors
  }

  return initial;
}

export function useFocusRoomSocket() {
  const [profile, setProfile] = useState<UserProfile>(loadInitialProfile);
  const profileRef = useRef<UserProfile>(profile);
  profileRef.current = profile;

  const [snapshot, setSnapshot] = useState<FocusRoomSnapshot>({
    desks: [],
    globalFocusMinutesToday: 0,
    globalSessionsToday: 0,
    updatedAt: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [latestNudge, setLatestNudge] = useState<RoomNudge | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const pendingQueueRef = useRef<ClientWsMessage[]>([]);
  const reconnectTimerRef = useRef<number | null>(null);
  const reconnectAttemptRef = useRef(0);

  const sendMessage = useCallback((message: ClientWsMessage) => {
    const socket = wsRef.current;
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    } else {
      pendingQueueRef.current.push(message);
    }
  }, []);

  useEffect(() => {
    let isUnmounted = false;

    // Fetch initial snapshot over HTTP immediately for fast first paint
    fetch('/api/room')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: FocusRoomSnapshot | null) => {
        if (!isUnmounted && data) {
          setSnapshot(data);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!isUnmounted) setIsLoading(false);
      });

    function connect() {
      if (isUnmounted) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const socket = new WebSocket(wsUrl);
      wsRef.current = socket;

      socket.onopen = () => {
        if (isUnmounted) {
          socket.close();
          return;
        }
        reconnectAttemptRef.current = 0;
        setIsConnected(true);
        setIsLoading(false);

        const current = profileRef.current;
        const joinMessage: ClientWsMessage = {
          type: 'desk:join',
          payload: {
            deskId: current.deskId,
            name: current.name,
            role: current.role,
            avatarUrl: current.avatarUrl,
            status: current.status,
            currentTask: current.currentTask,
          },
        };
        socket.send(JSON.stringify(joinMessage));

        while (pendingQueueRef.current.length > 0) {
          const queued = pendingQueueRef.current.shift();
          if (queued) {
            socket.send(JSON.stringify(queued));
          }
        }
      };

      socket.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data as string) as ServerWsMessage;
          if (parsed.type === 'room:init' || parsed.type === 'room:sync') {
            setSnapshot(parsed.payload);
            setIsLoading(false);
          } else if (parsed.type === 'room:nudge') {
            setLatestNudge(parsed.payload);
          }
        } catch {
          // Ignore malformed message
        }
      };

      socket.onclose = () => {
        if (isUnmounted) return;
        setIsConnected(false);
        const attempt = reconnectAttemptRef.current;
        const delay = Math.min(8000, 1000 * Math.pow(1.5, attempt));
        reconnectAttemptRef.current += 1;
        reconnectTimerRef.current = window.setTimeout(connect, delay);
      };

      socket.onerror = () => {
        socket.close();
      };
    }

    connect();

    return () => {
      isUnmounted = true;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  const updateMyDesk = useCallback(
    (updates: Partial<Omit<UserProfile, 'deskId'>>) => {
      setProfile((prev) => {
        const next = { ...prev, ...updates };
        try {
          localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage error
        }
        sendMessage({
          type: 'desk:update',
          payload: {
            deskId: next.deskId,
            ...updates,
          },
        });
        return next;
      });
    },
    [sendMessage]
  );

  const completeFocusSession = useCallback(
    (minutesCompleted: number) => {
      sendMessage({
        type: 'session:complete',
        payload: {
          deskId: profileRef.current.deskId,
          minutesCompleted,
        },
      });
    },
    [sendMessage]
  );

  const sendNudge = useCallback(
    (toDeskId: string) => {
      sendMessage({
        type: 'desk:nudge',
        payload: {
          fromDeskId: profileRef.current.deskId,
          fromName: profileRef.current.name,
          toDeskId,
        },
      });
    },
    [sendMessage]
  );

  const myDesk: RoomDesk | undefined = snapshot.desks.find(
    (d) => d.id === profile.deskId
  );

  return {
    profile,
    myDesk,
    desks: snapshot.desks,
    globalFocusMinutesToday: snapshot.globalFocusMinutesToday,
    globalSessionsToday: snapshot.globalSessionsToday,
    isLoading,
    isConnected,
    latestNudge,
    dismissNudge: () => setLatestNudge(null),
    updateMyDesk,
    completeFocusSession,
    sendNudge,
  };
}
