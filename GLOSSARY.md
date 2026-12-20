# Quick Quiz

Quick Quiz lets a host run a live quiz in a room: teams join from their phones with a game code and answer on their screens.

## Language

### People

**Host**:
The person running a live quiz, who controls what teams see and when.
_Avoid_: Quizmaster, admin

**Team**:
A named participant that joins a game from one device, answers questions and appears on the scoreboard. A team may be a single person.
_Avoid_: Player, user, contestant

**Admin**:
The person who operates a Quick Quiz deployment and manages its settings and Buzz Sound library. Hosting a game does not make someone an Admin.
_Avoid_: Owner, superuser, host

### Games

**Quiz**:
An authored set of questions that can be played in a Game.
_Avoid_: Question set, round (for the whole set)

**Game**:
One live session that teams join and play, run by one Host. A Game may play a Quiz, or the Host may set questions as they go.
_Avoid_: Session, room, match, quiz (for the live session)

**Game Code**:
The short code a team enters to join a specific Game.
_Avoid_: Room code, PIN, game ID

### Screens

**Host Screen**:
The Host's control panel for a Game: what is on now, the next Question and every Team, with Settings in a side panel. Until a Big Screen exists the room may watch it too, so the Host can hide answers on it.
_Avoid_: Dashboard, admin panel

**Big Screen**:
A planned display for the room that shows questions, timer and leaderboard, with no controls.
_Avoid_: Projector view, TV mode, display

### Scoring

**Points**:
What a correct answer to a question is worth, set per question.
_Avoid_: Score (for one question), value

**Fastest Bonus**:
Extra points given only to the first Team that answers a question correctly.
_Avoid_: Speed bonus, fastest points

**Evil Mode**:
A per-question setting where a wrong answer loses that question's Points; no answer still scores nothing.
_Avoid_: Negative marking, penalty mode

**Score**:
A Team's running total of Points across a Game, including Score Adjustments. It changes when a Question is Revealed, never while one is Open.
_Avoid_: Points (for the total), tally

**Score Adjustment**:
A manual change the Host makes to a Team's Score.
_Avoid_: Score edit, override

**Leaderboard**:
The Teams ranked by Score. Teams on the same Score share a rank, and the next rank skips accordingly (1, 2, 2, 4).
_Avoid_: Scoreboard (in code), standings, results

### Questions

**Question**:
One thing the Host asks in a Game, with an Answer Type, an Answer Key, an Answer Text, and its own Points, Fastest Bonus, timer and Evil Mode. The Host may change these from one Question to the next.
_Avoid_: Round, item, prompt

**Answer Type**:
The kind of answer a Question takes, which decides what Teams see on their Answer Pad: Letters, Multiple Choice or Numbers.
_Avoid_: Question type (except for Buzzer Question), mode

**Letters Question**:
A Question answered with a single letter. Q and V share a button, as do X and Z, and either letter on a shared button counts.
_Avoid_: Alphabet question, A–Z

**Multiple Choice Question**:
A Question with a small set of labelled options, exactly one of which is correct.
_Avoid_: Quiz question, MCQ

**Numbers Question**:
A Question answered with a whole number, which must match the Answer Key exactly.
_Avoid_: Numeric question, closest-wins

**Answer Key**:
The correct answer the Host sets for a Question, as Teams enter it: one letter, one option or one number.
_Avoid_: Solution, correct answer (in code)

**Answer Text**:
The full answer the room is shown when a Question is Revealed, such as "Richard I" for a Letters Question whose Answer Key is R.
_Avoid_: Answer label, display answer

**Answer Pad**:
What a Team sees on its device to answer the current Question. Each Team gives one final answer per Question.
_Avoid_: Controller, keypad, buzzer

**Open**:
The state of a Question while Teams can answer it, until its timer runs out or the Host closes it early.
_Avoid_: Live, active, running

**Closed**:
The state of a Question once answering has stopped and before the Answer Key is shown.
_Avoid_: Locked, finished

**Revealed**:
The last state of a Question, once the Host has shown its Answer Key, Answer Text and each Team's result. The reveal belongs to that Question, not to the next one, and a Revealed Question is final.
_Avoid_: Answered, done

**Cancelled**:
The state of a Question the Host abandons before revealing it. Its answers are discarded and nobody scores.
_Avoid_: Reset, deleted, skipped

**Buzzer Question**:
A question type where teams race to press a button and the first to press gets to answer.
_Avoid_: Buzzer (on its own)

**Buzz Sound**:
The sound a team picks to play when it presses on a Buzzer Question.
_Avoid_: Buzzer, ringtone, song
