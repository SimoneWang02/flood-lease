# Hackday Idea: A Personalized AI Learning Tool

Dec 5, 2026 · @Daniel · Hackday version of the capstone idea, for Build with OpenAI: Sustainability Hackday

## In one sentence

An AI learning tool that remembers what you know, what you don't, and what you only think you know. You guess first, an interactive demo shows the real answer, and your own learning map lights up as you go.

## SDG fit

- Main: SDG 4 Quality Education, target 4.4 (more youth and adults with the skills they need for work).
- Also: target 4.3 (equal access to affordable, quality technical and university education).

## The problem

- A personal tutor who knows you is one of the best ways to learn. In Bloom's well-known 1984 study, students with a one-to-one tutor did much better than students in a normal class. Most learners cannot have a tutor.
- AI could be that tutor, but learning with AI today mostly means getting back blocks of text. It is slow, and the AI forgets you next time.
- The deeper cause: there is no **persistent learner state**. ChatGPT Study Mode, Claude's learning modes and Gemini Guided Learning all ask guiding questions, but they have little or no cross-session learner model. That is the gap.
- The hardest part is what you only think you know. People rate their own understanding high, and the rating drops once they have to explain it step by step (Rozenblit & Keil, 2002). A good tutor notices this. A chat window does not.
- Everyone's learning path is different, so a single preset route won't work.

## Core ideas (kept from the capstone)

**1. Learner model (memory)**

- Tracks what you have mastered, what you haven't, and what you only think you know.
- Actively checks the topics you believe you've mastered, because self-assessment is often wrong.
- Suggests "a little bit of the unknown that's related": a grey concept next to one you just lit up.

**2. Learning map: terrain layer + footprint layer**

- Terrain layer (fog of war): the concepts of one subject, grey by default. You are not required to follow any order.
- Footprint layer (your diary): every guess and every right or wrong answer becomes a small card placed on the map. The path isn't preset; you walk it.
- The map shows your trajectory, not a course outline.

**3. Concepts are cities, questions are roads**

- Concepts are stable, shared cities. Everyone starts with the same ones.
- A question that touches two concepts becomes a road between them. It is a road you built yourself.
- So everyone's cities are the same, but the roads and the lights are different. Two judges end up with two different maps.

**4. Lighting up requires verification: predict, then run**

- Seen ≠ learned. A concept lights up only after you predict the result and then see the real one.
- Guess right: the city is lit. Guess wrong but felt sure: the city is half-lit. That is the "thinks they know" area, shown on the map.
- Verification is the exploring itself, not a gate after it (based on the idea of stealth assessment).
- The map shows only brightness changes, never scores.

## The demo (about 90 seconds, a judge plays it)

1. The map opens with eight grey concepts from one subject. Today the subject is probability.
2. The judge picks one. The tool asks one question, for example: "There are 23 people in a room. What is the chance that two of them share a birthday?" It also asks how sure they are.
3. The judge moves a slider to guess.
4. Run: the tool simulates 10,000 rooms and a bar grows to about 51%, next to the judge's guess. The tool explains the gap in two sentences, written for that guess.
5. The city turns lit or half-lit, a card is pinned, and the tool suggests the grey concept next to it.
6. After three rounds, the judge sees a personal map of what they only thought they knew.

Open the pitch by asking the whole room the same question: above or below 50%? Then let one judge play.

## What is built today

| Product part                               | Harness concept     | In today's build                                                                                                                    |
|--------------------------------------------|---------------------|-------------------------------------------------------------------------------------------------------------------------------------|
| Learner model, writing cards               | memory              | A small JSON state kept in the browser. No accounts, one session.                                                                   |
| Prediction questions and interactive demos | tools               | Three cards prepared by hand. Each demo runs a real simulation in the browser, so the answer is computed, not written by the model. |
| Feedback and what to learn next            | agent loop / policy | One model call writes the explanation for this guess. A simple rule picks the next grey concept beside a lit one.                   |
| Whether "lit" is reliable                  | evals               | Not built. Name it as the next step in the pitch.                                                                                   |

The tool is not tied to one subject. The demo uses probability because the answers can be simulated live and they surprise most people.

## Left out today (still in the capstone)

- Explainer videos and other teaching formats.
- Three zoom levels on the map.
- The background agent that splits long chats into cards.
- Memory across sessions.
- The other verification methods: teach the AI, what you make is the evidence, re-encounter in a new context.

## Open questions

- Is probability the right demo subject? Suggested yes: a judge can play it in 90 seconds and the answer is computed live. Your call.
- Which eight concepts go on the map, and which three get a prepared card? Suggested cards: the birthday problem, the Monty Hall problem, and one more of your choice.
- Should the demo ask "how sure are you"? Suggested yes: it is what separates "don't know" from "thinks they know". Your call.
- How do we state the difference from a quiz app in one sentence? Draft: "A quiz gives you a score and forgets you. This keeps a map of what you only thought you knew, and uses it to pick what you see next."
- How do we show the learner model in a short demo? It is the real difference, but it works behind the screen. Idea: a small side panel that shows the state changing after each guess.
- The event notice talks about environmental challenges. Check with the organizers that any of the 17 SDGs is allowed. If a judge asks, the answer is that Quality Education is Goal 4.

## References

- [Bloom (1984): The 2 Sigma Problem, Educational Researcher](https://journals.sagepub.com/doi/10.3102/0013189X013006004)
- [Rozenblit & Keil (2002): an illusion of explanatory depth, Cognitive Science](https://pmc.ncbi.nlm.nih.gov/articles/PMC3062901)
- [UN 2030 Agenda (A/RES/70/1): source of SDG targets 4.3 and 4.4](https://digitallibrary.un.org/record/3923923)
- [Math Academy: knowledge graph + spaced repetition, graph hidden from users](https://mathacademy.com/how-our-ai-works)
- [Google Learn Your Way: multi-format personalized content](https://research.google/blog/learn-your-way-reimagining-textbooks-with-generative-ai/)
- [Limits of LLM-only learner modeling (arXiv 2512.23036)](https://arxiv.org/abs/2512.23036)
- [Shute: Stealth Assessment primer](https://myweb.fsu.edu/vshute/pdf/SA_Primer.pdf)
