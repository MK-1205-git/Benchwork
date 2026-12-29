# Benchwork

A 3D virtual physics laboratory for practising the practical papers of Cambridge O Level Physics (5054) and AS Level Physics (9702).

You work at a lab bench in first person. A gloved hand follows your pointer, pinches what you drag and holds the stopwatch. You take your own readings, fill in a results table, plot a graph and get marked point by point.

Benchwork is independent. It is not connected with or endorsed by Cambridge. All questions, diagrams and marking points are original.

## What is in it

- Two courses, O Level and AS Level, each split into topics
- Three difficulty modes: Learn (steps, hints, instant marking), Practice (no guides) and Exam (timed, marked at the end)
- 14 experiments with hidden apparatus values that change every attempt
- 8 instrument drills: metre rule, vernier calipers, micrometer, measuring cylinder, thermometer, protractor, analogue ammeter, newton meter
- 12 skill lessons, each with a skill test, and a bank of topic questions
- 4 planning questions and timed 40-mark mock papers
- Progress by skill, saved in the browser

## Run it on your computer

It is a static site with no build step. Serve the folder with any web server:

```
python3 -m http.server 8000
```

Then open http://localhost:8000 in a browser. Opening `index.html` directly from disk does not work, because browsers block module scripts loaded from `file://`.

## Deploy it with GitHub Pages

1. Push this folder to a public GitHub repository.
2. In the repository, open Settings, then Pages.
3. Under "Build and deployment", set Source to "Deploy from a branch", choose `main` and `/ (root)`, then Save.
4. After a minute or two the site is live at `https://<your-username>.github.io/<repository-name>/`.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page, styles and layout |
| `app.js` | Screens: courses, topics, papers, graph paper, quizzes, settings |
| `engine.js` | 3D engine: room, camera, input, materials, apparatus models, circuit solver |
| `hands.js` | First-person hands: poses, reaching, holding |
| `hands.json` | The two rigged hand models |
| `experiments.js` | The experiments and instrument drills: physics, questions and marking rules |
| `marking.js` | Marking functions for tables, graphs, gradients and written answers |
| `lessons.js` | Skill lessons, planning questions and the topic question bank |

The page loads three.js and two fonts from public CDNs, so it needs an internet connection.

## Limits to know about

- Written answers are matched by key ideas. The marker can miss a good answer, so students can award a mark themselves after comparing with the model points.
- Progress is stored in the browser only. There are no accounts.
- It supports real lab time with a teacher and does not replace it. A physics teacher should check the content before students rely on it.

See `THIRD_PARTY.md` for the licences of the libraries and models used.
