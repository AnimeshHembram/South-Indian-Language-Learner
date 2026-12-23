# South Indian Language Learner

A web app that teaches Tamil, Telugu, Malayalam and Kannada from the first letter. It installs on PCs, tablets and phones and works offline. Progress stays on the learner's device; there are no accounts and no server.

## Run it

On Windows, double-click `start-app.bat` (needs [Node.js](https://nodejs.org) 22 or newer). Or:

```
npm install
npm run dev       # while editing
npm run build     # makes the finished site in dist/
npm run preview   # opens the finished site, including offline and install
npm test
```

## Put it online so people can install it

Upload the contents of `dist/` to any static host with HTTPS, such as Cloudflare Pages or GitHub Pages. Visitors can then install it:

- Windows, Mac, Linux: Chrome or Edge, install icon in the address bar
- Android: Chrome menu, Add to home screen
- iPad and iPhone: Safari, Share, Add to Home Screen

## What is built

| Blueprint phase | Status |
|---|---|
| 1. Foundation | Built: onboarding, placement test, full script course, A1 vocabulary and grammar, quizzes |
| 2. Learning engine | Built: sentence building, reading, typing, tracing, listening, flashcards, spaced revision, progress, mistakes |
| 3. Practical communication | Started: guided dialogues, spoken forms beside written forms, record and compare. Not built: dialect content, translation module |
| 4. Gamification | Started: 13 practice activities, timed round, daily goal, streak. Not built: XP, achievements, leaderboard |
| 5. Advanced learning | Not built. A2 to C2 lessons need writing |
| 6. AI-powered learning | Not built. Needs a server to keep the API key private |

## Before calling it finished

1. **Native-speaker review.** All lessons are drafts. After a proficient speaker has checked a language, set that language to `true` in `REVIEWED` at the top of `src/content/index.ts`.
2. **Real audio.** The app uses the device's computer voice until recordings are added. See `docs/EDITING-LESSONS.md`.

## Where things are

- `src/content/<language>/course.txt`: lessons, one plain-text file per language
- `src/content/scripts.ts`: letters, sound hints and script explanations
- `src/engine/`: transliteration, answer checking, revision schedule, exercises, storage, sound
- `src/ui/`: screens and exercise types
- `tests/`: checks that every lesson in every language is well formed

Fonts: Anek by Ek Type, SIL Open Font License 1.1.
