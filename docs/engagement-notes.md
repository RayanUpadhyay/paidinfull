# Engagement notes

Testers said parts of both games dragged. Before changing anything I read up on five questions: pacing, boss fights, stealth, suspense and endings. Below is what I took from each source, in my own words, and where it's used in Paid in Full (Part 1) and Past Due.

The Paid in Full changes ship first. The Past Due changes listed here (the cooking, the barricades, the Vance fight) are on the branch `claude/past-due-engaging`, still to be tested and shipped. That branch also has the story outline for them, `docs/past-due-next.md`.

The network here blocks most of these sites, so the notes come from the published summaries and interviews I could reach through search. The links go to the full pieces.

## 1. Pacing: something new every 30 to 60 seconds

**Sources**
- Jaime Griesemer on Halo's "30 seconds of fun": [Engadget interview](https://www.engadget.com/2011-07-14-half-minute-halo-an-interview-with-jaime-griesemer.html)
- Bungie on eight years of Halo AI: [Game Developer](https://gamedeveloper.com/game-platforms/in-depth-bungie-on-eight-years-of-i-halo-i-ai)

**Takeaways**
- Play runs in nested loops: a few seconds of action, about thirty seconds of an encounter, and a few minutes of a mission. When the middle loop stops changing, the game feels boring, even if the minute-to-minute action is fine.
- A stretch is boring when nothing new happens inside it. It doesn't help to make it harder. Something should change instead: a new threat, a new bit of information, or a choice.
- Make each beat shorter rather than adding more beats. A task done once is a beat; the same task done three times is filler.

**Where it's used**
- Paid in Full, Chapter 1: three deliveries are now two. After the first drop, a car follows Leo.
- Paid in Full, the yacht: leaving unseen no longer ends quietly. The owner's tender comes back, and two crew block the gangway.
- Paid in Full, Karama: on the way back, two of Kesar's men are waiting at Noor's door. Noor phones and sends Leo to the back stairs.
- Past Due, Chapter 1: the cooking is under a minute (sit, fridge, three chops, four stirs, plate). The pan can burn if Leo stops stirring. Each stir brings a small sign that something's wrong: the lights flicker, an unknown number calls, a car downstairs keeps its engine running. The evening asks for 2 of the 5 things, not 3.

## 2. Boss fights: phases, tells, arena changes and a finish

**Sources**
- Boss battle design and structure: [Game Developer](https://www.gamedeveloper.com/design/boss-battle-design-and-structure)
- Enemy attacks and telegraphing: [Game Developer](https://gamedeveloper.com/design/enemy-attacks-and-telegraphing)

**Takeaways**
- Split the fight into short phases. Each phase should teach one new thing, and changing the arena is the quickest way to show that the rules have changed.
- Signal every big attack before it lands: a pose, a sound that rises, a mark on the ground. The warning should be long enough to react to. When the hit lands, the player should feel they could have avoided it.
- The last phase works best when it tests something the player already learned, not something brand new.
- Don't let the fight end on an empty health bar. End it on a moment the player watches, or on a choice.

**Where it's used (Past Due, Vance)**
- **Phase 1:** a gunfight from cover, with Wukong beside Leo. The island is crumbling and the light is dusk. Vance's red aiming line is the tell. The phase ends when Wukong's freeze fails ("Noted.").
- **Phase 2:** Leo fights alone. Vance's slate rings one of Leo's barricades in red while a tone climbs; then the stone under it drops away. Cover keeps shrinking, but the last block always stays.
- **Phase 3:** the lanterns go out one by one, his cover sinks into the seam, and he stands Sealed in front of it, so bullets stop at the light. Every third volley the seam flares: a white ring spreads out and a rising tone plays, and only a barricade protects Leo. The way through is the staff, the Chapter 4 power that shut a seam on Mandalink Island. Leo picks it up from where Wukong fell, uses it to shut the seam, then shoots him while he's open.
- **Finish:** a scripted beat. His slate reads zero. "Zero." / "Paid." / "Paid isn't—". His first line in the fight comes back to him as he falls.

## 3. Stealth: feedback and fairness

**Sources**
- Nels Anderson's rules of stealth design (Mark of the Ninja): [PC Gamer](https://www.pcgamer.com/stealth-game-design-mark-of-the-ninja/)
- Balancing stealth AI in Splinter Cell: Blacklist: [Game Developer](https://gamedeveloper.com/design/bringing-balance-to-stealth-ai-in-splinter-cell-blacklist)

**Takeaways**
- The player should always know what the enemy knows. Show a guard's suspicion rising before the guard does anything about it.
- Fairness means the same input always gives the same result. A consistent guard is better than a clever one the player can't read.
- When something changes, signal it before it happens. Sounds that get closer work well because you can tell how close a threat is without looking.

**Where it's used**
- Paid in Full already shows guards' suspicion as a "?" that fills, then "!" on alert, with a warning sound. That stays as it is.
- Past Due's barricades: the countdown makes sounds that come from closer and closer. In the last 10 seconds there are ticks. Seams creep open at each mark. A mark with no blocks on it gets a warning bark. When the agents arrive, the weakest barricade is the one they break through, and Vox says so, so the player can see their own choice in the result.

## 4. Tension before a reveal

**Source**
- Hitchcock and Truffaut on suspense versus surprise: [No Film School](https://nofilmschool.com/alfred-hitchcock-and-francois-truffaut-explain-surprise-vs-suspense)

**Takeaways**
- If the audience knows the bomb is under the table before the characters do, a quiet scene becomes tense. A clock makes it tighter.
- Let the audience notice the danger first, then have the characters notice it. The gap between the two is where the dread comes from.

**Where it's used**
- Past Due's cooking: the signs (lights, the unknown number, the idling car) come before the knock in Chapter 2. The player knows before Leo admits it.
- The barricades: a visible countdown and sounds that keep getting closer.
- Paid in Full's after-credits teaser: each person notices something first (a flicker, a sound, the lights dimming), then reacts, and is gone mid-reaction. The early reactions are confused. The later people see it coming: they run, hide, or warn someone. The audience works out the pattern before the last people do.

## 5. Endings: one closing image and a hook

**Sources**
- Ambiguity and what's left unsaid: [Super Jump](https://www.superjumpmagazine.com/the-importance-of-ambiguity-power-of-the-unspoken/)
- The all-important ending: [Game Developer](https://gamedeveloper.com/game-platforms/analysis-the-all-important-ending)

**Takeaways**
- The ending should pay off the thing the story has been carrying the whole time. Let an object do it rather than a speech.
- Close on one strong image and stop.
- A hook works better as a question than as an explanation. A cliffhanger tells you what comes next; an open ending lets you wonder.

**Where it's used**
- Paid in Full's ending runs under a minute:
  - At dawn, Noor stays behind. "Go home, Leo." carries everything the two of them don't say.
  - At home, the debt reaches zero and the passport goes back on the table between Leo and his father: "…They gave it back." / "When the book said zero."
  - The closing image is the open passport under a lamp. The Bangalore stamp stays. The Dubai stamp flickers once and fades. Nobody explains it, and Past Due's prologue (Dubai, erased) answers it.

## Rooms (Paid in Full, Chapter 8)

These follow from the same ideas: a room should show what it's for, and light should point the way.
- The port office is three rooms you read at a glance: a low vestibule (the night man's desk and a counter), the dispatch hall with two pillars and a desk of screens, and Kesar's office through an amber door (his desk with the passport in a pool of gold light, the side table with the laptop, a sofa, and a low window looking south over the yard to the west gate). Furniture is grouped so you can tell what each room is for.
- Each room has one key light and darker corners. Warm amber lights mark the route: along the quay, up the middle lane to the front door, through the archway and Kesar's door.
