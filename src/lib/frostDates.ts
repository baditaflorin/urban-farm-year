import type { UserState } from '../features/garden/types';

// The city list had other frost dates before version 0.3.1. A garden saved with one of these older
// versions gets the new pair, but only when both dates are still the old ones of its city: a date
// the visitor typed stays.
const changedIn = '0.3.1';

type FrostPair = [last: string, first: string];

export const changedDates: Record<string, { old: FrostPair; now: FrostPair } | undefined> = {
  'Bucharest, Bucuresti, RO': { old: ['04-10', '10-30'], now: ['04-29', '10-13'] },
  'New York, New York, US': { old: ['04-15', '11-10'], now: ['04-10', '11-09'] },
  'Chicago, Illinois, US': { old: ['05-05', '10-20'], now: ['04-21', '10-20'] },
  'Houston, Texas, US': { old: ['02-20', '12-05'], now: ['02-21', '12-17'] },
  'Philadelphia, Pennsylvania, US': { old: ['04-20', '10-30'], now: ['04-11', '11-06'] },
  'Seattle, Washington, US': { old: ['03-25', '11-15'], now: ['04-03', '10-29'] },
  'Denver, Colorado, US': { old: ['05-10', '10-05'], now: ['05-14', '09-25'] },
  'Boston, Massachusetts, US': { old: ['04-25', '10-25'], now: ['04-12', '11-03'] },
  'Washington, District of Columbia, US': { old: ['04-10', '11-05'], now: ['04-06', '11-09'] },
  'London, England, GB': { old: ['04-10', '11-05'], now: ['04-15', '10-28'] },
  'Paris, Ile-de-France, FR': { old: ['04-05', '11-10'], now: ['04-20', '10-20'] },
  'Berlin, Berlin, DE': { old: ['04-25', '10-25'], now: ['04-22', '10-17'] },
};

export function withNewFrostDates(state: UserState, savedWith: string): UserState {
  const dates = changedDates[state.profile.locationName];
  if (
    !dates ||
    savedWith.localeCompare(changedIn, 'en', { numeric: true }) >= 0 ||
    state.profile.lastFrost !== dates.old[0] ||
    state.profile.firstFrost !== dates.old[1]
  ) {
    return state;
  }

  const [lastFrost, firstFrost] = dates.now;
  return {
    ...state,
    profile: { ...state.profile, lastFrost, firstFrost },
    activityLog: [
      {
        id: `frost-dates-${changedIn}`,
        date: new Date().toISOString().slice(0, 10),
        action: 'frost-dates',
        detail: `Frost dates corrected from weather station records: last frost ${dates.old[0]} is now ${lastFrost}, first frost ${dates.old[1]} is now ${firstFrost}.`,
      },
      ...state.activityLog,
    ].slice(0, 30),
  };
}
