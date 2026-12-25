"""Counts the frost dates of data/raw/geonames_seed.csv from the public archive GHCN-Daily (NOAA).

    python3 scripts/frost_dates.py FOLDER    FOLDER keeps the station files (a few MB each)

One rule for every city, for the 30 springs 1997-2026 and the 30 autumns 1996-2025:
  last frost   the first day of the year from which it still froze in at most one spring of ten
  first frost  the last day of the year up to which it had already frozen in at most one autumn of ten
It froze when the lowest temperature of the day was below 0 C, two metres above the ground.
Station: the nearest one with at least 27 full springs and 27 full autumns (at most 5 days missing in
March-May, in September-December). Values that NOAA marks as wrong are left out.
Where most winters had no frost at all the count gives no date; the old value stays and the table says so.
"""

import csv
import datetime
import gzip
import io
import os
import sys
import urllib.request

URL = "https://www.ncei.noaa.gov/pub/data/ghcn/daily/by_station/"
HERE = os.path.dirname(os.path.abspath(__file__))
TABLE = os.path.join(HERE, "..", "data", "raw", "geonames_seed.csv")


def lowest_by_day(folder, station):
    path = os.path.join(folder, station + ".csv.gz")
    if not os.path.exists(path):
        urllib.request.urlretrieve(URL + station + ".csv.gz", path)
    days = {}
    with gzip.open(path) as packed:
        for row in csv.reader(io.TextIOWrapper(packed)):
            if row[2] == "TMIN" and not row[5]:
                day = datetime.date(int(row[1][:4]), int(row[1][4:6]), int(row[1][6:]))
                days[day] = int(row[3]) / 10
    return days


def season(first, last):
    return [first + datetime.timedelta(i) for i in range((last - first).days + 1)]


def full(days, year, start_month, end_month):
    part = season(datetime.date(year, start_month, 1), datetime.date(year, end_month, 31))
    return sum(day not in days for day in part) <= 5


def in_common_year(day, year):
    """The same day of the month in a year of 365 days; July-December belong to the winter before."""
    return datetime.date(year, day.month, 28 if (day.month, day.day) == (2, 29) else day.day)


def frost_dates(days):
    springs, autumns = [], []  # one entry a season: the frost day, or None when there was none
    for year in range(1997, 2027):
        if full(days, year, 3, 5):
            half = season(datetime.date(year, 1, 1), datetime.date(year, 6, 30))
            frost = [in_common_year(d, 2027) for d in half if days.get(d, 9) < 0]
            springs.append(max(frost, default=None))
        if full(days, year - 1, 9, 12):
            half = season(datetime.date(year - 1, 7, 1), datetime.date(year, 6, 30))
            frost = [in_common_year(d, 2026 if d.month > 6 else 2027) for d in half if days.get(d, 9) < 0]
            autumns.append(min(frost, default=None))
    if min(len(springs), len(autumns)) < 27:
        return len(springs), len(autumns), None, None
    late = sorted((d for d in springs if d), reverse=True)
    early = sorted(d for d in autumns if d)
    if 2 * len(late) <= len(springs) or 2 * len(early) <= len(autumns):
        return len(springs), len(autumns), "no frost in most winters", None
    one_day = datetime.timedelta(1)
    last = late[len(springs) // 10] + one_day
    first = early[len(autumns) // 10] - one_day
    return len(springs), len(autumns), last.strftime("%m-%d"), first.strftime("%m-%d")


if __name__ == "__main__":
    for city in csv.DictReader(open(TABLE, encoding="utf-8")):
        station = next(w for w in city["frost_source"].split() if len(w) == 11 and w[-5:].isdigit())
        print(city["name"], station, *frost_dates(lowest_by_day(sys.argv[1], station)))
