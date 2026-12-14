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
The Host's view of a Game, with the controls for running it. Until a Big Screen exists, the room watches this screen too.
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

**Score Adjustment**:
A manual change the Host makes to a Team's score.
_Avoid_: Score edit, override

### Questions

**Buzzer Question**:
A question type where teams race to press a button and the first to press gets to answer.
_Avoid_: Buzzer (on its own)

**Buzz Sound**:
The sound a team picks to play when it presses on a Buzzer Question.
_Avoid_: Buzzer, ringtone, song
