# FloodLease — Hackathon Handoff

Dec 5, 2026 · Simone Wang

## TL;DR

FloodLease is a one-page web app for NYC renters. You type an address, optionally snap a photo of your lease, and in seconds you get four things. First, the coastal and rainfall flood risk at that address. Second, whether the lease includes the flood disclosure New York has required since June 21, 2023. Third, a climate-adjusted monthly cost. Fourth, a ready-to-send email asking the landlord for the missing disclosure.

- **SDGs:** 11 (Sustainable Cities) and 13 (Climate Action).
- **Stack:** Next.js (one page and two API routes) + Claude (Sonnet 5.5 for the lease audit with vision + JSON-schema output; Haiku 5.5 for the disclosure email and Spanish summary) + the browser's built-in speech for the voice + NYC Open Data.
- **Deadline:** submit and demo by 3:30 PM today.

## Problem and evidence

Renters sign leases without seeing their flood risk, even though state law requires landlords to disclose it, and basement tenants face the most danger.

- **The law ([NY Real Property Law § 231-b](https://www.nysenate.gov/legislation/laws/RPP/231-B), effective June 21, 2023):** every residential lease must say whether the unit is in a FEMA floodplain, a Special Flood Hazard Area (the "100-year floodplain") or a moderate-risk flood area. It must also list past flood damage the landlord knows or reasonably should know about, and include a notice that renters can buy flood insurance through FEMA's National Flood Insurance Program (NFIP).
- **The stakes:** Ida's remnants killed 13 people in NYC in 2021, and 11 of them died in basement apartments. DOB found that five of the six apartments involved had been illegally converted.
- **What FEMA maps miss:** the city's Stormwater Resiliency Plan warns that extreme rain can flood any part of the city, including inland neighborhoods miles from the shore.
- **The insurance gap:** renters insurance does not cover most flood damage. NFIP contents-only policies are advertised from about $100 a year, but they usually do not cover belongings in a basement or on the lowest floor.
- **This week's news hook:** on December 3, 2026, the Mamdani administration published a proposed DOB rule giving owners a 10-year path to legalize basement apartments. Basements in flood-prone areas are excluded. The public hearing is January 5, 2027 ([La Voce di New York](https://lavocedinewyork.com/en/new-york/2026/12/03/city-proposes-ten-year-path-to-legalize-thousands-of-basement-apartments/)).
- **Why flood zones are excluded:** [Local Law 126 of 2024](https://www.nyc.gov/assets/buildings/local_laws/ll126of2024.pdf), § 28-507.2, bars basements in the "10-year rainfall flood risk area" or the coastal flood risk area from the program. Those areas come from DEP's [Interim Flood Risk Area Map](https://rules.cityofnewyork.us/rule/interim-flood-risk-area-map/), in effect since September 23, 2025. At a 2024 Council hearing, HPD put the 10-year rainfall area at roughly a 2-inch-per-hour storm.
- **Who lives there:** the New York Fed estimates that about 10% of low-income and immigrant New Yorkers live in census tracts with many flood-exposed basement apartments ([NY Fed brief, May 2024](https://www.newyorkfed.org/medialibrary/media/outreach-and-education/climate/Flood-Risk-and-Basement-Housing-Brief)).

## Who it helps

Basement tenants face the most flood danger and are the core user. Every NYC renter benefits, along with the landlords and advocates around them. Rows marked "later" are not in today's MVP.

| Who                                                    | What it helps with                                                                                                                                         | How FloodLease does it                                                                                                                                           |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Basement and cellar tenants                            | Knowing about life-threatening rainfall flooding, the kind that killed 11 basement residents during Ida, and that their belongings are largely uninsurable | Basement flag + stormwater map check + "contents largely uninsurable" badge + a flag when the unit sits where the city's legalization program excludes basements |
| Renters signing or renewing a lease                    | Getting the flood disclosure the law already requires, before they sign                                                                                    | Lease photo → § 231-b checklist with quoted evidence → one-click disclosure request to the landlord                                                              |
| Apartment hunters with no lease yet                    | Comparing units by real cost and flood risk, not just rent                                                                                                 | Address-only mode → risk card + climate-adjusted rent                                                                                                            |
| Tenants who don't read English well                    | Understanding their flood risk and rights in their own language                                                                                            | Spoken summary in their language (e.g. Spanish), read aloud by the browser                                                                                       |
| Households in high-vulnerability neighborhoods         | Seeing that risk is not only about water but also about how hard it is to recover                                                                          | Shows the tract's social-vulnerability score (FSHRI) next to the flood tiers                                                                                     |
| Small landlords (condo and co-op owners renting units) | Complying with § 231-b before a tenant or court asks                                                                                                       | The same checklist shows which disclosure items their rider is missing                                                                                           |
| Legal aid, tenant organizers, housing counselors       | Screening clients' leases quickly and starting the paper trail                                                                                             | Audit + drafted request email; bulk upload later                                                                                                                 |
| City agencies and researchers                          | Seeing where disclosure gaps and flood risk overlap (SDG 11 × 13)                                                                                          | Later, opt-in only: anonymized, aggregated audit results. Today's MVP stores nothing                                                                             |

## User workflow

The address is required; the lease photo is optional. The address drives all the risk data and works for someone still apartment hunting. The photo turns on the lease audit.

1. **Enter:** NYC address, floor (basement/cellar, ground or upper), monthly rent. Optional: a photo of the lease or its flood rider page.
2. **Click "Audit."** Results should appear in about 5 seconds.
3. **Results, all on the same page:**
    - **Flood-risk card:** coastal storm-surge and tidal tiers for now, the 2050s and the 2080s, plus rainfall flood exposure.
    - **Lease checklist:** a ✓ or ✗ for each required § 231-b item, quoting the lease text found.
    - **Climate-adjusted rent:** rent plus estimated flood insurance, or a "contents largely uninsurable" badge for basements.
    - **Legalization flag (basement and cellar units only):** shown when the address falls in the rainfall or coastal flood area that the city's basement legalization program excludes.
    - **Request disclosure:** a drafted email to the landlord (copy or mailto).
    - **Explain aloud:** a spoken summary in the tenant's language, written by Claude Haiku 5.5 and read aloud by the browser.

## Architecture and data

Two API routes run in parallel: `/api/risk` takes the address and `/api/lease` takes the photo. The page merges their results. Every step has an offline fallback, so the demo cannot break.

```mermaid
flowchart LR
    A["Your inputs<br/>address, floor, rent"] --> B["Geocode<br/>NYC GeoSearch"]
    B --> C["Coastal tiers<br/>FVI mrjc-v9pm"]
    C --> D["Rainfall flooding<br/>Stormwater map"]
    P["Lease photo<br/>optional"] --> L["Lease audit<br/>vision + strict JSON"]
    D -- "/api/risk" --> R["Results page<br/>risk card · § 231-b checklist · true rent · disclosure email · voice explainer"]
    L -- "/api/lease" --> R
```

The results page waits for both routes; if there's no photo, it shows the risk data alone.

| Step                       | Source                                                                                                                                                                                                                                              | What it returns                                                                                                                                                                                                               | Fallback                                                                       |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Address to coordinates     | [NYC GeoSearch](https://labs-geosearch-docs.netlify.app/docs) `/v2/search` (free, no key; Pelias GeoJSON)                                                                                                                                           | lat/lon from `features[0].geometry.coordinates`, BBL                                                                                                                                                                          | Hardcoded coordinates for the demo addresses                                   |
| Coastal risk               | [NYC Flood Vulnerability Index](https://data.cityofnewyork.us/api/views/mrjc-v9pm), `mrjc-v9pm`, queried by point with SoQL `intersects()` (verified live)                                                                                          | One census-tract row: `geoid`, `fshri` (social vulnerability, 1–5), storm-surge tiers `ss_cur`/`ss_50s`/`ss_80s`, tidal tiers `tid_20s`/`tid_50s`/`tid_80s` (1–5, as text). **Missing field = not exposed in that scenario.** | Download the GeoJSON once and do the point-in-polygon lookup locally (turf.js) |
| Rainfall risk              | [Moderate stormwater flood layer](https://services2.arcgis.com/IsDCghZ73NgoYoz5/ArcGIS/rest/services/Moderate_Current_Sea_Levels/FeatureServer) (2.13 in/hr, current sea level; NYC Stormwater Flood Maps `9i7c-xyvv`), point query (verified live) | `Flooding_Category`: **1** = nuisance flooding (4 in to under 1 ft); **2** = deep and contiguous flooding (1 ft or more); no feature = outside the modeled flooding                                                           | Pre-saved results for the demo addresses                                       |
| Basement legalization flag | Rainfall result as a stand-in for DEP's 10-year rainfall flood risk area (about 2 in/hr; the official interim map is not published as open data)                                                                                                    | "This basement is in an area the city's legalization program excludes" (show only for basement or cellar units)                                                                                                               | Same as rainfall                                                               |
| Lease audit                | Claude Messages API (`claude-sonnet-5-5`): image block + structured outputs (`output_config.format` with the JSON schema). If it feels slow on stage, try `claude-haiku-5-5` with the same schema                                                   | The § 231-b checklist (schema below)                                                                                                                                                                                          | A sample lease processed ahead of time                                         |
| Rent math                  | Code                                                                                                                                                                                                                                                | Climate-adjusted rent                                                                                                                                                                                                         | —                                                                              |
| Disclosure email           | Claude Haiku 5.5 (`claude-haiku-5-5`): one call that also writes the Spanish summary                                                                                                                                                                | Email to the landlord                                                                                                                                                                                                         | Fill-in template                                                               |

The coastal index has no rainfall column, so rainfall risk must come from the stormwater map.

**Verified request shapes** (lon/lat order; URL-encode in code):

```text
# 1. Geocode
GET https://geosearch.planninglabs.nyc/v2/search?text=<address>&size=1

# 2. Coastal tiers + social vulnerability (tested: a Queens point returned geoid 36081035700, fshri 5, ss_cur/ss_50s/ss_80s 1)
GET https://data.cityofnewyork.us/resource/mrjc-v9pm.json
    ?$select=geoid,fshri,ss_cur,ss_50s,ss_80s,tid_20s,tid_50s,tid_80s
    &$where=intersects(the_geom,'POINT(<lon> <lat>)')

# 3. Rainfall flooding (empty features = outside the modeled flood area)
GET https://services2.arcgis.com/IsDCghZ73NgoYoz5/ArcGIS/rest/services/Moderate_Current_Sea_Levels/FeatureServer/0/query
    ?geometry=<lon>,<lat>&geometryType=esriGeometryPoint&inSR=4326&outFields=Flooding_Category&returnGeometry=false&f=json
```

## Lease audit schema

The vision call returns one status per required item, plus the lease text it relied on. Use strict JSON-schema mode so the UI never has to parse free text.

```json
{
	"rider_present": true,
	"items": {
		"1a_fema_floodplain": {
			"status": "disclosed | missing | unclear",
			"quote": "..."
		},
		"1b_sfha_100yr": {
			"status": "disclosed | missing | unclear",
			"quote": "..."
		},
		"1c_moderate_risk_500yr": {
			"status": "disclosed | missing | unclear",
			"quote": "..."
		},
		"1d_prior_flood_damage": {
			"status": "disclosed | missing | unclear",
			"quote": "..."
		},
		"2_renter_flood_insurance_notice": {
			"status": "disclosed | missing | unclear",
			"quote": "..."
		}
	},
	"unit_floor_mentioned": "basement | cellar | ground | upper | unknown",
	"landlord_name": "...",
	"confidence": 0.0
}
```

- **Prompt rule:** mark an item "disclosed" only if the quote supports it. A blurry or partial page gets "unclear", never a guess.
- **Cross-check:** if the lease says "not in a floodplain" but the data shows a coastal tier or a stormwater flooding area, flag it as "Data suggests risk your lease doesn't mention."

The five keys match the statute exactly: subdivision 1 has four items, (a) through (d), and subdivision 2 requires the renter flood-insurance notice. Item (c) is the Moderate Risk Flood Hazard Area, also called the "500-year floodplain." Items (b) and (c) refer to FEMA's current Flood Insurance Rate Maps. In NYC those are the 2007 maps, the ones NFIP uses to set premiums. The coastal index uses FEMA's newer preliminary maps, so treat a mismatch as "worth asking about," not proof of a violation.

## Climate-adjusted rent

For units above ground, add the estimated NFIP contents premium to the rent. For basements, show a badge instead of a premium, because NFIP usually doesn't cover belongings there.

$$\text{Rent}_{\text{true}} = R + \frac{P_{\text{NFIP}}}{12}$$

- **R:** the monthly rent the user enters.
- **P_NFIP:** the estimated annual NFIP contents-only premium. Start at the advertised floor of about $100 a year. For higher risk tiers, use a multiplier the team picks, labeled "estimate; get a real quote at FloodSmart." Real premiums are priced per property, so never present this as a quote.
- **Basement or cellar unit:** show "Contents largely uninsurable" in red, plus the stormwater result. This is the demo's punchline.

## Wow features for OpenAI judges

What impresses: multimodal input live on stage, a voice that speaks the tenant's language, and an action at the end instead of just an answer.

1. **Live lease photo:** point a phone at a printed lease and watch the checklist turn red, with quoted evidence ([Claude vision + structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)).
2. **"Explain in Español":** Claude Haiku 5.5 writes a three-sentence plain-language summary in the tenant's language, and the browser's built-in speech (`speechSynthesis`, lang `es-US`) reads it aloud. No extra key is needed. Spanish voices vary by browser and OS, so test on the demo laptop.
3. **Two models, one job each:** Sonnet 5.5 does the legal reading, where accuracy matters. Haiku 5.5 does the fast, cheap text (email and translation). Say this on stage: it shows deliberate model choice.
4. **Action, not just an answer:** a one-click disclosure request to the landlord.
5. **Sources under every claim:** the law section and dataset ID, so judges see it is grounded.
6. **If organizers hand out OpenAI credits:** swap in OpenAI Realtime for a two-way voice conversation, and the Decisions API (`gpt-6-luna`, generally available since October 22, 2026) for instant ✓/✗ per item. Both are OpenAI features these judges will recognize.

## Build plan to 3:30 PM

Two people work in parallel: Person A owns the data route and Person B owns vision and the UI. Merge at 14:45.

- [ ] **13:35–13:45 (both):** Set up Next.js with the Anthropic API key, as a server-side environment variable only. Pick 2 demo addresses (an inland basement inside the stormwater flood zone, plus an upper-floor unit for comparison) and check their data by hand.
- [ ] **13:45–14:30 (A):** `/api/risk`: geocode → coastal index lookup → stormwater lookup. Save the fallback JSON for both demo addresses.
- [ ] **13:45–14:30 (B):** `/api/lease`: image upload → Claude Messages API with the JSON schema. Prepare a printed sample lease with the rider missing.
- [ ] **14:30–14:50 (B):** Results page: risk card, checklist, rent, email button.
- [ ] **14:30–14:50 (A):** Rent math, disclosure email (Claude Haiku 5.5), sources line under each card.
- [ ] **14:50–15:10 (B):** "Explain in Español": Claude Haiku 5.5 writes the summary and `speechSynthesis` reads it aloud.
- [ ] **15:10–15:25 (both):** Two rehearsals of the 30-second demo with fallbacks switched on, then submit.

**If you fall behind, cut in this order:** (1) the live stormwater query, switching to saved results; (2) the spoken summary, switching to on-screen Spanish text; (3) the LLM email, switching to a template. Never cut the lease vision audit or the coastal data.

## 30-second demo script

Open with the human stakes, show one live photo, and end on the email.

1. **0–5 s, the hook:** "Two days ago, the city proposed legalizing basement apartments, except in flood zones. Ida killed 11 New Yorkers in basements. The law requires every lease to disclose flood risk, and most tenants never check."
2. **5–15 s, live:** type the basement demo address, then photograph the printed lease. The checklist turns red: "3 of 5 required disclosures missing."
3. **15–22 s, the data:** the risk card shows "Deep flooding (1 ft+)" in a 2-inch-per-hour storm, the coastal tier and the flag "outside the legalization program," and the rent card shows "Contents largely uninsurable."
4. **22–27 s, the voice:** tap "Explain in Español" and let the voice speak for 3 seconds.
5. **27–30 s, the action:** tap "Request disclosure" to show the drafted email. Close: "FloodLease: know before you sign."

## Risks and open questions

The biggest risks are making claims we can't support on stage and a live API call failing during the demo.

- **Say "proposed," not "new rules."** The December 3, 2026 basement rule is a DOB proposal published in the City Record. Its hearing is January 5, 2027, and DOB is not yet accepting applications.
- **The rainfall layer is a stand-in.** It models a 2.13 in/hr storm, while DEP's official 10-year rainfall area (about 2 in/hr) is not published as open data. Label the legalization flag "approximate."
- **The FEMA map versions differ.** § 231-b points to FEMA's current maps (2007 in NYC), while the coastal index uses FEMA's preliminary maps. Phrase a mismatch as "worth asking your landlord about."
- **A tract is not a building.** The coastal index works at census-tract level, so phrase results as "data suggests risk," never "your building floods."
- **The rainfall layer's owner is unconfirmed.** It is published on ArcGIS under the city's modeling consultant (Arcadis), not confirmed as the official city service, so keep the saved fallback JSON ready.
- **Not legal advice.** Put a one-line disclaimer under the checklist.
- **Privacy:** lease photos contain personal data. Process them in memory and store nothing.

- [ ] **Pick the 2 demo addresses (about 2 minutes, by hand):** open the city's [stormwater flood map](http://nyc.gov/stormwater-map), choose "Moderate flood, current sea levels," and click a residential street inside a dark-blue (deep flooding) patch, ideally in Queens. Copy a nearby address. For the comparison address, use an upper-floor unit outside any shaded area. Run the three verified requests on both and save the JSON as fallbacks. Blind coordinate guesses mostly miss, because the flood areas are narrow strips along low streets.

## Scorecard after verification

FloodLease now scores 24 out of 25, up from 22: the news hook is confirmed and every data call has been tested.

| Criterion | Score | Why                                                                                              |
| --------- | ----- | ------------------------------------------------------------------------------------------------ |
| Novelty   | 5     | No tool combines the lease-disclosure audit, city flood data and the basement legalization rules |
| NYC data  | 5     | Two live city layers queried by point, plus the tract's social-vulnerability score               |
| Hook      | 5     | The city proposed the basement rule two days ago, and flood zones are its exclusion              |
| Build     | 4     | All three requests verified; the voice needs no extra API key, so the remaining risk is wiring   |
| Wow       | 5     | Live lease photo, a voice in the tenant's language and a drafted email                           |

## Sources

- [NY Real Property Law § 231-b, flood history and risk notice](https://www.nysenate.gov/legislation/laws/RPP/231-B)
- [Apartment Law Insider: § 231-b effective June 21, 2023](https://apartmentlawinsider.com/blogs/chatrani-sereena-ramprashad/notify-tenants-flood-risk-history-and-insurance)
- [NYC Flood Vulnerability Index, mrjc-v9pm (column metadata)](https://data.cityofnewyork.us/api/views/mrjc-v9pm)
- [NYC Stormwater Flood Maps, 9i7c-xyvv](https://catalog.data.gov/dataset/nyc-stormwater-flood-maps)
- [ArcGIS layer: Moderate stormwater flood, current sea levels](https://services2.arcgis.com/IsDCghZ73NgoYoz5/ArcGIS/rest/services/Moderate_Current_Sea_Levels/FeatureServer)
- [NYC Stormwater Resiliency Plan announcement](https://www.nyc.gov/office-of-the-mayor/news/367-21/mayor-de-blasio-releases-nyc-s-first-ever-citywide-analysis-rainfall-based-flooding-plan-for)
- [ABC7: Ida deaths in basement apartments](https://abc7ny.com/amp/post/basement-apartments-ida-flooding-illegal-nyc/11008416/)
- [NYC Housing Recovery: flood insurance for renters](https://www.nyc.gov/site/housingrecovery/preparedness/flood-insurance.page)
- [NYC Emergency Management: renters and flood insurance](https://nyc.gov/site/em/ready/renters-and-flood-insurance.page)
- [NerdWallet: flood insurance for renters](https://www.nerdwallet.com/article/insurance/flood-insurance-renters)
- [DOB proposed basement legalization rules](https://www.nyc.gov/site/buildings/dob/pr-legalizing-basement.page)
- [InfoQ: OpenAI DevDay 2026 recap](https://infoq.com/news/2026/10/openai-devday-2026)
- [Claude docs: structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)
- [Claude API docs: Messages (image content blocks)](https://platform.claude.com/docs/en/api/http/messages)
- [La Voce di New York: city proposes 10-year path to legalize basement apartments (Dec 3, 2026)](https://lavocedinewyork.com/en/new-york/2026/12/03/city-proposes-ten-year-path-to-legalize-thousands-of-basement-apartments/)
- [Local Law 126 of 2024 (basement temporary residence program)](https://www.nyc.gov/assets/buildings/local_laws/ll126of2024.pdf)
- [DEP Interim Flood Risk Area Map rule (effective Sept 23, 2025)](https://rules.cityofnewyork.us/rule/interim-flood-risk-area-map/)
- [Council hearing, Nov 19, 2024: inland flood risk mapping for basement ADUs](https://citymeetings.nyc/city-council/2024-11-19-0100-pm-committee-on-housing-and-buildings/chapter/inland-flooding-risk-assessment-and-mapping-for-basement-adu-safety)
- [New York Fed: Flood Risk and Basement Housing (May 2024)](https://www.newyorkfed.org/medialibrary/media/outreach-and-education/climate/Flood-Risk-and-Basement-Housing-Brief)
- [NYC GeoSearch API docs](https://labs-geosearch-docs.netlify.app/docs)
- [Moderate stormwater layer: field and domain metadata](https://services2.arcgis.com/IsDCghZ73NgoYoz5/ArcGIS/rest/services/Moderate_Current_Sea_Levels/FeatureServer/layers?f=pjson)
