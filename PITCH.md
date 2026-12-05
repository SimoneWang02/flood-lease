# FloodLease pitch: 2 minutes

**The line to land:** *The law asks about the wrong map. FloodLease shows you the right one.*

- **Deck:** https://claude.ai/artifact/HT3KmNW16vf5Zznbv1raZd (5 slides; the speaker notes hold this script).
- **Script page with a rehearsal timer:** https://claude.ai/artifact/2n5jnR2q1sndDakEdUCmLD (also `PITCH.html` in the repo).

Rosa and the sample lease are made up. Every other fact was checked on Dec 5, 2026 (sources at the bottom).

## The problem we're tackling

**One question:** *What does the city already know about this apartment that your lease doesn't tell you?*

Renters sign blind. The city keeps public records on an apartment's flood risk and on its water line, but none of that reaches the lease. FloodLease shows three gaps, each wider than the one before:

| Gap | Whose gap | Where it shows in the pitch |
| --- | --- | --- |
| The lease leaves out disclosures § 231-b requires: 3 of 5 are missing in the sample | The landlord's | Beat C: the lease |
| The law asks about FEMA's map, which rates Rosa's block minimal hazard, while the city's rain model shows deep flooding | The law's | The twist, then Rosa's block |
| No lease asks about the water line, and the city's inventory lists Rosa's as lead | Nobody's | Beat B: the pipes |

### SDG targets

Lead with SDG 11 (Sustainable Cities), then add one supporting target for each hazard.

| Target | What it says | Where FloodLease meets it |
| --- | --- | --- |
| **11.1** | Access for all to adequate, safe and affordable housing | The one question: is this apartment safe? It covers both the flood and the pipe. |
| **11.5** | Fewer deaths and people affected by disasters, including water-related disasters, with a focus on the poor and people in vulnerable situations | 11 of Ida's 13 NYC deaths were in basements. The New York Fed's 10% of low-income and immigrant New Yorkers. |
| 13.1 | Stronger resilience to climate-related hazards and natural disasters | The rain model that FEMA's map misses |
| 6.1 | Safe and affordable drinking water for all | The lead service line card |

**One line for a slide or the submission form:** *SDG 11: safe housing (11.1) and fewer deaths from water-related disasters (11.5), supported by climate resilience (13.1) and safe drinking water (6.1).*

Don't claim 3.9 (deaths from water contamination). It implies the water is contaminated, and a lead line is a record of the pipe, not a water test.

## Before you go on stage

- Restart `npm run dev`, then open `http://localhost:3000` in the browser you'll present from.
- Type these two addresses **exactly as written**, because the offline copies are saved under them:
  1. `90-20 183rd St, Hollis, Queens`: set floor to **basement** and enter a rent.
  2. `110-11 Queens Blvd, Forest Hills, Queens`: used only if you have spare time.
- Have the sample lease ready to upload: `/tmp/claude-1000/s/418689873926/scratchpad/lease/sample-lease.png` (Maple Court Realty LLC, marked "SAMPLE – FOR DEMO"). Copy it somewhere permanent; that folder can be cleared.
- **Shaky Wi-Fi?** Add `FLOODLEASE_FORCE_FALLBACK=1` to `.env` and restart. Results then load instantly from `data/fallback/`, with the badge "Saved data (offline copy)". Without it, a slow city API costs up to about 5 s and then falls back on its own. NYC Open Data timed out twice during setup today.
- **At 3:15, do one full run and mark which cut lines apply.** A card that isn't working means its beat is skipped, and the script still holds together.

## Script

The four beats marked **CUT** depend on new cards. Status at 15:03: all four work (banner A, lead card B, lease checklist C, action pack D). The other session ran the sample lease 3 times: 3 of 5 missing each time, in 3.6–7 s.

| Time | Beat | Say | Screen |
| --- | --- | --- | --- |
| 0:00 | **Rosa signs** | "Meet Rosa. She's about to rent a basement on 183rd Street in Hollis, Queens. New York law requires her lease to disclose flood risk. Hers says: floodplain? No. 100-year flood zone? No. And her landlord isn't lying: FEMA rates this block *minimal flood hazard*." | Slide 1 |
| 0:15 | **The twist** | "But FEMA maps floods from the ocean and rivers, not from rain. On this block, during Ida's record rain, water broke through a basement wall, and a mother and her son drowned. 11 of the 13 New Yorkers Ida killed died in basements. **The law asks about the wrong map.**" | Slide 2 |
| 0:33 | **Demo: Rosa's block** | Type address 1, floor basement. "FloodLease checks the city's own maps. That ring is Rosa's building, on the dark-blue strip: *deep flooding, a foot or more*, in a 2-inch-an-hour storm, less rain than Ida." **CUT A (red banner):** "And as a basement here, it may not qualify under the city's proposed legalization rule." | App (slide 3 is the backup) |
| 0:51 | **CUT B: the pipes** | Point at the red lead card. "And something no lease asks about: the city's records list the water line to this building as lead." | App |
| 0:59 | **CUT C: the lease** | Upload the sample lease. Start talking while it loads (4–7 s). "Now Rosa's lease. Claude reads the photo against the five disclosures § 231-b requires..." When it appears: "3 of 5 missing, and a flag: data suggests risk her lease doesn't mention." | App |
| 1:15 | **Why now** | "This week the city published a revised proposal to legalize basement apartments, and basements in flood-prone areas are still left out. The New York Fed says 10% of low-income and immigrant New Yorkers live where flood-exposed basements cluster. Those are exactly the tenants FEMA's map misses." | Slide 4 |
| 1:33 | **CUT D: one tap** | Click "Draft landlord email" (about 4 s). Point at the email to Maple Court Realty LLC listing the three missing items, then at the free lead test kit link. "Then one tap: FloodLease drafts the disclosure request to her landlord, listing the three missing items, and links a free lead test kit." | App |
| 1:47 | **Close** | "FloodLease. The law asks about the wrong map. We show you the right one. Know before you sign." | Slide 5 |

**If you run long,** cut in this order:
1. Sentence A (the banner).
2. The New York Fed sentence.
3. Beat B (the pipes).

Keep the lease beat if it works. It's the live moment judges remember.

**If you have spare time** (rehearsal under 1:45), add the comparison after beat C (the lease): type address 2 and say "Forest Hills: same FEMA rating, no modeled flooding at this address, and a non-lead line. Two leases that say the same thing. Two very different apartments."

**If the app fails on stage,** stay calm and say: "The city's open-data API is slow right now. Here's what it returned for Rosa's block an hour ago." Then show slide 3, which has both results written out.

## Wording guardrails

- Say "**revised proposal**", never "new rules". The basement program is a proposal with a hearing on Jan 5, 2027.
- Say "**may not qualify under the proposed rule**", never "is illegal" or "will be excluded".
- Say "**the city's inventory lists the service line as lead**", never "your water has lead". A lead line is a record of the pipe, not a water test. The app links the city's free test kit.
- Say "**the city's model shows**" or "**data suggests**", never "your building floods". The rain check covers about 100 ft around the address, and the recovery score is for the census tract.
- Call it the "**sample lease**". Maple Court Realty LLC is made up. On a real lease, the app says "not found in the pages you uploaded", because a single photo isn't the whole lease.
- **Never name the Ida victims.** "A mother and her son" is enough.
- No insurance prices. The true-cost card's "Contents largely uninsurable" badge is the point; any premium shown is an estimate, not a quote.
- Don't claim "the law has no penalty". We haven't verified it.
- Say "**your lease doesn't tell you**", never "**your landlord is hiding it**". Rosa's landlord answered honestly from FEMA's map, and we found no New York law that makes landlords disclose a lead service line (the disclosure rules cover lead *paint*).

## Q&A prep

- **"What if the landlord ignores the email?"** Rosa already has the answer before she signs. That's the point.
- **"Where does the legalization exclusion come from?"** The proposed rule leaves out basements in flood-prone areas. The city's official rainfall-risk map isn't open data, so the banner uses the stormwater map as a stand-in and says "Approximate".
- **"Where does the insurance multiplier come from?"** It's our rough estimate, labeled as one. Real premiums are priced per property. For a basement the point is the badge: contents are largely uninsurable.
- **"Is the lead line confirmed?"** The city DEP's service-line inventory lists 90-20 183rd St as lead, with record type "Excavation". It describes the pipe to the lot, not the water in the glass, so the app links the free test kit.
- **"Is that a real lease?"** No, it's a sample we made and marked SAMPLE. Real leases run many pages, so results say "not found in the pages you uploaded."
- **"Is a census tract the same as a building?"** No, and the app says so. Rain flooding is checked within about 100 ft of the address. The recovery score covers the neighborhood.
- **"Is the rain layer official?"** It's a hosted copy of DEP's NYC Stormwater Flood Maps (Open Data `9i7c-xyvv`), moderate scenario. We label it approximate and keep saved copies in case it goes down.
- **"Why 100 ft?"** The modeled flood areas follow the streets, and an address point sits on the roof. An exact-point check missed the flooding on Rosa's street.
- **"Why not just use FEMA?"** We checked FEMA's flood map. Both demo addresses are Zone X, minimal hazard. That's the gap.
- **"Why basements?"** 11 of Ida's 13 NYC deaths. And the city's own legalization proposal leaves out basements in flood-prone areas.
- **"Why two models?"** Claude Sonnet 5.5 reads the lease photo against five legal items, with quoted evidence and strict JSON, where accuracy matters. Claude Haiku 5.5 drafts the landlord email, fast and cheap.
- **"Is this legal advice?"** No. It's information, plus a polite request for a disclosure the law already requires.
- **"So the landlord is hiding this?"** No. Rosa's landlord answered from FEMA's map, which says minimal hazard. Her lease is missing items the law requires, but the bigger gap is that no one puts the city's own records in front of the renter.
- **"Which SDGs?"** SDG 11 first: 11.1 (safe housing) and 11.5 (fewer deaths from water-related disasters). Supported by 13.1 (climate resilience) and 6.1 (safe drinking water). If a judge asks about open data, 16.10 (public access to information) also fits.

## Demo results (live, Dec 5, 2026)

| | 90-20 183rd St, Hollis | 110-11 Queens Blvd, Forest Hills |
| --- | --- | --- |
| FEMA flood zone | X, "Area of minimal flood hazard" | X, "Area of minimal flood hazard" |
| City rain model (2.13 in/hr, within 100 ft) | **Deep flooding, 1 ft or more** | None at the address (flooding shows about a block away on the map) |
| Water service line (DEP inventory) | **Lead** (record type: excavation) | Non-lead (lot record: 110-17 Queens Blvd, field inspection) |
| Coastal flooding | Not exposed | Not exposed |
| Recovery difficulty (FSHRI) | **Very high (5 of 5)** | Moderate (3 of 5) |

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
