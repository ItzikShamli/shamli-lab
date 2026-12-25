# Shamli Lab — Plan

## The repo
- GitHub: https://github.com/ItzikShamli/shamli-lab (public)
- Hosted free with GitHub Pages, from branch `main`, root folder
- Live link: https://itzikshamli.github.io/shamli-lab/

## Structure
```
shamli-lab/
├── index.html              ← home page listing everything (more apps may come later)
├── green-scientist/        ← second lab: המדען הירוק (science class companion)
│   └── modules/            ← one file per weekly class
└── learning-lab/
    ├── index.html          ← list of learning games
    ├── fun-with-math/      ← the first game
    └── fun-with-english/   ← English words for both kids (levels, not users)
```

Each game is its own small app in its own folder. Don't make one big game that does everything.

## Tech
- Plain HTML, CSS and JavaScript. No build step, no frameworks, no npm.
- Works offline (a PWA with a service worker and a manifest), so it can be added to the iPad Home Screen and played with no internet.
- When a new version ships, make sure the iPad picks it up (bump the service worker cache version).

## Who plays
- Kids, starting with two kids aged 4 and 6.
- THEY CAN'T READ. No words on screen that they need to understand. Use only pictures, numbers, dots or objects, sounds and animations.
- Adult-only screens (creating a profile, the parent screen) may use words.

## Device
- iPad mini only, held sideways (landscape), opened full screen from the Home Screen.
- Huge buttons with plenty of space between them.
- Safari quirk: sound only plays after the first tap, so start with a big "play" button.

## Voice
- **Hebrew**, using the iPad's built-in voice (the browser's speech API). Numbers are spoken as Hebrew words.
- Every question is read out loud, and a speaker button replays it.
- Prefer an "Enhanced" or "Premium" Hebrew voice (e.g. Carmit Enhanced) when the iPad has one.
- Only the voice is Hebrew. The parent screens stay in English.

## The first game: Fun With Math (`learning-lab/fun-with-math/`)
- **Profiles (decided):** the game is meant to be shared, so there are no built-in kids. Anyone can create their own profile: enter a name, pick a picture, and pick a starting level. Creating a profile is an adult task, behind the adult math question.
- Each kid taps their own picture to start. That picks their level and their coin jar.
- Little level (about age 4), 4 steps, new kinds open up as they go:
  - how many? (later also scattered, not in rows) · which side has more / fewer · find the dots for a number
  - which number is bigger / smaller (🐘 / 🐭) · what number comes next · which number is missing
  - one more came / one went away · adding up to 5 with pictures · quick look (dice dots for 2 seconds, then 🙈)
  - picture patterns (AB, AAB, ABB, ABC)
- Big level (about age 6): adding and taking away, up to 10 first, then up to 20, mixed with:
  - odd or even (dots lined up in pairs: does one stay alone?)
  - number patterns (counting by 1, 2, 5, and backwards) and picture patterns (ABC, AABB, ABBC)
- The same kind of question never comes twice in a row.
- Geometry: later, as its own game in the Learning Lab (not inside Fun With Math).
- It gets harder on its own when they keep getting answers right.
- Every number shows next to the matching number of dots or objects.

## Coins (pretend money for home rewards, no real money)
- Coins per question: 1 if right on the first tap, ½ if right after one wrong tap, 0 after two or more wrong taps. Plus a bonus for finishing a round. Coins can be halves (shown as 12½).
- Prize list (prices — buying a prize takes the coins out of the jar):
  - 🍦 Ice cream = 100 coins
  - 🎮 Pokémon game = 200 coins
  - 🧱 Lego game = 300 coins
- Kids see the prize list as pictures after each round, each with a bar filling up with their coins.
- Each prize's picture can be changed on the parent screen: pick an emoji, type any emoji, or use a photo from the iPad (shrunk and saved on the iPad).
- Each profile has its own coin jar, saved on the iPad.
- A parent screen, locked behind an adult math question (like 7 × 8), where a parent spends coins on home rewards and sets prices (for example: ice cream = 10 coins).

## Take-away picture
- The sum is on top. Below it is ONE picture of the first number: the ones that stay, and the ones taken away in a red dashed box (red matches the red number being taken away). After a moment the taken-away ones hop and fade with a red ✕, so what's left is easy to count.

## Decisions log
- v1.3.1: dropped the "same (=)" question; too hard to explain to a 4-year-old and the answer was too obvious.
- v1.3 (same PR as 1.2): many more kinds of questions for both levels (see above).
- v1.2: half coin on the second try, none after that; prize pictures can be any emoji or a photo.
- v1.1: voice in Hebrew (parent screens stay English); prize list 100/200/300 as prices; clearer take-away picture.
- Game name: **fun-with-math** → https://itzikshamli.github.io/shamli-lab/learning-lab/fun-with-math/
- Kid pictures: each user creates their own profile (name + picture), so the game can be shared.

## How we work
- Test only on the iPad, using the live GitHub Pages link.
- Work on a branch and open a pull request. The owner merges it, then tests on the iPad.
- Test what we can before opening the PR (check the JavaScript runs with no errors).

## Second lab: Green Scientist (`green-scientist/`) — המדען הירוק
- For parents and kids together, after the weekly science class (the 6-year-old's חוג). The teacher's weekly summary becomes a **module**.
- **Hebrew, right-to-left. No voice**: parents read to the kids.
- Fits **iPad mini and phones** (portrait and landscape). Works offline (its own Home Screen app).
- Each module has six parts:
  - 📖 **לומדים**: illustrated cards, one at a time, each with a question to ask the child
  - 🎮 **משחקים**: sorting, ordering, matching, and interactive simulations
  - ❓ **חידון**: 15+ questions with an explanation after each answer, stars and best score
  - 🏠 **ניסויים בבית**: experiments to do together (materials, steps, questions, why it happens, safety)
  - 🚀 **העשרה**: enrichment for the curious (real NASA photos when online)
  - 💬 **מדברים על זה**: open questions for talking, with hints for parents
- Things the kids build in class are used for questions, not as tasks.
- Modules so far:
  1. Space and Mars (כוכב/כוכב לכת, Mars, geodesic dome)
  2. Boomerang: Newton's third law (action/reaction, helicopter tail rotor, boomerang)
  3. Dry ice (states of matter, CO₂, sublimation, fog and cloud bubbles, safety). Home experiments never use dry ice.
  4. Light (why light matters, how we see, mirrors and angles, colors, invisible light, kaleidoscope)
  5. Vacuum (air pressure, vacuum and low pressure, candle in a jar, plunger, lungs, Venturi ping-pong cannon, straw challenge, astronaut suit)
  6. Electric circuit (atoms, nucleus and electrons, electricity as electrons moving from crowded to less crowded, closed and open circuits, bulb and buzzer, conductors and insulators, safety)
  7. Hovercraft (air cushion, lift fan and thrust fan, friction, Newton's third law again, the CD hovercraft from class)
  8. Lightning and thunder (static electricity in clouds, discharge, thunder, flash-to-bang counting, tallest object and lightning rods, storm safety, plasma ball, the tangled-pipes game from class)
- **🛂 Scientist passport** (`#/passport`): a stamp for each class, earned when all learn cards are read, the quiz has at least 2 stars, and one home experiment is marked done. A celebration when a new stamp is earned, a space for the child's name, and a printable passport; when all classes are stamped, a printable scientist certificate.
- **🗺️ Science map** (`#/map`): the classes as circles, linked by big ideas (Newton, air and pressure, electricity, light, states of matter, space). Tap a class, an idea, or the symbol on a line to read how they connect. Each class page shows "related to…" chips. The links live in `green-scientist/connections.js`: add links when adding a class (a test checks every class is on the map).
- The class logo (המדען הירוק – חוגים וסדנאות מדע וסביבה) is shown on every page: the full logo on the lab's home page, and a logo strip above the header on every other page (tapping it goes home). Files: `green-scientist/img/`.
- Modules link to each other where it fits (Mars has dry ice at its poles; Newton also studied light; plants use CO₂ and light).
- **Adding next week's class:** copy a file in `green-scientist/modules/`, change the content (new simulations go in a new `sims-N.js`), add its `<script>` line to `green-scientist/index.html` and its path to `FILES` in `green-scientist/sw.js`, bump the version (`engine.js` + `sw.js`), then run `node tests/green-scientist.test.js`.


## Third game: Fun With English (`learning-lab/fun-with-english/`)
Link: https://itzikshamli.github.io/shamli-lab/learning-lab/fun-with-english/

- **For:** both kids (5.5 and 3.5), one game, **no users**. Pick a level: 🐣 Little or 🦁 Big. Each level keeps its own word memory.
- **Voice:** English only (the iPad's English voices are good). Grown-up screen in English, with Hebrew meanings of each word.
- **What makes it stick:**
  - Listen first: hear the word, show you understood by tapping. Body words say "touch your nose!", actions say "jump! can you jump?" (the kids move).
  - **Spaced repetition:** each word has a box 0–5. Right on a due day → up one box, next review after 0/1/2/4/8/16 days. Wrong → down two boxes, back tomorrow. Box 2+ = learned, box 4+ = ⭐.
  - **The house** (shared by both kids): 6 rooms (bedroom, bathroom, playroom, kitchen, living room, yard). Learned words appear in their room; tap to hear them. No coins: the house is the reward.
  - **Short sessions:** ~9 rounds (Little) / ~13 (Big), then "see you tomorrow". Grown-ups can set short/normal/long.
  - **Say it (🎤):** after meeting a word, and in "What is this?" rounds, the child records 2 seconds, hears their own voice, then the model voice. Nothing is saved or sent. Can be turned off.
- **Little:** 55 words, 2 pictures, 2–3 new words a session.
- **Big:** +50 words (actions acted out by a bunny, in/on/under the box, hot/cold, more colors, numbers to 10, feelings, clothes), 3 pictures, 3 new words a session. Little-level words are **quick-checked** first: right the first time = known, not taught. Phrase rounds once parts are learned: "Touch the blue balloon", "Show me three apples", "Show me two red stars".
- **Code:** `logic.js` (words, levels, grading, session builder; tested in `tests/fun-with-english.test.js`), `app.js` (screens, voice, mic, house). Adding words: add a line in `logic.js` in teaching order (`T(room, level, id, hebrew, emoji)`), bump the version in `app.js` and `sw.js`, run the tests.
- v1.0.0: first version.
