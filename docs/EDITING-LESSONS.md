# Editing lessons and adding audio

## Lessons

Each language has one file: `src/content/ta/course.txt` (Tamil), `te` (Telugu), `ml` (Malayalam), `kn` (Kannada). Any text editor works; save as UTF-8.

| Line starts with | Meaning |
|---|---|
| `== id \| Title \| script title \| goal` | A new unit |
| `+ script = meaning ; note` | A word |
| `> script = meaning ; note` | A sentence |
| `~ script` | Another correct word order for the sentence above |
| `! Title` | A grammar note. The lines after it are its text |
| `@ Title` | A conversation. `-` lines are the other person, `*` lines are the learner |
| `# Title \| script title` | A reading text. `-` lines are the text, `? question = right \| wrong \| wrong` are its questions |

Put `spoken:` in a note to show the everyday spoken form:

```
> நீங்கள் எப்படி இருக்கிறீர்கள்? = How are you? ; spoken: நீங்க எப்படி இருக்கீங்க?
```

You do not type the sound spelling; the app makes it from the script. For a Tamil loanword that breaks the usual rules, add it to `TAMIL_EXCEPTIONS` in `src/engine/script.ts`.

Within one language, each word may appear in only one unit. Changing the script of a word resets learners' revision history for it. Run `npm test` after editing; it names the line if something is wrong.

## Checklist for a reviewer

- Is every word natural, and is the politeness level right?
- Is each spoken form what people really say? In which region?
- Are other word orders or answers also correct? Add them with `~`.
- Are the grammar notes true without exceptions a beginner would soon meet?
- Are the sound hints in `src/content/scripts.ts` fair?

Learners can report mistakes inside a lesson. Settings then lets them save the reports as a CSV file.

## Audio

Put recordings in `public/audio/<language>/` and list them in that folder's `index.json`, using the exact text from the lesson:

```json
{ "வணக்கம்": "vanakkam.mp3", "நன்றி": "nandri.mp3" }
```

A listed recording always plays instead of the computer voice. Record only with the speaker's permission, and note their region.
