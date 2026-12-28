# Narrow Gate JC Bible Games

- **[▶ Play Bible Trivia Game](https://narrowgatejc.com/bible-trivia-game/)**
- **[▶ Play Daily Bible Word Puzzle](https://narrowgatejc.com/daily-bible-word-puzzle/)**
- **[▶ Play Gospel Bible Quiz](https://narrowgatejc.com/gospel-bible-quiz/)**
- **[▶ Play Scripture Memory Trainer](https://narrowgatejc.com/scripture-memory-trainer/)**
- **[▶ Play Christian Word of the Year](https://narrowgatejc.com/christian-word-of-the-year/)**
- **[▶ Play Christmas Bible Quiz](https://narrowgatejc.com/christmas-bible-quiz/)**

[![License: MIT](https://img.shields.io/github/license/davidsandyofficial/narrow-gate-jc-bible-games)](LICENSE) [![Live games](https://img.shields.io/badge/games-play%20live-brightgreen)](https://narrowgatejc.com/bible-tools/) [![Site](https://img.shields.io/badge/site-narrowgatejc.com-1f6feb)](https://narrowgatejc.com/)

Part of [narrowgatejc.com](https://narrowgatejc.com/).

Six free Bible games and quizzes from Narrow Gate JC. Scripture comes from the public-domain Berean Standard Bible (BSB).

## Games

| Game | What it does | Source |
| --- | --- | --- |
| [Bible Trivia Game](https://narrowgatejc.com/bible-trivia-game/) | 148 questions, a daily challenge, endless mode and printable group quizzes. | [`bible-trivia-game/`](bible-trivia-game/) |
| [Daily Bible Word Puzzle](https://narrowgatejc.com/daily-bible-word-puzzle/) | Guess the 5-letter Bible word in six tries, then read its verse. | [`daily-bible-word-puzzle/`](daily-bible-word-puzzle/) |
| [Gospel Bible Quiz](https://narrowgatejc.com/gospel-bible-quiz/) | 34 questions on Matthew, Mark, Luke, John, the parables and miracles. | [`gospel-bible-quiz/`](gospel-bible-quiz/) |
| [Scripture Memory Trainer](https://narrowgatejc.com/scripture-memory-trainer/) | Memorize verses by fading words, typing first letters or filling in blanks. | [`scripture-memory-trainer/`](scripture-memory-trainer/) |
| [Christian Word of the Year](https://narrowgatejc.com/christian-word-of-the-year/) | A five-question quiz that matches you with one of 24 words. | [`christian-word-of-the-year/`](christian-word-of-the-year/) |
| [Christmas Bible Quiz](https://narrowgatejc.com/christmas-bible-quiz/) | A 35-question written quiz with answers and verses. | [`christmas-bible-quiz/quiz.md`](christmas-bible-quiz/quiz.md) |

## Run them locally

```bash
git clone https://github.com/davidsandyofficial/narrow-gate-jc-bible-games.git
cd narrow-gate-jc-bible-games
python3 -m http.server 8000
```

Then open any game folder in your browser, for example http://localhost:8000/bible-trivia-game/.

Each playable game has its own `index.html`, `style.css` and `script.js`. They're plain HTML, CSS and JavaScript with no build step. Question and verse data sits in JSON files beside each game. The Christmas quiz is a written quiz, so it's saved as `quiz.md`.

## Attribution & Embedding

If you host, fork, or embed these games, please keep the visible attribution link to the original live page on my site. When you embed one in an iframe, add the matching credit below the iframe:

**Bible Trivia Game**

```html
<p><a href="https://narrowgatejc.com/bible-trivia-game/">Bible Trivia Game</a> by David Sandy, originally published on <a href="https://narrowgatejc.com/">narrowgatejc.com</a>.</p>
```

**Daily Bible Word Puzzle**

```html
<p><a href="https://narrowgatejc.com/daily-bible-word-puzzle/">Daily Bible Word Puzzle</a> by David Sandy, originally published on <a href="https://narrowgatejc.com/">narrowgatejc.com</a>.</p>
```

**Gospel Bible Quiz**

```html
<p><a href="https://narrowgatejc.com/gospel-bible-quiz/">Gospel Bible Quiz</a> by David Sandy, originally published on <a href="https://narrowgatejc.com/">narrowgatejc.com</a>.</p>
```

**Scripture Memory Trainer**

```html
<p><a href="https://narrowgatejc.com/scripture-memory-trainer/">Scripture Memory Trainer</a> by David Sandy, originally published on <a href="https://narrowgatejc.com/">narrowgatejc.com</a>.</p>
```

**Christian Word of the Year**

```html
<p><a href="https://narrowgatejc.com/christian-word-of-the-year/">Christian Word of the Year</a> by David Sandy, originally published on <a href="https://narrowgatejc.com/">narrowgatejc.com</a>.</p>
```

**Christmas Bible Quiz**

```html
<p><a href="https://narrowgatejc.com/christmas-bible-quiz/">Christmas Bible Quiz</a> by David Sandy, originally published on <a href="https://narrowgatejc.com/">narrowgatejc.com</a>.</p>
```

## License

MIT. See [LICENSE](LICENSE).
