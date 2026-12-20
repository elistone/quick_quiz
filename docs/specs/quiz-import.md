# Quiz import

How a Host plays a Quiz from a file. Terms are defined in [GLOSSARY.md](../../GLOSSARY.md). Asking, scoring and revealing follow [question-loop.md](question-loop.md); nothing there changes.

## Scope of this slice

- In: loading a Quiz from a JSON file, checking it, and stepping through its Questions.
- Later: a Quiz builder, saved Quizzes, images and audio, and settings (Points, timer…) in the file.

## Where the Quiz lives

A loaded Quiz is a stack of Drafts, so like the Draft it stays in the Host's browser, tied to one Game, and survives a refresh. The server and the phones only learn about a Question when the Host sends it, so no answer can leak early. The server validates every Question it is sent, as before.

## The file

The legacy format, unchanged, so existing files work:

```json
{
  "questions": [
    { "type": "letters", "question": "What is the largest land mammal?", "answer": "Elephant" },
    {
      "type": "multiple",
      "question": "What is the capital of Norway?",
      "options": ["Stockholm", "Oslo", "Helsinki"],
      "answer": "B"
    },
    { "type": "numbers", "question": "How many legs does a crab have?", "answer": "10" }
  ]
}
```

| Type       | Answer Key                                                                                    | Answer Text               |
| ---------- | --------------------------------------------------------------------------------------------- | ------------------------- |
| `letters`  | The first letter A to Z in `answer`, ignoring accents. The Host can change it before sending. | `answer`                  |
| `multiple` | `answer`: one letter naming one of the 2 to 6 `options`.                                      | The correct option's text |
| `numbers`  | `answer`: a whole number of up to 10 digits, as text or a JSON number.                        | The number                |

Unknown fields are ignored. Limits on length are the question loop's. A file may hold up to 500 Questions and 1 MB.

## Problems in a file

- A file that isn't JSON, or has no `questions` list, is refused with the reason. A Quiz that is already loaded stays.
- A Question with a problem is skipped and listed with its number in the file and the reason. The rest still load. If none are usable, the file is refused and the problems are listed.
- Reasons never quote the answer, because the room may be watching.
- The Quiz file is loaded, replaced and removed in the Host's Settings panel. Stepping through it is beside the Draft.

## Stepping through

- Loading a Quiz puts its first Question in the Draft, with the previous Question's Points, Fastest Bonus, timer and Evil Mode. The Host can edit it before sending.
- Previous, Next and a picker move between Questions and replace the Draft. The picker shows numbers only, and marks Questions already asked.
- After a Question is sent, the next Draft is the next one not yet asked. After the last, the Draft is blank.
- The Host can set their own Question at any point ("Write my own") and go back to the Quiz after it.
- Removing the Quiz keeps the current Draft.
