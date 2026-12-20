import { savedChoice } from './saved-choice.ts';

/** For a Host whose room can see the Host Screen: keeps answers off it until the reveal. */
export const hideAnswers = savedChoice('quick-quiz.hide-answers', false);
