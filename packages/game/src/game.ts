/**
 * The rules for one live Game: who has joined and is connected, the Question
 * in play, Scores and the Leaderboard, and what each screen may see.
 * Pure and in-memory (ADR-0002); the server wraps it. See docs/specs/question-loop.md.
 */
import { rankTeams, type LeaderboardEntry } from './leaderboard.ts';
import type { ErrorCode, GameStatus, LobbyState, LobbyTeam } from './protocol.ts';
import {
  DEFAULT_QUESTION_SETTINGS,
  Question,
  settingsOf,
  type AnswerResult,
  type AnswerType,
  type Outcome,
  type QuestionSettings,
  type QuestionSetup,
  type QuestionStatus,
  type TeamAnswer,
  type TeamResult,
} from './question.ts';
import { isValidTeamName, normalizeTeamName, teamNameKey } from './team-name.ts';

/** A Game with no activity for this long is closed by the server. */
export const GAME_IDLE_TIMEOUT_MS = 2 * 60 * 60 * 1000;
/** A Game nobody has joined is closed sooner, so abandoned Games don't pile up. */
export const EMPTY_GAME_TIMEOUT_MS = 15 * 60 * 1000;
export const MAX_TEAMS_PER_GAME = 100;
/** Largest single Score Adjustment, either way. */
export const MAX_SCORE_ADJUSTMENT = 1000;

export type JoinResult =
  | { ok: true }
  | {
      ok: false;
      error: Extract<ErrorCode, 'invalid-team-name' | 'name-taken' | 'game-full' | 'game-ended'>;
    };

type Result<E extends string> = { ok: true } | { ok: false; error: E };

export interface HostQuestionView {
  number: number;
  status: QuestionStatus;
  setup: QuestionSetup;
  closesAt: number;
  /** Who has answered, in arrival order. */
  answeredTeamIds: string[];
  /** What they answered, in arrival order, while Open or Closed. Never sent to phones. */
  answers?: TeamAnswer[];
  /** Every Team's answer and result, once Revealed. */
  results?: readonly TeamResult[];
}

export interface HostView {
  gameCode: string;
  status: GameStatus;
  /** Every Team, ranked. */
  teams: LeaderboardEntry[];
  question?: HostQuestionView;
  /** What the next Draft starts with: the last Question's settings. */
  nextSettings: QuestionSettings;
  leaderboardShown: boolean;
}

export interface TeamReveal {
  answerKey: string;
  answerText: string;
  outcome: Outcome;
  points: number;
  fastestTeamName: string | null;
  youWereFastest: boolean;
}

/** What a phone may know about the Question: nothing of the answer before the reveal. */
export interface TeamQuestionView {
  number: number;
  status: QuestionStatus;
  answerType: AnswerType;
  text: string;
  options?: string[];
  evilMode: boolean;
  /** The whole timer, for drawing how much is left. */
  timerSeconds: number;
  closesAt: number;
  yourAnswer: string | null;
  reveal?: TeamReveal;
}

export interface TeamView {
  gameCode: string;
  status: GameStatus;
  you: { id: string; name: string; score: number; rank: number };
  question?: TeamQuestionView;
  /** Public fields only; present while the Host shows it, and once the Game ends. */
  leaderboard?: LeaderboardEntry[];
}

export class Game {
  readonly code: string;
  #status: GameStatus = 'lobby';
  #lastActivityAt: number;
  readonly #teams = new Map<string, LobbyTeam>();
  readonly #scores = new Map<string, number>();
  #question: Question | undefined;
  #questionCount = 0;
  #nextSettings: QuestionSettings = DEFAULT_QUESTION_SETTINGS;
  #leaderboardShown = false;

  constructor(code: string, now: number) {
    this.code = code;
    this.#lastActivityAt = now;
  }

  get status(): GameStatus {
    return this.#status;
  }

  /** The latest Question's status and closing time, for the server's timer. */
  get currentQuestion(): { status: QuestionStatus; closesAt: number } | undefined {
    const question = this.#question;
    return question && { status: question.status, closesAt: question.closesAt };
  }

  hasTeam(teamId: string): boolean {
    return this.#teams.has(teamId);
  }

  join(teamId: string, rawName: string, now: number): JoinResult {
    if (this.#status === 'ended') return { ok: false, error: 'game-ended' };
    const name = normalizeTeamName(rawName);
    if (!isValidTeamName(name)) return { ok: false, error: 'invalid-team-name' };
    const key = teamNameKey(name);
    for (const team of this.#teams.values()) {
      if (teamNameKey(team.name) === key) return { ok: false, error: 'name-taken' };
    }
    if (this.#teams.size >= MAX_TEAMS_PER_GAME) return { ok: false, error: 'game-full' };

    this.#teams.set(teamId, { id: teamId, name, connected: true });
    this.#scores.set(teamId, 0);
    this.touch(now);
    return { ok: true };
  }

  setConnected(teamId: string, connected: boolean, now: number): void {
    const team = this.#teams.get(teamId);
    if (!team) return;
    team.connected = connected;
    this.touch(now);
  }

  /** The Host removes a Team: its name is free again, and its Score and any answer in play are gone. */
  removeTeam(teamId: string, now: number): Result<'team-not-found'> {
    if (!this.#teams.delete(teamId)) return { ok: false, error: 'team-not-found' };
    this.#scores.delete(teamId);
    this.#inPlay()?.withdraw(teamId);
    this.touch(now);
    return { ok: true };
  }

  /** Ends the Game: a Question still in play is cancelled, and everyone sees the final Leaderboard. */
  end(now: number): void {
    this.#question?.cancel();
    this.#status = 'ended';
    this.#leaderboardShown = true;
    this.touch(now);
  }

  /** The Question that is Open or Closed, if any. */
  #inPlay(): Question | undefined {
    const status = this.#question?.status;
    return status === 'open' || status === 'closed' ? this.#question : undefined;
  }

  openQuestion(setup: QuestionSetup, now: number): Result<'game-ended' | 'question-in-progress'> {
    if (this.#status === 'ended') return { ok: false, error: 'game-ended' };
    if (this.#inPlay()) return { ok: false, error: 'question-in-progress' };
    this.#questionCount += 1;
    this.#question = new Question(this.#questionCount, setup, now);
    this.#nextSettings = settingsOf(setup);
    this.#leaderboardShown = false;
    this.touch(now);
    return { ok: true };
  }

  answer(
    teamId: string,
    raw: string,
    now: number,
  ): AnswerResult | { ok: false; error: 'not-authorized' | 'no-question' } {
    if (!this.#teams.has(teamId)) return { ok: false, error: 'not-authorized' };
    const question = this.#inPlay();
    if (!question) return { ok: false, error: 'no-question' };
    const result = question.answer(teamId, raw, now);
    // Only accepted answers count as activity, so rejected ones can't keep a Game alive.
    if (result.ok) this.touch(now);
    return result;
  }

  /** The Host closes the Open Question early. */
  closeQuestion(now: number): Result<'no-question'> {
    if (this.#question?.close() !== true) return { ok: false, error: 'no-question' };
    this.touch(now);
    return { ok: true };
  }

  /** Called by the server's timer. Returns whether the Question closed. */
  closeQuestionIfDue(now: number): boolean {
    return this.#question?.closeIfDue(now) ?? false;
  }

  /** Reveals the Closed Question and adds each Team's Points to its Score. */
  revealQuestion(now: number): Result<'no-question' | 'question-open'> {
    const question = this.#inPlay();
    if (!question) return { ok: false, error: 'no-question' };
    // The deadline may have passed before the server's timer fired.
    question.closeIfDue(now);
    const results = question.reveal([...this.#teams.keys()]);
    if (!results) return { ok: false, error: 'question-open' };
    for (const { teamId, points } of results) {
      this.#scores.set(teamId, (this.#scores.get(teamId) ?? 0) + points);
    }
    this.touch(now);
    return { ok: true };
  }

  cancelQuestion(now: number): Result<'no-question'> {
    if (this.#question?.cancel() !== true) return { ok: false, error: 'no-question' };
    this.touch(now);
    return { ok: true };
  }

  adjustScore(
    teamId: string,
    delta: number,
    now: number,
  ): Result<'invalid-request' | 'not-authorized'> {
    if (!Number.isInteger(delta) || delta === 0 || Math.abs(delta) > MAX_SCORE_ADJUSTMENT) {
      return { ok: false, error: 'invalid-request' };
    }
    const score = this.#scores.get(teamId);
    if (score === undefined) return { ok: false, error: 'not-authorized' };
    this.#scores.set(teamId, score + delta);
    this.touch(now);
    return { ok: true };
  }

  setLeaderboardShown(shown: boolean, now: number): Result<'question-open'> {
    if (shown && this.#question?.status === 'open') return { ok: false, error: 'question-open' };
    this.#leaderboardShown = shown;
    this.touch(now);
    return { ok: true };
  }

  #leaderboard(): LeaderboardEntry[] {
    return rankTeams(
      [...this.#teams.values()].map((team) => ({
        ...team,
        score: this.#scores.get(team.id) ?? 0,
      })),
    );
  }

  hostView(): HostView {
    const question = this.#question;
    return {
      gameCode: this.code,
      status: this.#status,
      teams: this.#leaderboard(),
      nextSettings: { ...this.#nextSettings },
      leaderboardShown: this.#leaderboardShown,
      ...(question && {
        question: {
          number: question.number,
          status: question.status,
          setup: question.setup,
          closesAt: question.closesAt,
          answeredTeamIds: question.answeredTeamIds(),
          ...(this.#inPlay() && { answers: question.answersSoFar() }),
          ...(question.results && { results: question.results }),
        },
      }),
    };
  }

  teamView(teamId: string): TeamView | undefined {
    const leaderboard = this.#leaderboard();
    const you = leaderboard.find((entry) => entry.id === teamId);
    if (!you) return undefined;
    const question = this.#question && this.#teamQuestionView(this.#question, teamId);
    return {
      gameCode: this.code,
      status: this.#status,
      you: { id: you.id, name: you.name, score: you.score, rank: you.rank },
      ...(question && { question }),
      ...(this.#leaderboardShown && { leaderboard }),
    };
  }

  #teamQuestionView(question: Question, teamId: string): TeamQuestionView {
    const { setup } = question;
    const view: TeamQuestionView = {
      number: question.number,
      status: question.status,
      answerType: setup.answerType,
      text: setup.text,
      evilMode: setup.evilMode,
      timerSeconds: setup.timerSeconds,
      closesAt: question.closesAt,
      yourAnswer: question.answerOf(teamId) ?? null,
    };
    if (setup.answerType === 'multiple') view.options = [...setup.options];

    const results = question.results;
    if (results) {
      const own = results.find((result) => result.teamId === teamId);
      const fastest = results.find((result) => result.fastest);
      view.reveal = {
        answerKey: setup.answerKey,
        answerText: setup.answerText,
        outcome: own?.outcome ?? 'no-answer',
        points: own?.points ?? 0,
        fastestTeamName: fastest ? (this.#teams.get(fastest.teamId)?.name ?? null) : null,
        youWereFastest: own?.fastest ?? false,
      };
    }
    return view;
  }

  /** Records activity (any Host or Team intent) for the idle timeout. */
  touch(now: number): void {
    this.#lastActivityAt = Math.max(this.#lastActivityAt, now);
  }

  isIdle(now: number): boolean {
    const timeout = this.#teams.size === 0 ? EMPTY_GAME_TIMEOUT_MS : GAME_IDLE_TIMEOUT_MS;
    return now - this.#lastActivityAt >= timeout;
  }

  view(): LobbyState {
    return {
      gameCode: this.code,
      status: this.#status,
      teams: [...this.#teams.values()].map((team) => ({ ...team })),
    };
  }
}
