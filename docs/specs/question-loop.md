# Question loop

The rules for asking Questions in a Game, agreed in design review on 2026-12-15. Terms are defined in [GLOSSARY.md](../../GLOSSARY.md). Legacy behaviour this replaces is in [legacy-feature-inventory.md](../legacy-feature-inventory.md).

## Scope of this slice

- In: Letters, Multiple Choice and Numbers Questions, the timer, Points, Fastest Bonus, Evil Mode, the reveal, the Leaderboard and Score Adjustments.
- Later: Buzzer Questions, Go Wide, image and audio Questions, Quiz import (now in [quiz-import.md](quiz-import.md)), the Big Screen.
- The Host sets each Question up on the spot, or loads a Quiz file. There is no saved Quiz yet.

## Lifecycle of a Question

```
Draft ──send──▶ Open ──timer ends / Host closes──▶ Closed ──reveal──▶ Revealed
  │               │                                  │
  └───────────────┴──────────── cancel ──────────────┴──▶ Cancelled
```

- **Draft:** only the Host sees it. Teams see "Waiting for the next question". The Draft survives a refresh of the Host Screen. The Host can write it at any time, even while another Question is Open, but can only send it once that one is Revealed or Cancelled.
- **Open:** Teams can answer. The server owns the timer and sends the closing time. The Host can close early.
- **Closed:** answering has stopped. Answers that arrive late are rejected.
- **Revealed:** the last step of the Question. Scores change here and nowhere else (except Score Adjustments). A Revealed Question is final.
- **Cancelled:** the Host may cancel while Open or Closed. Answers are discarded and nobody scores. A Draft can simply be discarded.
- One Question at a time. After a reveal or a cancel the Host starts a new Draft.

## Setting up a Question

| Setting       | Rule                                                                                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Answer Type   | Letters, Multiple Choice or Numbers.                                                                                                                          |
| Question text | Shown on phones while Open.                                                                                                                                   |
| Answer Key    | Letters: one letter. Multiple Choice: one of the options. Numbers: a whole number, 0 to 10 digits.                                                            |
| Answer Text   | Letters: required; the Answer Key fills in with its first letter and the Host can change it. Multiple Choice: the correct option's text. Numbers: the number. |
| Options       | Multiple Choice only: 2 to 6, each with text. Phones show only those letters, with their text.                                                                |
| Points        | Per Question. The first Question of a Game defaults to 3.                                                                                                     |
| Fastest Bonus | Per Question, default 3. 0 turns it off.                                                                                                                      |
| Timer         | Per Question, default 15 s, from 5 to 120 s.                                                                                                                  |
| Evil Mode     | Per Question, default off.                                                                                                                                    |

Each Question owns its settings. Points, Fastest Bonus, timer and Evil Mode are set in the Host's Settings panel and stay until the Host changes them; the Draft shows which are in use. A new Draft keeps the previous Question's Answer Type.

## Answering

- Each Team gives one final answer per Question.
- Letters: Q and V share a button, as do X and Z; either letter on a shared button matches.
- Numbers: never empty, compared exactly as integers (`007` is 7).
- A Team answers with one tap on a Letters or Multiple Choice pad, or by typing digits and pressing Send on a Numbers pad. The answer locks straight away: speed counts for the Fastest Bonus.
- A Team that joins while a Question is Open can answer it. Teams may join at any time.
- Once a Team has answered, or time is up, its phone says so in place of the pad.
- While an Evil Mode Question is Open, phones show 😈 and "Evil Mode: wrong answers lose points".

## What the room and the phones see

- **The Host Screen is the Host's control panel.** It shows, side by side, what is on now (the lobby and Game Code, the Question in play or the last one, or the Leaderboard), the next Question being written, and every Team. Settings (the next Question's Points, Fastest Bonus, timer and Evil Mode, the Quiz file, this screen's options, and ending the Game) are in a panel that slides in from the side without covering what is on now.
- **While Open or Closed, the Host Screen** shows the answer and, as they come in, what each Team answered and whether it is right. Nobody scores before the reveal.
- **Hide answers**, a setting on the Host Screen, is for when the room can see it. Until the reveal it hides the answer and what Teams answered, shows only which Teams have answered, shows the answer as dots in the Draft, and does not mark the correct option. The Host can turn it on before creating the Game. The device remembers it.
- **Phones never receive** the Answer Key, Answer Text or other Teams' answers before the reveal. Only the Host's connection receives them.
- **When time is up**, the timer stays on screen at 0, on the Host Screen and on phones, until the reveal.
- **At the reveal, the Host Screen** shows every Team's answer and result, and the fastest Team.
- **At the reveal, each phone** shows the Answer Text (large) with the Answer Key beside it, its own answer, right / wrong / no answer, Points gained or lost, and the fastest Team ("You!" for that Team). Confetti for the fastest Team unless the device asks for reduced motion. Results are always labelled in text, not by colour alone.

- **Moving between screens** is animated, but a Question to answer always appears at once and can be tapped straight away, because speed counts. Nothing moves when the device asks for reduced motion.
- **Sounds** are made in the app, not played from files. The Host Screen plays them for Teams joining, a Question opening, its last 5 seconds, closing, the reveal, the Leaderboard and the end of the Game. Phones play them for taps, a locked-in answer and their own result. Each device can turn its sound off. Thinking music plays on the Host Screen while a Question is Open, and the Host can turn it off on its own in Settings.

## Scoring at the reveal

- Correct: + Points. Fastest Bonus also goes to the first correct answer the server received.
- Wrong: 0, or − Points with Evil Mode. Evil Mode never affects the Fastest Bonus.
- No answer: 0.

## Leaderboard and Scores

- Competition ranking: 1, 2, 2, 4. Tied Teams are listed alphabetically.
- The Host can show or hide the Leaderboard whenever no Question is Open. It shows on the Host Screen and on phones, each phone highlighting its own Team. It opens as it was the last time it was up (everyone on 0 the first time), then Teams move to their new places.
- Phones receive public fields only: Team id (not a secret; the lobby already shows it), name, Score, rank, away.
- Each phone always shows its own Score and rank in a header, updated after each reveal and Score Adjustment.
- The Host can make a Score Adjustment (a whole number, up or down) at any time. It applies immediately. Mistakes in a Revealed Question are fixed this way.
- A Team leaves from the menu on its phone, which says what leaving means. It keeps its Score and stays on the Leaderboard, marked away. Joining the same Game from the same phone with the same Team name puts it back with its Score.
- The Host can remove a Team, after confirming. Its Score and any answer in play are discarded, its name is free again and its rejoin token stops working. It may join again as a new Team from 0.

## Disconnects

- If the Host disconnects, the Game carries on: an Open Question still closes on time. When the Host returns, the Host Screen resumes exactly where the Game is.
- A Team that rejoins sees the current Question in its current state, including its own answer if it gave one.

## Ending a Game

- The Host confirms before ending, because it can't be undone.
- Ending shows the final Leaderboard on the Host Screen and on every phone, each phone highlighting its own Team. It stays until people leave.
