import type { ErrorCode } from '@quick-quiz/game';

export type ClientErrorCode = ErrorCode | 'offline' | 'protocol-mismatch' | 'timeout';

const messages: Record<ClientErrorCode, string> = {
  'invalid-request': 'Something went wrong. Please try again.',
  'invalid-game-code': 'That isn’t a valid Game Code. Check the code on the Host’s screen.',
  'invalid-team-name': 'Pick a team name of 1 to 20 characters, without hidden symbols.',
  'game-not-found': 'No game with that code is running. Check the code on the Host’s screen.',
  'game-ended': 'That game has ended.',
  'game-full': 'That game is full.',
  'name-taken': 'Another team in this game already has that name.',
  'team-not-found': 'That team is no longer in the game.',
  'invalid-question': 'Check the question: it needs an answer, and every option needs text.',
  'question-in-progress': 'Reveal or cancel the current question first.',
  'no-question': 'There’s no question to do that to right now.',
  'question-open': 'Wait until the question has closed.',
  'question-closed': 'Too late: answers for this question have closed.',
  'already-answered': 'You’ve already answered this question.',
  'invalid-answer': 'That answer doesn’t fit this question.',
  'not-authorized': 'You’re not part of that game any more.',
  'rate-limited': 'Too many attempts. Wait a moment and try again.',
  'server-busy': 'The server is busy. Please try again in a minute.',
  'server-error': 'Something went wrong on the server. Please try again.',
  offline: 'Can’t reach the quiz server. Check your connection.',
  'protocol-mismatch': 'This page is out of date. Reload to get the latest version.',
  timeout: 'The server took too long to answer. Please try again.',
};

export function errorMessage(code: ClientErrorCode): string {
  return messages[code];
}
