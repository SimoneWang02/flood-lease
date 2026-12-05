# FloodLease

FloodLease is a one-page web app for New York City renters. You type an address and see the coastal and rainfall flood risk there. Planned next: an audit of a lease photo for the flood disclosure that NY Real Property Law § 231-b has required since June 21, 2023, a climate-adjusted rent estimate, a drafted email asking the landlord for that disclosure, and a spoken summary in the tenant's language.

**Status:** Milestone 1. This covers the address → risk data route (`POST /api/risk`) and a minimal page that shows its raw JSON. Built with Next.js 16 (App Router), TypeScript and Tailwind CSS 4.

## Run it

You need Node 20.9 or later.

```bash
git clone https://github.com/SimoneWang02/concrete-canoe-hackathon.git
cd concrete-canoe-hackathon
npm install
cp .env.example .env   # fill in ANTHROPIC_API_KEY (not used yet in Milestone 1)
npm run dev
```

Then open http://localhost:3000.

## API

`POST /api/risk` with the body `{"address": "..."}`.

Example response for `120 Broadway, Manhattan` (from `data/fallback/120-broadway-manhattan.json`):

```json
{
  "lat": 40.708233,
  "lon": -74.010542,
  "coastal": {
    "fshri": 1,
    "ss_cur": 2,
    "ss_50s": 2,
    "ss_80s": 2,
    "tid_20s": null,
    "tid_50s": null,
    "tid_80s": 2
  },
  "rainfall": {
    "category": null
  }
}
```

- `coastal` holds NYC Flood Vulnerability Index scores from 1 to 5 for the census tract. `ss_*` are storm surge scenarios (current, 2050s, 2080s) and `tid_*` are tidal flooding scenarios (2020s, 2050s, 2080s). `null` means the tract is not exposed in that scenario.
- `fshri` is the Flood Susceptibility to Harm and Recovery Index, from 1 to 5.
- `rainfall.category` comes from the moderate stormwater scenario (2.13 in/hr of rain, current sea levels). It is the worst category found within 30 m (about 100 ft) of the point, because the modeled flood areas follow the streets while an address point sits on the building:
  - `1` = nuisance flooding (4 in to under 1 ft)
  - `2` = deep and contiguous flooding (1 ft or more)
  - `null` = outside the modeled flooding
- The `X-FloodLease-Source` response header is `live` or `fallback`.
- Errors return `{"error": "..."}`:
  - `400`: the body isn't JSON, `address` is missing or empty, or it's longer than 200 characters.
  - `502`: the live lookup failed and there's no fallback file for that address.

## Fallbacks

If any upstream call fails or takes more than 5 s, the route serves `data/fallback/<slug>.json`. The slug is the lowercased address with each run of non-alphanumeric characters turned into `-`, and leading or trailing dashes removed. For example, `120 Broadway, Manhattan` becomes `120-broadway-manhattan`.

Set `FLOODLEASE_FORCE_FALLBACK=1` in `.env` to skip live calls entirely, for demo rehearsals or bad Wi-Fi.

To add a fallback, save the route's live output for that address to `data/fallback/<slug>.json`.

## Data sources

- [NYC GeoSearch](https://labs-geosearch-docs.netlify.app/docs): turns the address into coordinates.
- [NYC Flood Vulnerability Index (`mrjc-v9pm`)](https://data.cityofnewyork.us/api/views/mrjc-v9pm): coastal scores and `fshri` for the census tract.
- [Moderate stormwater flood layer](https://services2.arcgis.com/IsDCghZ73NgoYoz5/ArcGIS/rest/services/Moderate_Current_Sea_Levels/FeatureServer), from [NYC Stormwater Flood Maps (`9i7c-xyvv`)](https://catalog.data.gov/dataset/nyc-stormwater-flood-maps): the rainfall category.

Tract-level data suggests the flood risk in the area, not at a specific building. FloodLease is not legal advice.

See `FloodLease/README.md` for the team's idea review (in Chinese).

## License

[MIT](LICENSE)
