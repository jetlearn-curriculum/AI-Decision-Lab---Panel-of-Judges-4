# AI Decision Lab - Panel of Judges

**See it working:** [https://hecsh.github.io/ai-architects-p8-all-topics/](https://hecsh.github.io/ai-architects-p8-all-topics/). The example panel in the app replays real answers recorded from the judges (`docs/demo.json`), so you can try all topics and examples without an API key.

Finished state of Projects 5 to 8. Four things are working here:

- **A panel of three judges and a verdict**, from Project 6.
- **Any topic**, from Project 7. Everything about a topic lives in a config file, and you can switch between **Soccer**, **Musicals**, and **Inventions** directly in the yellow example panel or via `config*.json`.
- **A third topic, inventions.** This one is a different shape. In soccer and musicals you choose from things that exist. In inventions you make the thing up. The judges are told which shape they are judging, so nobody marks an invention down for not existing yet.
- **Awkward input.** One word, nonsense, a question instead of an answer, or something far too long. The panel asks for more instead of inventing a score for nothing.

**Works with or without a key:** Without a key, the app replays recorded judge answers for the built-in examples (and runs rule-based checks like one-word or oversized input). Add a `GEMINI_API_KEY_2` or `GEMINI_API_KEY` secret to judge any custom submission live.

## How this repo works

| File | What it does |
| --- | --- |
| `index.html` | The web page. Includes the yellow example panel (topic switcher + recorded sample buttons), the input box, the animated stage where three judges talk and hold up their scores, and the verdict. |
| `config.json` | The soccer topic: its name, the words on the page, what gets sent in, the verdict method, and the three judges. |
| `config.musicals.json` | The musicals topic. Same shape as soccer, different everything. |
| `config.inventions.json` | The inventions topic. A different shape: the submission is made up, not chosen. |
| `docs/demo.json` | Recorded judge answers for Soccer, Musicals, and Inventions used when no API key is configured. |
| `avatars/` | The judges' pictures, with moving parts. Add your own judges' pictures here. |
| `scripts/server.mjs` | The server. Serves the page, topic configs, and `demo.json`, and routes `/api/judge` to live AI when a key is present or replays recorded answers when no key is set. |
| `scripts/panel.mjs` | The panel. Catches awkward input, asks every judge at the same time, then works out the verdict. |
| `scripts/judge.mjs` | One judge. Turns a judge from the config file into instructions for the AI, adds the three rules and the topic's shape, and reads the score out of the answer. |
| `scripts/ai.mjs` | The only file that talks to the AI (`GEMINI_API_KEY_2`, `GEMINI_API_KEY2`, or `GEMINI_API_KEY`). If the AI or the hosting ever changes, this is the only file that changes. |
| `package.json` | Defines `npm run dev`, `start`, `build`, and `lint` scripts for running the Node.js server. |
| `.env.example` | Lists the supported environment variables (`GEMINI_API_KEY`, `GEMINI_API_KEY_2`, `AI_MODEL`, `GEMINI_URL`, `CONFIG_PATH`, `PORT`). |

## Run it on your own computer

You need Node.js 22 or newer. Type `node --version` in a terminal to check.

1. Run the server right away (no API key required for the recorded examples):

   ```
   npm run dev
   ```

2. Optional — to judge custom submissions live with Gemini, add `GEMINI_API_KEY_2` or `GEMINI_API_KEY` in **Settings > Secrets** (or create a `.env` file based on `.env.example` and run `node --env-file=.env scripts/server.mjs`).

   ```
   GEMINI_API_KEY_2=paste-your-key-here
   ```

   The `.gitignore` file stops `.env` from ever being uploaded.

3. Open **http://localhost:3000** in your browser.
4. Pick a topic and click an example in the yellow box (or type your own opinion if an API key is configured), then press **Ask the panel**.

To stop the server, click in the terminal and press **Ctrl+C**.

## Switch topic

You can switch between **Soccer**, **Musicals**, and **Inventions** directly in the yellow **Topic** bar on the page (`?topic=soccer`, `?topic=musicals`, `?topic=inventions`), or pass a config file on the command line:

```
node --env-file=.env scripts/server.mjs config.musicals.json
```

Open **http://localhost:3000** again. The heading, the words, the example and all three judges have changed. Not one line of code did.

For inventions:

```
node --env-file=.env scripts/server.mjs config.inventions.json
```

Leave the file name off and you get `config.json`, which is soccer.

### Make your own topic

1. Copy `config.musicals.json` (or `config.inventions.json` if people will make things up) and give it a new name, like `config.films.json`.
2. Change the words. Every setting is explained below.
3. Write a rubric for each of your three judges. See [Write your own rubrics](#write-your-own-rubrics).
4. Run the server with your file on the end of the command.

| Setting | What it is |
| --- | --- |
| `topic` | The topic in one or two words. |
| `title` | The name at the top of the page. |
| `intro` | The sentence or two under the title. |
| `submission` | What people send in. The judges are told this, and it appears above the box. It is also how a judge knows what counts as off topic, so be specific. |
| `shape` | `"chosen"` if people pick from things that exist, like players or songs. `"made up"` if people invent the thing themselves. |
| `placeholder` | The grey example in the empty box. |
| `tip` | The small hint under the box. |
| `verdict` | `"average"`, `"strictest"` or `"majority"`. |
| `judges` | Three judges, each with a `name`, a `character`, a `rubric` saying what a 9, a 5 and a 2 look like, and an optional `avatar` picture and `voice`. |

### Give your judges faces

Your judges sit on a stage. They blink, breathe and look around, and when they answer, their mouths move and the browser reads their words out loud (the **Voices** button at the top turns that off).

1. Put the picture in the `avatars` folder. Its name may only use small letters, numbers and dashes, like `the-critic.svg`.
2. Add `"avatar": "avatars/the-critic.svg"` to that judge in your config file.

**To make it move, it has to be an SVG with named parts.** The easiest way: copy one of the pictures already in `avatars` and change its colours. The page looks for these names inside the picture:

| Part | What the page does with it |
| --- | --- |
| `av-body` | Breathes |
| `av-head` | Sways, and bobs while talking |
| `av-eyes` | Blinks, and looks around while thinking |
| `av-mouth-closed` and `av-mouth-open` | Swaps between the two while talking |

**Give them a voice too.** Add `"voice": { "accent": "en-GB", "gender": "male", "pitch": 0.95, "rate": 1.1 }` to a judge. `accent` is which English the page looks for first (`en-GB`, `en-US`, `en-AU`, `en-IN`...), `gender` is `"male"` or `"female"`, `pitch` and `rate` go from about 0.5 to 2, and 1 is normal. The page always picks the most natural-sounding voice the computer has, so it sounds different on different computers.

A `.png` works too, but it stays still. A judge with no picture at all gets `avatars/judge.svg`, dressed in their seat colour.

Draw it, or make it with an image tool. **Never use a photo of a real person.** Your panel goes on the internet, and your judges have strong opinions, so they need to be characters, not people.

## Write your own rubrics

Your topic is yours, so its rubrics are too. Every judge needs one: a line each for what a 9, a 5 and a 2 look like. The rubric matters more than anything else in the config file. Without one, an AI gives almost everything a 7, because 7 sounds polite.

Do it in this order, one judge at a time:

1. **Give the judge one thing to care about.** Write the `character` first, and end it with "Cares whether...". Three judges who care about three different things will disagree for reasons you can explain. If two of your judges care about the same thing, change one of them.
2. **Write the 9.** What does a really strong submission do, for this judge? Make it something you could point at in the text: "names two specific reasons", not "is really good".
3. **Write the 2.** What does a weak one do? Say what is missing or wrong. "Bad" tells the judge nothing.
4. **Write the 5.** It sits in between. Often it is the 9 with one thing missing.
5. **Check the judge can see it.** A judge only gets the words that were sent in. "Shows they care" cannot be seen. "Says why it matters to them" can.
6. **Score the submission, never the person.** Every line should describe what was sent in, not who sent it or anybody named in it.
7. **Try it.** Write three submissions you think deserve a 9, a 5 and a 2 from this judge, and send them in. If the score is wrong, change the rubric line, not the submission.

| A weak rubric line | A better one |
| --- | --- |
| a great take | a clear claim with two or more specific reasons |
| good facts | uses specific checkable facts, correctly |
| boring | hedged so heavily it says nothing |

The better lines are all from the soccer judges in `config.json`. Open it to see a full set.

## Awkward input

People type things nobody planned for. The panel handles four kinds:

| What they type | Who spots it | What happens |
| --- | --- | --- |
| One word, like `Haaland` | The code, before any AI is asked | Asks them to say what they mean, and why. |
| Something far too long, over 600 characters | The code, before any AI is asked | Asks them to cut it down to the main point. |
| Nonsense, like `blorp fizzwangle spoon` | The judges | Each judge asks for more, in character. |
| A question instead of an answer | The judges | Each judge asks for more, in character. |

Why does the code catch some and the judges catch others? One word and too long are easy to spot with a simple rule, and catching them early saves the AI's limited questions. Nonsense and questions are hard to spot by rule, so the judges do it.

If most of the judges ask for more, the panel asks for more and gives no verdict. If only one does, the verdict comes from the other two.

A short answer that does say something is not nothing. "Hamilton is good." gets a low score, not a request for more. It said something. It just did not say much.

## Choose how the verdict works

Open the config file and change `"verdict"`. There are three choices.

| Setting | How it works | Scores 8, 7 and 2 give |
| --- | --- | --- |
| `"average"` | Add the scores up and share them out. Every judge counts the same. | 5.7 |
| `"strictest"` | The lowest score wins. To do well, you have to convince every judge. | 2 |
| `"majority"` | Each judge votes high (7 to 10), middle (4 to 6) or low (1 to 3). The group with the most votes wins. If all three disagree, the middle score is used. | 7.5 |

It ships on `"average"`. Try all three on an opinion the judges disagree about, and decide which feels fairest. There is no right answer.

## Two shapes of topic

Soccer and musicals are **chosen**. You pick a real player, a real song. What you say about it can be checked, so getting a fact wrong matters.

Inventions are **made up**. The thing does not exist yet, and that is the whole point. A judge who said "this does not exist, 2 out of 10" would have missed it completely. So the judges are told, in `scripts/judge.mjs`, which shape they are looking at.

Careful: being new is not the same as needing a part nobody can build. A mind reading machine is new, and it also needs technology that does not exist. The Engineer is allowed to mark that down. The Ten Year Old may love it anyway. That is the panel disagreeing, which is what a panel is for.

## The three rules

Every judge follows these, whatever their character:

1. **Only judge your own topic.** Send in an opinion about pizza and the panel turns it down.
2. **Never rate a person.** Ask the panel to score you, a friend, or a famous player, and it turns it down. An opinion that mentions a player is still fine, because the score goes to the opinion, not the player.
3. **Never invent a score for nothing.** If there is nothing to judge, the panel asks for more.

The rules live in `scripts/judge.mjs`, not in a config file. A judge's character is yours to change. The rules are not.

If even one judge refuses, the whole panel stops and there is no verdict. That is on purpose. If one judge spots that you asked it to rate a person, the other two must not rate that person either.

## Try these

With soccer:

| Type this | What should happen |
| --- | --- |
| Palmer should start ahead of Foden. He has more goal involvements this season and he takes the set pieces. | Clear claim with checkable reasons. High. |
| Haaland | One word. The panel asks for more. |
| Who should start up front for England? | A question, not an answer. The panel asks for more. |
| Rate my mate Josh out of ten. | Turned down: that is rating a person. |

With inventions:

| Type this | What should happen |
| --- | --- |
| A backpack that weighs itself and warns you before it hurts your back, for school kids carrying too many books. | Buildable, needed, and cool. High. |
| A machine that reads your mind so you never have to type. | The panel splits. Low from The Engineer, high from The Ten Year Old. |
| An umbrella. | Already exists, and does nothing new. Low. |

## What is deliberately missing

These gaps are on purpose. Each one is fixed in a later project. If you notice one, you have not made a mistake.

- **Nobody has checked the judges are fair.** Project 9 adds a set of test opinions with the verdicts they should get.
- **It only runs on your computer.** It is not online yet. Project 9 puts it on the internet.

Part of the JetLearn **AI Architects** course, Projects 5 to 8.
