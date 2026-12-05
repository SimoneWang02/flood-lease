# Hackday Idea: Talking Street Trees

Dec 5, 2026 · @Daniel · Hackday idea for Build with OpenAI: Sustainability Hackday

## In one sentence

Every street tree in Brooklyn gets a voice. Tap the tree outside the building on a map, and it tells you in its own words what it did for your block last year and what small thing it needs from you.

## SDG fit

- Main: SDG 11 Sustainable Cities and Communities, target 11.7 (safe green and public spaces that everyone can reach).
- Also: target 11.6 (lower the harm cities do to the environment, including air quality).

## The problem

- Street trees do real work for a city. They catch stormwater, save energy by shading buildings, and take pollutants out of the air. Most people walk past them without knowing any of this.
- The data already exists. The NYC Tree Map has a record for every street tree: its species, its trunk size, and its yearly benefits in gallons, kWh, pounds and dollars. But it is a map of dots, and few people open it.
- Trees also need neighbors. NYC Parks invites people to water, weed, mulch and clear litter around street trees, and to log that care on the map.
- Numbers alone do not make people care. A voice can. When Melbourne gave its trees email addresses for reporting problems, people wrote the trees love letters.

## Core ideas

**1. The tree speaks in the first person**

- Each tree has a short character built from its record: species, trunk size, street.
- It talks about your block, not about the planet. Example from a real record of a linden in Clinton Hill: "I caught about 1,260 gallons of rain on this street last year."

**2. Every number comes from the record**

- The tree may only say numbers that are in its NYC Tree Map record. The model writes the voice, not the facts.
- The city works out the benefits with US Forest Service formulas, so the tree can say where its numbers come from.

**3. You can talk back**

- Ask it anything by voice or text: what kind of tree are you, what do you need, what happens when it rains.
- If the answer is not in its record, the tree says it does not know.

**4. It ends with one small ask**

- Each talk ends with one thing you can do in two minutes: water it, pull the weeds, clear the litter.
- When you tap "done", the care is logged, the same way the Tree Map logs care today.

## The demo (about 90 seconds, a judge plays it)

1. A map of the block around 370 Jay Street opens with three trees on it.
2. The judge taps one. The tree introduces itself out loud: its species, its size, and what it did for this street last year.
3. The judge asks it a question by voice. The tree answers in character, using only its record.
4. The tree asks for one small thing. The judge taps "done" and the tree's dot changes color.
5. Close with: "Every street tree in this city already has a record. Now each one can have a voice."

Open the pitch with: "Please say hello to the tree outside this building."

## What is built today

| Part                   | In today's build                                                                                    |
|------------------------|-----------------------------------------------------------------------------------------------------|
| Tree records           | Three trees near the building, copied by hand from the NYC Tree Map.                                |
| The tree's voice       | One model call per reply. The prompt holds the tree's record and the rule "only use these numbers". |
| Speaking and listening | The browser reads the answer aloud. The judge can speak or type.                                    |
| Map                    | One web page with a simple map and three dots.                                                      |
| Care log               | A "done" button that changes the dot. Nothing is sent to the city.                                  |

## Left out today

- All the other trees in the city (loading the full data set).
- Finding the nearest tree from your phone's location.
- Sending care logs to the real NYC Tree Map.
- A different personality for each species.
- Memory: a tree that remembers you from last time.

## Open questions

- Which three trees? Their records still need to be copied from the NYC Tree Map (about five minutes). Which trees stand outside 370 Jay Street has not been checked yet.
- Do those tree pages show benefit numbers today? The Tree Map says it is changing its formula. If a number is missing, the tree should not say it.
- Voice or text first? Suggested voice: it is the moment judges remember. Keep text as a backup for a loud room.
- What tone should the tree have: calm, funny, a little grumpy? Your call.
- How do we state the difference from the NYC Tree Map in one sentence? Draft: "The Tree Map shows you a dot with numbers. This lets the tree tell you what the numbers mean for your block, and ask you for help."

## References

- [NYC Tree Map (NYC Parks)](https://tree-map.nycgovparks.org/tree-map)
- [NYC Tree Map: how the benefits of trees are calculated](https://tree-map.nycgovparks.org/tree-map/learn/benefits)
- [StreetEasy: what the NYC Street Tree Map shows for one tree](https://streeteasy.com/blog/nyc-street-tree-map/amp/)
- [Smithsonian: what happened when Melbourne gave its trees email addresses](https://www.smithsonianmag.com/smart-news/what-happened-when-australian-city-gave-trees-email-addresses-180955851/)
- [UN 2030 Agenda (A/RES/70/1): source of SDG targets 11.6 and 11.7](https://digitallibrary.un.org/record/3923923)
