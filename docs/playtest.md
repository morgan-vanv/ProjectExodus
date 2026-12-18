# Playtest script

A playtest is for finding what to change. This sheet helps get feedback specific enough to act on: what happened, where, when and what the player expected instead. After the session, the notes are turned into GitHub issues (see *After the session*). The sheet is the same every time so sessions can be compared.

Good feedback names a moment ("at 6:40 I didn't know why the farm stopped"). Vague feedback ("it was a bit confusing") is a cue to ask "when?" and "show me".

## Before

- **Which build:** the live game (`/ProjectExodus/`) unless the session is testing something on a preview. Write down the build named at the foot of the menu (☰).
- **The machine:** what they play on (computer or tablet, browser, mouse, trackpad or touch). Performance is only noted during the demo, not fixed.
- **The run:** a new colony on the Lone island (the fair start), sound on, nothing changed in the menu. No dev mode.
- **How long:** 30 to 45 minutes, or until the run ends. Stop sooner if they want to stop, and note when: wanting to stop is a finding too.
- **Ask, and write down:** have they played Tidefall before? How often do they play games like it (colony, city, incremental)?
- **Transcript:** ask "OK if I transcribe our call? Only Charles and I read it, and the audio isn't kept." If yes, start `python3 tools/playtest-listen.py <name>` (see *Transcript* below) before they start, so the yes is its first line.
- **Tell them only:** "Play as you like and think out loud. I won't help unless you're stuck for a minute or more." Don't explain the rules or the goal.

## Watch, don't help

Write each note with the game clock beside it and what was on screen, so it can become an issue without the player there. Look for:

- the first thing they point at or ask about;
- the row of buildings at the bottom: what they look for there, which tab they open first, where they hesitate, and anything they never find;
- where they stall (nothing built for a minute or more), what they were trying to do and what got them going again;
- any word on a card they ask about or read wrongly;
- anything they expected to work that didn't ("why can't I build here?");
- when they first notice the warming, the sea, and the ship panel;
- each event: did they see it, and did it change what they did?
- each decision card: how long they took, what they picked and why (ask, if they don't say);
- the first upgrade, the first research and the first cluster;
- anything that looked like a bug. Take a screenshot, and at the end use *Send feedback* in the menu to save the run;
- any stutter or slowdown, and when.

If you had to help, write down what you said and when: each one is a gap in what the game teaches.

## After: questions

Ask in this order and write the answers in their words. Don't lead. When an answer is vague, ask "when was that?" and "what did you expect to happen?" Each question says what it is for.

1. **What did you think you were meant to do, in the first ten minutes?** Whether the opening teaches the goal.
2. **Was there a moment you didn't know what to do next? What did you try?** Gaps in what the game teaches, and where.
3. **Was there a word or a number on a card you didn't understand?** Card wording.
4. **Was there a stretch where you were waiting with nothing to do? Or a stretch that was too much at once?** Pacing, and where in the run.
5. **Which event do you remember? Did it change what you did?** Whether events are seen and matter.
6. **Which choice was hard? Which felt like it didn't matter?** Decisions worth keeping and ones to cut or sharpen.
7. **Did you ever run out of room for something? What did you do about it?** Storage caps (#53).
8. **When did you notice the world warming? Did it change how you played?** Whether the warming reads and bites.
9. **What was the ship for, and how far did you get toward it?** Whether the way out is clear.
10. **The row of buildings at the bottom: was there something you looked for there and couldn't find, or found somewhere you didn't expect?** The build tray, which neither of us is happy with yet. Ask them to show you. Every tester plays the tray on the build they were given first (tray A: tabs, always open). Tray B (build from the tile: a slim bar, a Build sheet, and Build here on a tile's card, at `/ProjectExodus/tray-b/`) is an experiment to learn from, not a contender: if there's time, let them try it for five minutes at the end and ask which they'd keep, and why.
11. **What did you notice about the sound and the music? Was there a moment it stood out, or got in the way?** The audio, which is new.
12. **Was there something you wanted to do that the game wouldn't let you?** Missing tools and wrong limits.
13. **Would you play again? What would you try differently next time?** Whether it has a second run in it, and what pulls them back.
14. **If you could change one thing, what would it be?** Their top priority, in their words.

## Then score it, 1 to 5

Ask for a number on each, and why for any 1 or 5. Scores show a trend across sessions; the reasons are what become issues.

- Fun
- Clear (I knew what to do)
- Pace (1 too slow, 3 right, 5 too fast)
- Want to play again

## After the session: turn the notes into issues

Raw notes, transcripts and run files stay out of the repository (they name players). Each session gets its own folder in the Playtests folder in the shared Drive, filed by hand:

```
Playtests/
  Playtest scores                  one row per session, with a link to its folder
  2026-12/
    2026-12-18 Sam watched main-a1b2c3d/
      Notes            copied from the notes template
      report.md        the Send feedback text
      run.json         the run file: the island, and a tape that plays the run back
      transcript.txt   watched sessions only
```

The folder name is the date, the player's first name or a nickname, `watched` or `solo`, and the build (branch and sha, from the menu). The notes are headed with who ran it, what they played on, how long they played and how the run ended. Older run files are in the Saves folder. Anyone can ask for their sessions to be deleted: it is one folder each.

**Transcript.** `tools/playtest-listen.py` (Linux; needs ffmpeg and faster-whisper on Python 3.12: the script's first lines say how) listens to what the computer plays (the call) and to the mic until Ctrl+C, then writes `transcript.txt` with the clock time and who spoke, and deletes the audio (`--keep-audio` keeps it; delete it after 90 days). It writes into `~/Playtests/<date> <name> watched/`, ready to drag into Drive. `--file` transcribes a recording made some other way. With three or more in the call, live listening can only tell you from the call; for a line per person, record with Craig (a Discord bot that keeps each person as their own track) and pass its unzipped multi-track download with `--dir`.

**The run tape.** A run file made on a build carries a tape of the whole run: what was built, chosen and clicked, each on its step, with the clock time. In dev mode (type "uganda"), *Play back a run file…* plays it back: Space plays, *Next action* steps to the player's next move, *Go* jumps to a game time. The transcript's clock times and the tape's trail line up, so "12:34, why did my farm stop?" can be found in the run. A tape plays back on the build that made it: each live build is kept as a release (`build-<sha>`) on GitHub for that.

Then, within a day or two:

1. **Pull out the findings.** A finding is one thing that should change, with the evidence: what happened, at what game time, what the player said or expected.
2. **Look for an issue that already covers it.** If there is one, add a comment with the new evidence and the session's date. A count of players who hit the same thing is how an issue earns its place.
3. **Otherwise open one.** One finding to an issue, titled by what should change. Quote the player, give the game time, and link the notes. Label it `bug`, `balance` or `enhancement`, plus `playtest` if only more playing can settle it.
4. **How much evidence:** a bug, a stall or a word nobody understood is enough from one player. A matter of taste ("too slow", "I don't like the music") waits for a second player who says the same, unless it is the answer to question 14.
5. Note the four scores in the session's document and add a row to the Playtest scores sheet in the same folder; a falling score is worth an issue of its own.

## Playing on their own

A friend playing without anyone watching (for example from the Discord) gets the same run settings and plays for at least 30 minutes. Whenever something goes wrong or surprises them, and once at the end, they use **Send feedback** in the menu: it copies a report with the build, the game time and the newest of the journal, and saves the run to a file. The file holds a replay of the run (what they built and clicked, never what they typed), which plays back in dev mode. They paste the report into a new post in the **#playtest-feedback** forum, attach the file, and answer questions 1, 2, 10, 11, 13 and 14 and the four scores in the same post. Whoever reads the post files it like any other session, marked "unwatched".
