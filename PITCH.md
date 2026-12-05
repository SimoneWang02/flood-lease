# FloodLease pitch: 2 minutes

**The line to land:** *The law asks about the wrong map. FloodLease shows you the right one.*

- **Deck:** https://claude.ai/artifact/HT3KmNW16vf5Zznbv1raZd (9 slides; the speaker notes hold this script).
  - **Spoken:** slides 1, 2, 6, 8 and 9.
  - **Reading only, skip when presenting:** slides 3–5 (who it's for, how it works, what a renter sees) and 7 (where every answer comes from). They're there so a judge reading the deck alone can follow it.
- **Script page with a rehearsal timer:** https://claude.ai/artifact/2n5jnR2q1sndDakEdUCmLD (also `PITCH.html` in the repo).

Rosa and the sample lease are made up. Every other fact was checked on Dec 5, 2026 (sources at the bottom).

## The problem we're tackling

**One question:** *What does the city already know about this apartment that your lease doesn't tell you?*

Renters sign blind. The city keeps public records on an apartment's flood risk and on its water line, but none of that reaches the lease. FloodLease shows three gaps, each wider than the one before:

| Gap | Whose gap | Where it shows in the pitch |
| --- | --- | --- |
| The lease leaves out disclosures New York's lease flood-disclosure law (Real Property Law § 231-b) requires: 3 of 5 are missing in the sample | The landlord's | Beat C: the lease |
| The law asks about FEMA's map, which rates Rosa's block minimal hazard, while the city's rain model shows deep flooding | The law's | The twist, then Rosa's block |
| No lease asks about the water line, and the city's inventory lists Rosa's as lead | Nobody's | Beat B: the pipes |

### SDG targets

Lead with SDG 11 (Sustainable Cities), then add one supporting target for each hazard.

| Target | What it says | Where FloodLease meets it |
| --- | --- | --- |
| **11.1** | Access for all to adequate, safe and affordable housing | The one question: is this apartment safe? It covers both the flood and the pipe. |
| **11.5** | Fewer deaths and people affected by disasters, including water-related disasters, with a focus on the poor and people in vulnerable situations | 11 of Ida's 13 NYC deaths were in basements. The New York Fed's 10% of low-income and immigrant New Yorkers. |
| 13.1 | Stronger resilience to climate-related hazards and natural disasters | The rain model that FEMA's map misses |
| 6.1 | Safe and affordable drinking water for all | The water pipe check |

**One line for a slide or the submission form:** *SDG 11: safe housing (11.1) and fewer deaths from water-related disasters (11.5), supported by climate resilience (13.1) and safe drinking water (6.1).*

Don't claim 3.9 (deaths from water contamination). It implies the water is contaminated, and a lead line is a record of the pipe, not a water test.

## Before you go on stage

- Restart `npm run dev`, then open `http://localhost:3000` in the browser you'll present from.
- Use the example buttons under the search box, or type these addresses **exactly as written**, because the offline copies are saved under them:
  1. **Basement in Hollis:** `90-20 183rd St, Hollis, Queens`, with **Basement** picked in the drawing. The button picks it for you.
  2. **Upper floor in Forest Hills:** `110-11 Queens Blvd, Forest Hills, Queens`, used only if you have spare time.
- No rent is needed. It only feeds the insurance estimate at the bottom of the page.
- Have the sample lease ready to upload: `/tmp/claude-1000/s/418689873926/scratchpad/lease/sample-lease.png` (Maple Court Realty LLC, marked "SAMPLE – FOR DEMO"). Copy it somewhere permanent; that folder can be cleared.
- **Shaky Wi-Fi?** Add `FLOODLEASE_FORCE_FALLBACK=1` to `.env` and restart. Results then load instantly from `data/fallback/`, and the page says "From a saved copy of city data." Without it, a slow city service can take up to 12 s before the app falls back on its own. At 16:00 the Hollis lookup came from the saved copy this way, so set the switch if the room's Wi-Fi is slow.
- **Before presenting, do one full run and mark which cut lines apply.** A section that isn't working means its beat is skipped, and the script still holds together.

## Script

The four beats marked **CUT** depend on newer parts of the page. Status at 16:05, after the redesign: all four are on the page (the legalization box A, the water pipe line B, the lease check C, the landlord email D). The sample lease returned 3 of 5 missing in each of 3 runs at 15:00, taking 3.6–7 s. It has not been re-run through the redesigned page.

| Time | Beat | Say | Screen |
| --- | --- | --- | --- |
| 0:00 | **Rosa signs** | "Meet Rosa. She's about to rent a basement on 183rd Street in Hollis, Queens. New York law requires her lease to disclose flood risk. Hers says: floodplain? No. 100-year flood zone? No. And her landlord isn't lying: FEMA rates this block *minimal flood hazard*." | Slide 1 |
| 0:15 | **The twist** | "But FEMA maps floods from the ocean and rivers, not from rain. On this block, during Ida's record rain, water broke through a basement wall, and a mother and her son drowned. 11 of the 13 New Yorkers Ida killed died in basements. **The law asks about the wrong map.**" | Slide 2 |
| 0:33 | **Demo: Rosa's block** | Click **Basement in Hollis**. Point at the drawing. "FloodLease checks the city's own maps. Rosa's apartment is the basement. The blue is street water in the city's heavy-rain model: *a foot or more*, higher than part of her apartment, in a storm with less rain than Ida." **CUT A (the red legalization box):** "And a basement here may not qualify for the city's proposed legalization program." | App (slide 6 is the backup) |
| 0:51 | **CUT B: the pipes** | Point at **Water pipe** in "Before you sign". "And something no lease asks about: the city's records list the water pipe to this building as lead." | App |
| 0:59 | **CUT C: the lease** | In **Your lease**, upload the sample lease. Start talking while it loads (4–7 s). "Now Rosa's lease. Claude reads the photo against the five items the law requires..." When it appears: "3 of 5 missing. And her lease says she's not in a floodplain, right next to what the city's data shows." | App |
| 1:15 | **Why now** | "This week the city published a revised proposal to legalize basement apartments, and basements in flood-prone areas are still left out. The New York Fed says 10% of low-income and immigrant New Yorkers live where flood-exposed basements cluster. Those are exactly the tenants FEMA's map misses." | Slide 8 |
| 1:33 | **CUT D: one tap** | In **Ask your landlord in writing**, click **Draft the email** (about 4 s). Point at the email to Maple Court Realty LLC listing the three missing items. "Then one tap: FloodLease drafts the request to her landlord, listing the three missing items, and points her to a free lead test kit." | App |
| 1:47 | **Close** | "FloodLease. The law asks about the wrong map. We show you the right one. Know before you sign." | Slide 9 |

**If you run long,** cut in this order:
1. Sentence A (the banner).
2. The New York Fed sentence.
3. Beat B (the pipes).

Keep the lease beat if it works. It's the live moment judges remember.

**If you have spare time** (rehearsal under 1:45), add the comparison after beat C (the lease): click **Upper floor in Forest Hills** and say "Forest Hills: same FEMA rating, no modeled flooding at this address, and a pipe that isn't lead. Two leases that say the same thing. Two very different apartments."

**If the app fails on stage,** stay calm and say: "The city's open-data service is slow right now. Here's what it returned for Rosa's block earlier today." Then show slide 6, which has both results written out, and slide 5, a screenshot of the page.

## Wording guardrails

- Say "**revised proposal**", never "new rules". The basement program is a proposal with a hearing on Jan 5, 2027.
- Say "**may not qualify under the proposed rule**", never "is illegal" or "will be excluded".
- Say "**the city's records list the water pipe as lead**", never "your water has lead". A lead pipe is a record of the pipe, not a water test. The app links the city's free test kit.
- Say "**the city's model shows**" or "**data suggests**", never "your building floods". The rain check covers about 100 feet around the address, and the sea check rates the whole neighborhood (census tract).
- Call it the "**sample lease**". Maple Court Realty LLC is made up. On a real lease, the app says "not found in the pages you uploaded", because a single photo isn't the whole lease.
- **Never name the Ida victims.** "A mother and her son" is enough.
- No insurance prices. For a basement the page says "Belongings in a basement are largely uninsurable", and that's the point. Any price shown is an estimate, not a quote.
- Don't claim "the law has no penalty". We haven't verified it.
- Say "**your lease doesn't tell you**", never "**your landlord is hiding it**". Rosa's landlord answered honestly from FEMA's map, and we found no New York law that makes landlords disclose a lead water pipe (the disclosure rules cover lead *paint*).

## Q&A prep

- **"What if the landlord ignores the email?"** Rosa already has the answer before she signs. That's the point.
- **"Where does the legalization exclusion come from?"** The proposed rule leaves out basements in flood-prone areas. The city's official rainfall-risk map isn't open data, so the banner uses the stormwater map as a stand-in and says "Approximate".
- **"Where does the insurance multiplier come from?"** It's our rough estimate, labeled as one: federal contents policies start at about $100 a year, times 1, 2 or 4 by risk. Real premiums are priced per property. For a basement the page gives no price; it says belongings are largely uninsurable.
- **"Is the lead pipe confirmed?"** The city Department of Environmental Protection's lead service line inventory lists 90-20 183rd St as lead, with record type "Excavation". It describes the pipe to the property, not the water in the glass, so the app links the free test kit.
- **"Is AI deciding the risk?"** No. The colors and warnings come from fixed, written rules applied to city data, so an address always gets the same answer. Claude only reads the lease photo and drafts the email.
- **"What if the city's data is down?"** The app retries, then shows a saved copy and says so on the page.
- **"Is that a real lease?"** No, it's a sample we made and marked SAMPLE. Real leases run many pages, so results say "not found in the pages you uploaded."
- **"Is a census tract the same as a building?"** No, and the app says so. Rain flooding is checked within about 100 feet of the address. The sea check (the city's Flood Vulnerability Index) scores the whole census tract.
- **"Is the rain layer official?"** It's a hosted copy of DEP's NYC Stormwater Flood Maps (Open Data `9i7c-xyvv`), moderate scenario. We label it approximate and keep saved copies in case it goes down.
- **"Why 100 feet?"** The modeled flood areas follow the streets, and an address point sits on the roof. An exact-point check missed the flooding on Rosa's street.
- **"Why not just use FEMA?"** We checked FEMA's flood map. Both demo addresses are Zone X, minimal hazard. That's the gap.
- **"Why basements?"** 11 of Ida's 13 NYC deaths. And the city's own legalization proposal leaves out basements in flood-prone areas.
- **"Why two models?"** Claude Sonnet 5.5 reads the lease photo against five legal items, with quoted evidence and strict JSON, where accuracy matters. Claude Haiku 5.5 drafts the landlord email, fast and cheap.
- **"Is this legal advice?"** No. It's information, plus a polite request for a disclosure the law already requires.
- **"So the landlord is hiding this?"** No. Rosa's landlord answered from FEMA's map, which says minimal hazard. Her lease is missing items the law requires, but the bigger gap is that no one puts the city's own records in front of the renter.
- **"Which SDGs?"** SDG 11 first: 11.1 (safe housing) and 11.5 (fewer deaths from water-related disasters). Supported by 13.1 (climate resilience) and 6.1 (safe drinking water). If a judge asks about open data, 16.10 (public access to information) also fits.

## Demo results (live, Dec 5, 2026)

| | Basement, 90-20 183rd St, Hollis | Upper floor, 110-11 Queens Blvd, Forest Hills |
| --- | --- | --- |
| FEMA flood zone | X, "Area of minimal flood hazard" | X, "Area of minimal flood hazard" |
| City heavy-rain model (about 2 inches an hour, within 100 feet) | **Deep flooding, 1 foot or more**, higher than part of the basement | None at the address (flooding shows about a block away on the map) |
| Water pipe (city lead pipe records) | **Lead** (record type: excavation) | Not lead (property record: 110-17 Queens Blvd, field inspection) |
| Flooding from the sea | Not in a coastal flood zone, now or in the 2050s and 2080s | Same |

The page doesn't show a "recovery difficulty" score for either address any more: since the redesign it appears only where the sea can reach.

## Sources

- [NY Real Property Law § 231-b](https://www.nysenate.gov/legislation/laws/RPP/231-B)
- [Queens Post: mother and son died in a basement at 90-11 183rd St, Hollis](https://queenspost.com/queens-storm-death-toll-rises-to-11-after-three-bodies-found-in-flooded-flushing-basement-nypd)
- [Cambridge University Press: immediate injury deaths from Ida's remnants in NYC (11 of 13 in basements)](https://www.cambridge.org/core/journals/disaster-medicine-and-public-health-preparedness/article/immediate-injury-deaths-related-to-the-remnants-from-hurricane-ida-in-new-york-city-september-12-2021/69BD8C527FD016A2CAC703C7023B2251)
- [Cornell NRCC: Central Park's record 3.15 in hour](https://www.nrcc.cornell.edu/services/blog/2021/09/03/index.html)
- [La Voce di New York, Dec 3, 2026: revised basement legalization proposal](https://lavocedinewyork.com/en/new-york/2026/12/03/city-proposes-ten-year-path-to-legalize-thousands-of-basement-apartments/)
- [New York Fed press release, May 22, 2024: the 10% figure](https://www.newyorkfed.org/newsevents/news/regional_outreach/2024/20240522)
- [NYC DEP lead service line inventory (`jqfp-uff7`)](https://data.cityofnewyork.us/api/views/jqfp-uff7)
- [FEMA National Flood Hazard Layer](https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer)
- [NYC Stormwater Flood Maps (`9i7c-xyvv`)](https://catalog.data.gov/dataset/nyc-stormwater-flood-maps)
- [NYC Flood Vulnerability Index (`mrjc-v9pm`)](https://data.cityofnewyork.us/api/views/mrjc-v9pm)
- UN SDG targets: [Goal 11 (11.1, 11.5)](https://sdgs.un.org/goals/goal11), [Goal 13 (13.1)](https://sdgs.un.org/goals/goal13), [Goal 6 (6.1)](https://unric.org/en/sdg-6/)
- [NLS: New York lead disclosure rule (covers lead paint)](https://nls.org/about/news/resources/lead-disclosure-rule/)
