/** Sample Games for stories and component tests. */
import type {
  HostQuestionView,
  LeaderboardEntry,
  QuestionSetup,
  TeamQuestionView,
} from '@quick-quiz/game';

export const teams: LeaderboardEntry[] = [
  { id: 'a', name: 'Quiz Rascals', score: 12, connected: true, rank: 1 },
  { id: 'b', name: 'Les Quizerables', score: 9, connected: false, rank: 2 },
  { id: 'c', name: 'The Know-It-Owls', score: 9, connected: true, rank: 2 },
  { id: 'd', name: '👨‍👩‍👧‍👦 Family Fortunes', score: 4, connected: true, rank: 4 },
  { id: 'e', name: 'Wwwwwwwwwwwwwwwwwwww', score: -3, connected: true, rank: 5 },
];

const settings = { points: 3, fastestBonus: 3, timerSeconds: 15, evilMode: false };

export const lettersSetup: QuestionSetup = {
  ...settings,
  answerType: 'letters',
  text: 'Which band recorded “Help!” in 1965?',
  answerKey: 'B',
  answerText: 'The Beatles',
};

const norwayOptions = ['Stockholm', 'Oslo', 'Helsinki', 'Copenhagen'];

export const multipleSetup: QuestionSetup = {
  ...settings,
  evilMode: true,
  answerType: 'multiple',
  text: 'What is the capital of Norway?',
  options: norwayOptions,
  answerKey: 'B',
  answerText: 'Oslo',
};

export const numbersSetup: QuestionSetup = {
  ...settings,
  fastestBonus: 0,
  answerType: 'numbers',
  text: '',
  answerKey: '1966',
  answerText: '1966',
};

export function questionView(
  setup: QuestionSetup,
  changes: Partial<HostQuestionView> = {},
): HostQuestionView {
  return {
    number: 4,
    status: 'open',
    setup,
    closesAt: 0,
    answeredTeamIds: ['c', 'a'],
    ...changes,
  };
}

export function teamQuestion(changes: Partial<TeamQuestionView> = {}): TeamQuestionView {
  return {
    number: 4,
    status: 'open',
    answerType: 'letters',
    text: lettersSetup.text,
    evilMode: false,
    timerSeconds: 15,
    closesAt: 0,
    yourAnswer: null,
    ...changes,
  };
}

export const multipleQuestion = (changes: Partial<TeamQuestionView> = {}) =>
  teamQuestion({
    answerType: 'multiple',
    text: multipleSetup.text,
    options: norwayOptions,
    evilMode: true,
    ...changes,
  });
