# Data Contract

The static data contract is versioned under `/data/v1`.

## Files

- `/data/v1/crops.json`: crop planning and care reference data.
- `/data/v1/locations.json`: GeoNames-style seed locations for quick location setup.
- `/data/v1/garden-data.meta.json`: generation metadata.

## Frost Dates

The table is `data/raw/geonames_seed.csv`. The planner puts tender plants out after the last frost, so both dates are the safe ones, not the middle ones:

- Last frost: the first day of the year from which it still froze in at most one spring of ten.
- First frost: the last day of the year up to which it had already frozen in at most one autumn of ten.

They are counted by `scripts/frost_dates.py` from the lowest temperature of every day in GHCN-Daily, the public archive of NOAA (https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-daily), for the springs 1997-2026 and the autumns 1996-2025. Each city uses the nearest station with a full enough record; the column `frost_source` names it. At Los Angeles, San Diego and Phoenix most winters had no frost, so the count gives no date and the earlier values stay as a start for the calendar.

A station often stands at an airport. A garden in a hollow or outside the city can freeze later in spring; the dates can be changed by hand in Garden Profile.

## Freshness

The frontend reads `/data/v1/garden-data.meta.json` and shows when the data was generated.

Regenerate data:

```sh
make data
```

## Versioning

Compatible changes keep `/data/v1`. Breaking schema changes move to `/data/v2`.
