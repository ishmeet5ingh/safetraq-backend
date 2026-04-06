export interface LocationPayload {
  latitude: number;
  longitude: number;
}

export interface BroadcastLocationPayload {
  userId: string;
  name: string;
  email: string;
  latitude: number;
  longitude: number;
  updatedAt: string;
  isOnline: boolean;
}

export interface StatusChangedPayload {
  userId: string;
  isOnline: boolean;
  lastSeenAt: string;
}

export interface SessionJoinPayload {
  sessionId: string;
}

export interface SessionLocationUpdatePayload {
  sessionId: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
  speed?: number;
}

export interface SessionLocationBroadcastPayload {
  sessionId: string;
  userId: string;
  circleId?: string;
  name?: string;
  email?: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
  speed?: number;
  updatedAt: string;
}

export interface SessionUpdatedPayload {
  sessionId: string;
  status: 'active' | 'paused' | 'ended' | 'expired';
  circleId?: string;
}

export interface CircleActiveSharersChangedPayload {
  circleId: string;
}

export interface ServerToClientEvents {
  'tracking:connected': (payload: { userId: string; message: string }) => void;
  'tracking:user-location-updated': (payload: BroadcastLocationPayload) => void;
  'tracking:user-status-changed': (payload: StatusChangedPayload) => void;
  'tracking:error': (payload: { message: string }) => void;

  'session:joined': (payload: { sessionId: string; message: string }) => void;
  'session:left': (payload: { sessionId: string; message: string }) => void;
  'session:location:broadcast': (payload: SessionLocationBroadcastPayload) => void;
  'session:updated': (payload: SessionUpdatedPayload) => void;
  'circle:active-sharers:changed': (payload: CircleActiveSharersChangedPayload) => void;

  'sos:received': (payload: { alertId: string; sessionId?: string; message: string }) => void;
  'app:error': (payload: { message: string }) => void;
}

export interface ClientToServerEvents {
  'tracking:update-location': (payload: LocationPayload) => void;
  'session:join': (payload: SessionJoinPayload) => void;
  'session:leave': (payload: SessionJoinPayload) => void;
  'session:location:update': (payload: SessionLocationUpdatePayload) => void;
}

export interface InterServerEvents {}

export interface SocketData {
  userId: string;
}