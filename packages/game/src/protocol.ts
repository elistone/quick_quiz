/**
 * The client/server contract (ADR-0001). Host Screens and Team devices send
 * intents; the server answers with an acknowledgement and broadcasts state.
 *
 * Bump PROTOCOL_VERSION on any breaking change: clients on another version are
 * refused at connect time, so a stale tab or a future native app fails clearly.
 */
import { z } from 'zod';
import type { HostView, TeamView } from './game.ts';
import { MAX_SCORE_ADJUSTMENT } from './game.ts';
import { QuestionSetupInputSchema } from './question.ts';

export const PROTOCOL_VERSION = 2;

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

/** The Host sends a Question to open; the server validates it with the game rules. */
export const OpenQuestionRequestSchema = QuestionSetupInputSchema;
export type OpenQuestionRequest = z.input<typeof QuestionSetupInputSchema>;

export const AnswerRequestSchema = z.object({ answer: z.string().max(16) });
export type AnswerRequest = z.infer<typeof AnswerRequestSchema>;

export const AdjustScoreRequestSchema = z.object({
  teamId: z.string().max(64),
  delta: z
    .int()
    .min(-MAX_SCORE_ADJUSTMENT)
    .max(MAX_SCORE_ADJUSTMENT)
    .refine((delta) => delta !== 0),
});
export type AdjustScoreRequest = z.infer<typeof AdjustScoreRequestSchema>;

export const RemoveTeamRequestSchema = z.object({ teamId: z.string().max(64) });
export type RemoveTeamRequest = z.infer<typeof RemoveTeamRequestSchema>;

export const LeaderboardRequestSchema = z.object({ shown: z.boolean() });
export type LeaderboardRequest = z.infer<typeof LeaderboardRequestSchema>;

/** Every state message carries the server's clock, so devices can count down to `closesAt`. */
export type HostState = HostView & { serverTime: number };
export type TeamState = TeamView & { serverTime: number };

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
  | 'team-not-found'
  | 'invalid-question'
  | 'question-in-progress'
  | 'no-question'
  | 'question-open'
  | 'question-closed'
  | 'already-answered'
  | 'invalid-answer'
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
  'host:question:open': (req: OpenQuestionRequest, ack: (res: Ack) => void) => void;
  'host:question:close': (ack: (res: Ack) => void) => void;
  'host:question:reveal': (ack: (res: Ack) => void) => void;
  'host:question:cancel': (ack: (res: Ack) => void) => void;
  'host:score:adjust': (req: AdjustScoreRequest, ack: (res: Ack) => void) => void;
  'host:team:remove': (req: RemoveTeamRequest, ack: (res: Ack) => void) => void;
  'host:leaderboard': (req: LeaderboardRequest, ack: (res: Ack) => void) => void;
  'team:answer': (req: AnswerRequest, ack: (res: Ack) => void) => void;
  'team:join': (req: JoinGameRequest, ack: (res: Ack<TeamJoined>) => void) => void;
  'team:resume': (req: ResumeRequest, ack: (res: Ack<Resumed>) => void) => void;
}

export interface ServerToClientEvents {
  /** The current lobby, sent to everyone in the Game whenever it changes. */
  lobby: (state: LobbyState) => void;
  /** Everything the Host Screen shows, sent to the Host whenever it changes. */
  'host:state': (state: HostState) => void;
  /** What one Team may see, sent to that Team whenever it changes. */
  'team:state': (state: TeamState) => void;
  /** The Host removed this Team; forget the session. The Game carries on without it. */
  'team:removed': () => void;
  /** The Game is over (Host ended it, or it went idle); forget the session. */
  'game:ended': () => void;
}
