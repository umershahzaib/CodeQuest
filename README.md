# CodeQuest

A small, game-based website for learning to code. Four short games teach real
programming ideas — algorithm ordering, debugging, program logic and output
prediction — wrapped in XP, levels and unlockable trophies.

No build step, no dependencies, no accounts. Everything is plain HTML, CSS and
JavaScript, and progress is saved in `localStorage`.

## Play

Open `index.html` in a modern browser.

If your browser blocks local scripts (or you want the nicest experience), run the
tiny bundled server instead:

```powershell
powershell -ExecutionPolicy Bypass -File serve.ps1
```

Then visit <http://127.0.0.1:4173>.

## The games

| Game | Skill | What you do |
| --- | --- | --- |
| 🧩 Sequence Sorter | Logic / algorithms | Put the steps of classic algorithms in the right order |
| 🐞 Bug Hunter | Debugging / syntax | Find the one broken line in six short programs |
| 🤖 Block Coder | Logic / algorithms | Program a robot through four mazes, collecting gems |
| 🔮 Output Oracle | Syntax / semantics | Predict exactly what a snippet prints |

Plus a **Playground** — a local JavaScript sandbox with examples, `Ctrl` + `Enter`
to run, and friendly error output.

## Progress

- XP and levels: 100 XP per level.
- 9 achievements, awarded automatically.
- Replaying a quest still earns XP.
- Reset everything from **Trophies → Reset progress**.

## Structure

```
index.html          Markup and page views
styles.css          All styling (dark theme, responsive, reduced-motion aware)
js/store.js         Persistent state (XP, plays, trophies)
js/ui.js            DOM helpers, sounds, toasts, confetti, result screen
js/achievements.js  Trophy definitions and unlock checks
js/games/*.js       The four games
js/playground.js    The JavaScript sandbox
js/main.js          Router, HUD, game cards, modal, achievements page
serve.ps1           Optional local static server
```

## Notes

- The playground uses `new Function` locally; it is a learning toy, not a
  security sandbox. Don't paste code you don't trust.
- Sounds are generated with the Web Audio API and can be muted from the header.
- Confetti and animations respect `prefers-reduced-motion`.
