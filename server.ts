import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import type {
  ClientWsMessage,
  DeskStatus,
  FocusRoomSnapshot,
  RoomDesk,
  RoomNudge,
  ServerWsMessage,
} from './src/shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const STATE_FILE = path.join(__dirname, '.focuspals-room-state-vi.json');

const SEED_DESKS: RoomDesk[] = [
  {
    id: 'peer-maya-lin',
    name: 'Maya Lin',
    role: 'Thiết kế sản phẩm',
    avatarUrl: '/src/assets/images/avatar_maya_lin_1796350622431.jpg',
    status: 'Deep Working',
    currentTask: 'Tinh chỉnh hệ thống chữ và khoảng cách cho luồng giới thiệu',
    focusMinutesToday: 175,
    weeklyFocusMinutes: 1420,
    sessionsCompletedToday: 7,
    isLiveConnection: false,
    isCommunityMember: true,
    updatedAt: Date.now() - 1000 * 60 * 8,
  },
  {
    id: 'peer-liam-patel',
    name: 'Liam Patel',
    role: 'Kỹ sư hệ thống',
    avatarUrl: '/src/assets/images/avatar_liam_patel_1796350623220.jpg',
    status: 'Deep Working',
    currentTask: 'Viết kiểm thử tự động đồng bộ lại trạng thái WebSocket',
    focusMinutesToday: 200,
    weeklyFocusMinutes: 1610,
    sessionsCompletedToday: 8,
    isLiveConnection: false,
    isCommunityMember: true,
    updatedAt: Date.now() - 1000 * 60 * 4,
  },
  {
    id: 'peer-sofia-chen',
    name: 'Sofia Alvarez',
    role: 'Nghiên cứu nội dung',
    avatarUrl: '/src/assets/images/avatar_sofia_chen_1796350623850.jpg',
    status: 'On Break',
    currentTask: 'Tổng hợp ghi chú phỏng vấn người dùng quý 4',
    focusMinutesToday: 125,
    weeklyFocusMinutes: 1185,
    sessionsCompletedToday: 5,
    isLiveConnection: false,
    isCommunityMember: true,
    updatedAt: Date.now() - 1000 * 60 * 12,
  },
  {
    id: 'peer-marcus-okafor',
    name: 'Marcus Okafor',
    role: 'Kiến trúc sư giải pháp',
    avatarUrl: '/src/assets/images/avatar_marcus_okafor_1796350623531.jpg',
    status: 'Deep Working',
    currentTask: 'Rà soát đặc tả đồng bộ bộ nhớ đệm phân tán',
    focusMinutesToday: 150,
    weeklyFocusMinutes: 1310,
    sessionsCompletedToday: 6,
    isLiveConnection: false,
    isCommunityMember: true,
    updatedAt: Date.now() - 1000 * 60 * 2,
  },
  {
    id: 'peer-elena-rostova',
    name: 'Elena Rostova',
    role: 'Khoa học dữ liệu',
    avatarUrl: '/src/assets/images/avatar_elena_rostova_1796350624101.jpg',
    status: 'Done for the day',
    currentTask: 'Hoàn tất báo cáo phân tích tỷ lệ giữ chân theo tuần',
    focusMinutesToday: 225,
    weeklyFocusMinutes: 1745,
    sessionsCompletedToday: 9,
    isLiveConnection: false,
    isCommunityMember: true,
    updatedAt: Date.now() - 1000 * 60 * 25,
  },
  {
    id: 'peer-noah-kim',
    name: 'Noah Kim',
    role: 'Nghiên cứu trải nghiệm UX',
    avatarUrl: '/src/assets/images/avatar_noah_kim_1796350624106.jpg',
    status: 'On Break',
    currentTask: 'Chuẩn bị kịch bản kiểm thử luồng thanh toán mới',
    focusMinutesToday: 100,
    weeklyFocusMinutes: 940,
    sessionsCompletedToday: 4,
    isLiveConnection: false,
    isCommunityMember: true,
    updatedAt: Date.now() - 1000 * 60 * 15,
  },
];

interface PersistedState {
  desks: Record<string, RoomDesk>;
  globalFocusMinutesToday: number;
  globalSessionsToday: number;
}

function createInitialState(): PersistedState {
  const desksMap: Record<string, RoomDesk> = {};
  let totalMins = 0;
  let totalSessions = 0;
  for (const desk of SEED_DESKS) {
    desksMap[desk.id] = { ...desk };
    totalMins += desk.focusMinutesToday;
    totalSessions += desk.sessionsCompletedToday;
  }
  return {
    desks: desksMap,
    globalFocusMinutesToday: totalMins,
    globalSessionsToday: totalSessions,
  };
}

function loadState(): PersistedState {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed && typeof parsed.desks === 'object' && parsed.desks !== null) {
        for (const id of Object.keys(parsed.desks)) {
          parsed.desks[id].isLiveConnection = false;
        }
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not load saved room state, starting fresh:', err);
  }
  return createInitialState();
}

const roomState: PersistedState = loadState();
let saveTimeout: NodeJS.Timeout | null = null;

function scheduleSave(): void {
  if (saveTimeout) return;
  saveTimeout = setTimeout(() => {
    saveTimeout = null;
    try {
      fs.writeFileSync(STATE_FILE, JSON.stringify(roomState, null, 2), 'utf-8');
    } catch (err) {
      console.warn('Failed to persist room state:', err);
    }
  }, 500);
}

function isValidStatus(status: unknown): status is DeskStatus {
  return (
    status === 'Deep Working' ||
    status === 'On Break' ||
    status === 'Done for the day'
  );
}

function sanitizeText(value: unknown, fallback: string, maxLength: number): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim().slice(0, maxLength);
  return trimmed.length > 0 ? trimmed : fallback;
}

function getRoomSnapshot(): FocusRoomSnapshot {
  const desks = Object.values(roomState.desks).sort((a, b) => {
    if (a.isLiveConnection !== b.isLiveConnection) {
      return a.isLiveConnection ? -1 : 1;
    }
    return b.updatedAt - a.updatedAt;
  });

  return {
    desks,
    globalFocusMinutesToday: roomState.globalFocusMinutesToday,
    globalSessionsToday: roomState.globalSessionsToday,
    updatedAt: Date.now(),
  };
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', desks: Object.keys(roomState.desks).length });
  });

  app.get('/api/room', (_req, res) => {
    res.json(getRoomSnapshot());
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });
  const socketToDeskId = new Map<WebSocket, string>();

  function broadcast(message: ServerWsMessage) {
    const serialized = JSON.stringify(message);
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(serialized);
      }
    }
  }

  function syncActiveConnectionsForDesk(deskId: string) {
    let stillConnected = false;
    for (const mappedDeskId of socketToDeskId.values()) {
      if (mappedDeskId === deskId) {
        stillConnected = true;
        break;
      }
    }
    if (roomState.desks[deskId]) {
      roomState.desks[deskId].isLiveConnection = stillConnected;
      roomState.desks[deskId].updatedAt = Date.now();
    }
  }

  wss.on('connection', (ws) => {
    const initMessage: ServerWsMessage = {
      type: 'room:init',
      payload: getRoomSnapshot(),
    };
    ws.send(JSON.stringify(initMessage));

    ws.on('message', (rawData) => {
      try {
        const parsed = JSON.parse(rawData.toString()) as ClientWsMessage;
        if (!parsed || typeof parsed.type !== 'string') return;

        if (parsed.type === 'desk:join') {
          const { deskId, name, role, avatarUrl, status, currentTask } = parsed.payload;
          if (!deskId || typeof deskId !== 'string') return;

          const existing = roomState.desks[deskId];
          const cleanName = sanitizeText(name, existing?.name || 'Thành viên mới', 40);
          const cleanRole = sanitizeText(role, existing?.role || 'Thành viên tập trung', 40);
          const cleanTask = sanitizeText(
            currentTask,
            existing?.currentTask || 'Lên kế hoạch phiên làm việc tập trung',
            120
          );
          const cleanStatus: DeskStatus = isValidStatus(status)
            ? status
            : existing?.status || 'Deep Working';
          const cleanAvatar =
            typeof avatarUrl === 'string' && avatarUrl.startsWith('/src/assets/images/')
              ? avatarUrl
              : existing?.avatarUrl || '/src/assets/images/avatar_maya_lin_1796350622431.jpg';

          socketToDeskId.set(ws, deskId);

          roomState.desks[deskId] = {
            id: deskId,
            name: cleanName,
            role: cleanRole,
            avatarUrl: cleanAvatar,
            status: cleanStatus,
            currentTask: cleanTask,
            focusMinutesToday: existing?.focusMinutesToday ?? 0,
            weeklyFocusMinutes: existing?.weeklyFocusMinutes ?? 0,
            sessionsCompletedToday: existing?.sessionsCompletedToday ?? 0,
            isLiveConnection: true,
            isCommunityMember: existing?.isCommunityMember ?? false,
            updatedAt: Date.now(),
          };

          scheduleSave();
          broadcast({ type: 'room:sync', payload: getRoomSnapshot() });
          return;
        }

        if (parsed.type === 'desk:update') {
          const { deskId, name, role, avatarUrl, status, currentTask } = parsed.payload;
          const existing = roomState.desks[deskId];
          if (!existing) return;

          if (name !== undefined) {
            existing.name = sanitizeText(name, existing.name, 40);
          }
          if (role !== undefined) {
            existing.role = sanitizeText(role, existing.role, 40);
          }
          if (currentTask !== undefined) {
            existing.currentTask = sanitizeText(currentTask, existing.currentTask, 120);
          }
          if (status !== undefined && isValidStatus(status)) {
            existing.status = status;
          }
          if (
            typeof avatarUrl === 'string' &&
            avatarUrl.startsWith('/src/assets/images/')
          ) {
            existing.avatarUrl = avatarUrl;
          }
          existing.updatedAt = Date.now();

          scheduleSave();
          broadcast({ type: 'room:sync', payload: getRoomSnapshot() });
          return;
        }

        if (parsed.type === 'session:complete') {
          const { deskId, minutesCompleted } = parsed.payload;
          const existing = roomState.desks[deskId];
          if (!existing) return;

          const safeMinutes = Math.max(
            1,
            Math.min(180, Math.round(Number(minutesCompleted) || 25))
          );

          existing.focusMinutesToday += safeMinutes;
          existing.weeklyFocusMinutes += safeMinutes;
          existing.sessionsCompletedToday += 1;
          existing.updatedAt = Date.now();

          roomState.globalFocusMinutesToday += safeMinutes;
          roomState.globalSessionsToday += 1;

          scheduleSave();
          broadcast({ type: 'room:sync', payload: getRoomSnapshot() });
          return;
        }

        if (parsed.type === 'desk:nudge') {
          const { fromDeskId, fromName, toDeskId } = parsed.payload;
          const targetDesk = roomState.desks[toDeskId];
          if (!targetDesk) return;

          const nudge: RoomNudge = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            fromDeskId: sanitizeText(fromDeskId, 'unknown', 64),
            fromName: sanitizeText(fromName, 'Một thành viên', 40),
            toDeskId,
            toName: targetDesk.name,
            timestamp: Date.now(),
          };
          broadcast({ type: 'room:nudge', payload: nudge });
        }
      } catch (err) {
        console.warn('Invalid WebSocket payload:', err);
      }
    });

    ws.on('close', () => {
      const deskId = socketToDeskId.get(ws);
      socketToDeskId.delete(ws);
      if (deskId) {
        syncActiveConnectionsForDesk(deskId);
        scheduleSave();
        broadcast({ type: 'room:sync', payload: getRoomSnapshot() });
      }
    });
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`FocusPals server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FocusPals server:', err);
  process.exit(1);
});
