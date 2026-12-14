/**
 * The client/server contract (ADR-0001). Host Screens and Team devices send
 * intents; the server answers with an acknowledgement and broadcasts state.
 *
 * Bump PROTOCOL_VERSION on any breaking change: clients on another version are
 * refused at connect time, so a stale tab or a future native app fails clearly.
 */
import { z } from 'zod';

export const PROTOCOL_VERSION = 1;

export const HandshakeAuthSchema = z.object({
  protocolVersion: z.literal(PROTOCOL_VERSION),
});

export const JoinGameRequestSchema = z.object({
  gameCode: z.string().max(16),
  teamName: z.string().max(200),
});
export type JoinGameRequest = z.infer<typeof JoinGameRequestSchema>;

export const ResumeRequestSchema = z.object({
  gameCode: z.string().max(16),
  token: z.string().min(1).max(128),
});
export type ResumeRequest = z.infer<typeof ResumeRequestSchema>;

export type GameStatus = 'lobby' | 'ended';

export interface LobbyTeam {
  id: string;
  name: string;
  connected: boolean;
}

export interface LobbyState {
  gameCode: string;
  status: GameStatus;
  teams: LobbyTeam[];
}

export type ErrorCode =
  | 'invalid-request'
  | 'invalid-game-code'
  | 'invalid-team-name'
  | 'game-not-found'
  | 'game-ended'
  | 'game-full'
  | 'name-taken'
  | 'not-authorized'
  | 'rate-limited'
  | 'server-busy'
  | 'server-error';

export type Ack<T extends object = object> = ({ ok: true } & T) | { ok: false; error: ErrorCode };

export interface HostCreated {
  gameCode: string;
  hostToken: string;
  lobby: LobbyState;
}

export interface TeamJoined {
  teamId: string;
  teamToken: string;
  lobby: LobbyState;
}

export interface Resumed {
  lobby: LobbyState;
  /** Set when a Team resumes. */
  teamId?: string;
}

export interface ClientToServerEvents {
  'host:create': (ack: (res: Ack<HostCreated>) => void) => void;
  'host:resume': (req: ResumeRequest, ack: (res: Ack<Resumed>) => void) => void;
  'host:end': (ack: (res: Ack) => void) => void;
  'team:join': (req: JoinGameRequest, ack: (res: Ack<TeamJoined>) => void) => void;
  'team:resume': (req: ResumeRequest, ack: (res: Ack<Resumed>) => void) => void;
}

export interface ServerToClientEvents {
  /** The current lobby, sent to everyone in the Game whenever it changes. */
  lobby: (state: LobbyState) => void;
  /** The Game is over (Host ended it, or it went idle); forget the session. */
  'game:ended': () => void;
}
