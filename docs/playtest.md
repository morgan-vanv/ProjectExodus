# Playtest script

A playtest is for finding what to change. This sheet helps get feedback specific enough to act on: what happened, where, when and what the player expected instead. After the session, the notes are turned into GitHub issues (see *After the session*). The sheet is the same every time so sessions can be compared.

Good feedback names a moment ("at 6:40 I didn't know why the farm stopped"). Vague feedback ("it was a bit confusing") is a cue to ask "when?" and "show me".

## Before

- **Which build:** the live game (`/ProjectExodus/`) unless the session is testing something on a preview. Write down the tab title, which names the commit on a preview.
- **The run:** a new colony on the Lone island (the fair start), sound on, nothing changed in the menu. No dev mode.
- **How long:** 30 to 45 minutes, or until the run ends. Stop sooner if they want to stop, and note when: wanting to stop is a finding too.
- **Ask, and write down:** have they played Tidefall before? How often do they play games like it (colony, city, incremental)?
- **Tell them only:** "Play as you like and think out loud. I won't help unless you're stuck for a minute or more." Don't explain the rules or the goal.

## Watch, don't help

Write each note with the game clock beside it and what was on screen, so it can become an issue without the player there. Look for:

- the first thing they point at or ask about;
- where they stall (nothing built for a minute or more), what they were trying to do and what got them going again;
- any word on a card they ask about or read wrongly;
- anything they expected to work that didn't ("why can't I build here?");
- when they first notice the warming, the sea, and the ship panel;
- each event: did they see it, and did it change what they did?
- each decision card: how long they took, what they picked and why (ask, if they don't say);
- the first upgrade, the first research and the first cluster;
- anything that looked like a bug. Take a screenshot.

If you had to help, write down what you said and when: each one is a gap in what the game teaches.

## After: questions

Ask in this order and write the answers in their words. Don't lead. When an answer is vague, ask "when was that?" and "what did you expect to happen?" Each question says what it is for.

1. **What did you think you were meant to do, in the first ten minutes?** Whether the opening teaches the goal.
2. **Was there a moment you didn't know what to do next? What did you try?** Gaps in what the game teaches, and where.
3. **Was there a word or a number on a card you didn't understand?** Card wording.
4. **Was there a stretch where you were waiting with nothing to do? Or a stretch that was too much at once?** Pacing, and where in the run.
5. **Which event do you remember? Did it change what you did?** Whether events are seen and matter.
6. **Which choice was hard? Which felt like it didn't matter?** Decisions worth keeping and ones to cut or sharpen.
7. **Did you run out of room to store things? Did you build a storehouse, and did it feel worth it?** Storage caps (#53).
8. **When did you notice the world warming? Did it change how you played?** Whether the warming reads and bites.
9. **What was the ship for, and how far did you get toward it?** Whether the way out is clear.
10. **Was there something you wanted to do that the game wouldn't let you?** Missing tools and wrong limits.
11. **Would you play again? What would you try differently next time?** Whether it has a second run in it, and what pulls them back.
12. **If you could change one thing, what would it be?** Their top priority, in their words.

## Then score it, 1 to 5

Ask for a number on each, and why for any 1 or 5. Scores show a trend across sessions; the reasons are what become issues.

- Fun
- Clear (I knew what to do)
- Pace (1 too slow, 3 right, 5 too fast)
- Want to play again

## After the session: turn the notes into issues

Raw notes stay out of the repository (they name players). Keep them in the Playtests folder in the shared Drive, one document per session, headed with the date, who ran it, the player's first name or a nickname, the build (tab title), how long they played and how the run ended.

Then, within a day or two:

1. **Pull out the findings.** A finding is one thing that should change, with the evidence: what happened, at what game time, what the player said or expected.
2. **Look for an issue that already covers it.** If there is one, add a comment with the new evidence and the session's date. A count of players who hit the same thing is how an issue earns its place.
3. **Otherwise open one.** One finding to an issue, titled by what should change. Quote the player, give the game time, and link the notes. Label it `bug`, `balance` or `enhancement`, plus `playtest` if only more playing can settle it.
4. **How much evidence:** a bug, a stall or a word nobody understood is enough from one player. A matter of taste ("too slow", "I don't like the music") waits for a second player who says the same, unless it is the answer to question 12.
5. Note the four scores in the session's document; a falling score is worth an issue of its own.

## Playing on their own

A friend playing without anyone watching (for example from the Discord) gets the same run settings, plays for at least 30 minutes, then answers questions 1 to 12 and the four scores, with game times where they remember them. Whoever collects the answers files them like any other session, marked "unwatched".
