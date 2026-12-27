# Past Due: story changes for next week

> **Changed 28 Dec 2026 (Rayan):** Prime is cut. The Registry is run by **Ranger** (real name Soham, revealed only in
> Paid in Full 3), never shown: a voice and a silhouette in the Prologue, a masked man on the Far Range summit at the
> end. The agents are mind-controlled people from his powered town (an agent who hesitates in Chapter 2, keepsakes
> left in the siege, and they wake up as themselves at the end). The ending is now: Vance taken back, Vox falls,
> Wukong breaks out of the cell (no longer after the credits), sees who the agents were, turns on Leo and sends him
> back; Leo alone on the summit; Ranger walks up, a few lines, black. Section 5 below ("Keep Prime rare") and every
> other mention of Prime are superseded; read them as Ranger's Registry. `STORY.md` has the current version.

A one-page outline to agree on before building. Past Due stays non-grounded: it's set in the site's universe, and
the Registry and Prime stay. This branch already holds the engagement work: cooking under a minute, barricades with
limited crates, and the three-phase Vance fight. It still has to be tested, built and shipped.

## 1. The Registry's rules

Write them down once and never break them. Agents should be frightening because they're predictable.

- **A file.** The Registry acts only on someone who has a file, and a file opens when a balance is wrong. Leo's
  balance is zero, and in Prime's books that's an error.
- **Stamp.** A gloved hand on a person or a door holds it still for a few seconds.
  - It needs touch, or an agent's eyes kept on Leo for a full second.
  - It wears off, and it never hurts anyone.
  - An agent can hold one Stamp at a time.
- **Seal.** It shuts a door, a doorway or a seam for good, until the agent who made it is gone.
  - Only an agent can make one, and it can't be put on a person.
  - A Sealed agent can't be touched, and can't touch anything either (Vance's third phase).
- **Seams.** Agents arrive and leave only through seams, which open where a file is.
- **What they can't do.**
  - Take anything from someone without a file.
  - Cross a line drawn by an older book (see 2).
  - Act on anyone outside their own universe without Prime.
- **Who says it.** Vox explains the rules in Chapter 4 in one or two lines each, never as a lecture. Players should
  find out the last rule by watching it fail.

## 2. Kesar's ledger and the book of life and death

- **The myth.** In *Journey to the West*, Wukong goes down to the underworld, finds his name in the book of life and
  death, and crosses it out, along with every monkey's.
- **The link.** Kesar's ledger in Paid in Full is a small human version of that book. Leo sent it to everyone, and the
  balance read zero.
- **Where it pays off.** When Wukong sees Prime's file on Leo (Chapter 4 or 5), he recognises what it is: "I've crossed
  a name out of a bigger book than this."
- **How it explains the Registry.** Zero isn't a number the Registry can close, because someone already crossed the
  line out. That's why Prime has to come himself.
- Keep it to one or two lines and an image: the brush stroke through a name. No exposition.

## 3. Wukong is taken by his own choice

- Replace the capture where agents drag Wukong into a seam.
- **The deal.** At the hub, when Leo and Vox are cornered, Wukong walks to the seam on his own and makes a deal:
  him for them. The Registry gets one file closed, and Leo and Vox go.
- **What he says.** A short line, joking on the surface: "A Great Sage is worth two clerks' paperwork."
- **What it pays off.** His after-credits scene in the cell: he chose to be in there, and the cell can't hold him.
- **Leo's part.** Leo tries to stop him and can't, because the Stamp holds him (rule 1, used against him).

## 4. Vox holds the passage and falls through a seam

- Move Vox's last stand to the passage behind the bookshelf. He holds the Registry off there so Leo can get through.
- **The fall.** A seam opens under him and he falls through it, mid-sentence.
  - No body and no impact.
  - Afterwards Leo finds a file on the floor, with VOX on its tab and "Closed" on it.
- **What it sets up.** His after-credits scene, waking in the erased Dubai: closed files go to where Prime keeps
  what he's taken.
- **What it replaces.** The grip at the hub's rim, which ends the same way. Keep its controls if the passage version
  needs a playable beat.

## 5. Keep Prime rare

- **Seen at most twice in the main game:**
  - the Prologue (his office; one or two lines);
  - the ending (the extraction).
- **Cut:**
  - the "another universe" planets shot;
  - Prime watching the island in Vox's after-credits scene (show only the torn city, or a shadow at most).
- **Few words.** Every line he says fits on one line. He never explains himself; the Registry's rules do that.
- Vance carries the Registry's voice in the middle of the game.

## Before building

- Update `docs/part2-ch-home-ground.md` and `STORY.md` (the plants table) to match.
- Check every line against STORY.md's rules: short lines, subtext, no monologues, every villain has a reason.
- Rerun `tests/pastdue.js` in all modes (including `v` at full health, to confirm the Vance fight takes 2 to 4 minutes),
  plus `tests/postcredits.js` and the scenes test.
- Then build `dist/past-due.html` and the Past Due APK (versionCode 5 is already set on this branch).
