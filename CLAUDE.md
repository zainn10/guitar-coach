# Guitar Coach: developer notes

A guitar-learning web app (nylon-string guitar, general course with flamenco lessons).
Personal context about the user is deliberately NOT kept in this public repository.

## How it's delivered
- Single self-contained HTML file (Vite + React + TypeScript, `vite-plugin-singlefile`).
- Mac app `Guitar Coach.app` (`packaging/make-mac-app.sh`): launcher starts a tiny Perl server
  (`packaging/server.pl`, 127.0.0.1:47819, so Chrome keeps mic permission) and opens Chrome in app mode.
- Auto-update: the launcher downloads `release/app.html` + `release/version.txt` from `main`.
  Only the sandboxed page auto-updates; the launcher and server.pl never do (by design).
- Publish: `npm test && npm run release`, commit `release/` and `docs/`, push to `main`.
- Web/phone version: GitHub Pages serves `docs/` (https://zainn10.github.io/guitar-coach/).
- Sync between devices goes through the user's folder: Mac auto-writes `Backups/latest-backup.json`
  and merges `Backups/phone-backup.json` on open; the phone loads/saves those files manually
  (`src/storage/sync.ts`, merge rules in `mergeData` in `src/storage/store.ts`).
- Data lives in the browser (localStorage `guitar-coach.v0`), optionally mirrored to a user-chosen
  folder via the File System Access API (Recordings/, Backups/latest-backup.json).

## Product rules (keep them)
- Build-the-chord shows the whole chord first and animates by itself; controls never move.
- Microphone off by default; on only during an exercise; visible stop button; auto-off after 2 min idle
  and on page change.
- Uncertain detections show a "?" (amber/grey), never a red cross. False alarms are worse than misses.
- Octave-twin strings can't be separated in a strum; "String by string" pluck mode checks every string.
- Single-note checks only count sounds with a clear pitch (`noteClarity` in `src/audio/stringCheck.ts`,
  `onset.minNoteClarity` in thresholds): taps and knocks must never count as notes.
- Read aloud (`src/visuals/ReadAloud.tsx`, text rules in `src/speech.ts`): Web Speech API, local voices only
  when available, sentence-sized pieces (Chrome cuts long ones), pauses when the mic turns on.
  In the Mac app it defaults to the Mac's System Voice (Siri voices too) via `POST /say` on server.pl
  (custom header + origin check, text piped to /usr/bin/say with no shell). Needs a reinstalled app.
- Play freely (`src/screens/FreePlay.tsx`, logic in `src/audio/freePlay.ts`): judges each strum/note against
  the chosen chords or song; ambiguous chords are reported as "X or Y?", never guessed; noise is ignored.
- Hands-free: Space/Enter/→/Page Down press the visible `[data-pedal="go"]` button (highest `data-pedal-prio`),
  ←/Page Up `data-pedal="back"`, Esc stops the mic. Tag new main buttons so foot pedals work.
- Two levels per check: "good enough to move on" (unlocks the next lesson) and "mastered" (long-term goal),
  both in `thresholds.json` (`mastery.moveOn`), resolved in `src/engine/passMarks.ts`. Not-yet-mastered and
  "Move on anyway" (after 3 tries, never on strict checkpoint checks) go on the polishing list
  (`src/engine/polish.ts`, spaced review in Today). Refresh (`#refresh`, `src/engine/refresh.ts`): short recap
  sessions; a short refresh check never marks a skill mastered. Welcome-back refresh after 5+ days away.
- Timing is a tip, not a gate: in play-alongs "move on" counts bars with clean chords (`chordSolid`) or the
  pattern played on the learner's own pulse (`looseMatched`), however early/late; only "mastered" needs tight
  timing. Timing alone never turns a bar red, and chord problems are always named before timing.
- Every check shows best so far + the last tries (`src/checks/ScoreTrend.tsx`, `CheckState.recent`). Big screen
  shows the result and Try again without leaving it.
- Early/late with a clean chord has its own look (`barLook` = 'timing': light green, dashed, "late"/"early"), never
  the amber of a messy bar. The word on a bar (`lookWord`) and its explanation (`barVerdict`) must agree.
- Loop practice (`repeat` in TakeRunner, `nextRound` in Songs) keeps going round until Stop; one pass of clean
  chords steps up 5 bpm. Loop rounds never count as song scores. Don't key TakeRunner by tempo: it drops Big screen.
- Songs are chord progressions only: no lyrics, melodies, riffs or solos of copyrighted songs.
- "Ask Claude" uses the user's own API key, stored in the browser only, excluded from backups.
- Never commit personal information about the user to this repository.
- Security (the user's top priority): strict Content-Security-Policy in index.html (only GitHub raw +
  api.anthropic.com may be contacted); refuses to run in a frame; backup files read with `safeParse`;
  the public web version never stores an API key (all *.github.io pages of an account share storage),
  so Ask Claude is Mac-app only. Keep these when changing things.

## Where things are
- `content/`: course.json, lessons/*.md (YAML header + text with `::` visuals; see
  `src/visuals/LessonBody.tsx`), chords/*.json, songs/*.json, troubles.json, goals.json,
  config/thresholds.json (all pass marks).
- `src/audio/`: onset detection, chordCheck, stringCheck (pluck mode, note sequences), performance
  (play-along scoring), tuner, latency, synth (test guitar), engine (mic), scheduler/metronome.
- `src/engine/`: unlock rules, session builder (weak items, spaced review), quizzes.
- `src/checks/`: mastery checks. `src/screens/`: all pages.
- `tests/`: synthetic-guitar tests (incl. a "realistic" mode) and content validation.

## Known limits
- Detection thresholds are tuned on synthetic audio; refine with real recordings when available.
- Rasgueado is checked for timing only; missed up-strums are forgiven.
