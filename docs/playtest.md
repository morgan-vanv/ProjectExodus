# Playtest script

The same questions at every session, so sessions can be compared over time. Whoever runs a session reads from this. The answers feed the `playtest` issues, chiefly the balance pass (#53).

## Before

- **Which build:** the live game (`/ProjectExodus/`) unless a session is testing something on a preview. Write down the tab title, which names the commit on a preview.
- **The run:** a new colony on the Lone island (the fair start), sound on, nothing changed in the menu. No dev mode.
- **How long:** 30 to 45 minutes, or until the run ends. Stop sooner if they want to stop, and note when.
- **Ask, and write down:** have they played Tidefall before? How often do they play games like it (colony, city, incremental)? What are they playing on?
- **Tell them only:** "Play as you like and think out loud. I won't help unless you're stuck for a minute or more." Don't explain the rules or the goal.

## Watch, don't help

Keep notes with the game clock beside each one. Look for:

- the first thing they point at or ask about;
- where they stall (nothing built for a minute or more) and what got them going again;
- any word on a card they ask about, or read out wrongly (this feeds #51);
- when they first notice the warming, the sea, and the ship panel;
- each event: did they see it, and did it change what they did?
- each decision card: how long they took and what they picked;
- the first upgrade, the first research and the first cluster;
- anything that looked like a bug. Take a screenshot.

If you had to help, write down what you said and when.

## After: questions

Ask in this order and write the answers in their words. Don't lead; if they say "fine", ask "what made it fine?"

1. In the first ten minutes, what did you think you were meant to do?
2. What confused you? Was there a moment you didn't know what to do next?
3. Was there a word on a card you didn't understand?
4. Did anything feel too quick or too slow? Was there a stretch of waiting with nothing to do?
5. Did events come too often, too seldom, or about right? Which one do you remember?
6. Which choice was hard? Which felt like it didn't matter?
7. Did you run short of space to store things? Did a storehouse feel worth building? (#53)
8. When did you notice the world warming? Did it change how you played?
9. Did you understand what the ship was for, and how to get there?
10. How did the music and sound feel? Did you turn them down?
11. Would you play again? What would make you?
12. If you could change one thing, what would it be?

## Then score it, 1 to 5

Ask them to give each a number, and say why for any 1 or 5.

- Fun
- Clear (I knew what to do)
- Pace (1 too slow, 3 right, 5 too fast)
- Want to play again

## Where it goes

One comment per session on the open **Playtest log** issue (`playtest` label), in this shape:

```
Date, who ran it, player (first name or a nickname, nothing more), build (tab title)
Played before? Plays games like it? On what?
Length, and how the run ended (still going, everyone died, ship launched)
Score at the end
Notes from watching (with game times)
Answers 1 to 12
Fun / Clear / Pace / Again
Anything that became an issue (#n)
```

A bug found in a session becomes its own issue, linked from the comment.

## Playing on their own

A friend playing without anyone watching (for example from the Discord) gets the same run settings, plays for at least 30 minutes, and answers questions 1 to 12 and the four scores afterwards. Whoever collects it posts it on the log with "unwatched" in the first line.
