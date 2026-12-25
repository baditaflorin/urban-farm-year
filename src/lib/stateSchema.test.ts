import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { locationCatalogSchema } from '../features/garden/types';
import { changedDates } from './frostDates';
import { createStateEnvelope, defaultState, parseStateEnvelope } from './stateSchema';

describe('state schema and migrations', () => {
  it('migrates legacy raw user state into the current envelope', () => {
    const legacy = {
      ...defaultState,
      settings: undefined,
      lastSmartInput: undefined,
      harvests: [],
    };

    const envelope = parseStateEnvelope(legacy);

    expect(envelope.schema_version).toBe('urban-farm-year.state.v3');
    expect(envelope.state.settings.weatherEnabled).toBe(true);
    expect(envelope.state.lastSmartInput).toBe('');
  });

  it('rejects unknown future state envelopes instead of guessing', () => {
    expect(() =>
      parseStateEnvelope({
        schema_version: 'urban-farm-year.state.v999',
        state: defaultState,
      }),
    ).toThrow(/unsupported schema version/i);
  });

  it('normalizes a current envelope without dropping settings', () => {
    const envelope = createStateEnvelope({
      ...defaultState,
      settings: { ...defaultState.settings, weatherEnabled: false, primaryExportFormat: 'csv' },
    });

    expect(parseStateEnvelope(envelope).state.settings).toMatchObject({
      weatherEnabled: false,
      primaryExportFormat: 'csv',
    });
  });

  it('moves the old frost dates of a city to the counted ones', () => {
    const saved = savedGarden('0.3.0', '04-10', '10-30');

    const { profile, activityLog } = parseStateEnvelope(saved).state;

    expect([profile.lastFrost, profile.firstFrost]).toEqual(['04-29', '10-13']);
    expect(activityLog[0].detail).toContain('04-10 is now 04-29');
  });

  it('keeps frost dates the visitor typed', () => {
    const typed = parseStateEnvelope(savedGarden('0.3.0', '04-20', '10-30')).state.profile;
    const typedAfterwards = parseStateEnvelope(savedGarden('0.3.1', '04-10', '10-30')).state
      .profile;

    expect([typed.lastFrost, typed.firstFrost]).toEqual(['04-20', '10-30']);
    expect([typedAfterwards.lastFrost, typedAfterwards.firstFrost]).toEqual(['04-10', '10-30']);
  });

  it('starts with the frost dates of the city list', () => {
    const { locations } = locationCatalogSchema.parse(
      JSON.parse(readFileSync('public/data/v1/locations.json', 'utf8')),
    );
    const bucharest = locations.find((location) => location.name === 'Bucharest');

    expect(defaultState.profile.lastFrost).toBe(bucharest?.default_last_frost);
    expect(defaultState.profile.firstFrost).toBe(bucharest?.default_first_frost);
    for (const location of locations) {
      const name = `${location.name}, ${location.admin1}, ${location.country_code}`;
      const now = changedDates[name]?.now;
      if (now) {
        expect(now).toEqual([location.default_last_frost, location.default_first_frost]);
      }
    }
  });
});

function savedGarden(appVersion: string, lastFrost: string, firstFrost: string) {
  return {
    ...createStateEnvelope({
      ...defaultState,
      profile: { ...defaultState.profile, lastFrost, firstFrost },
    }),
    app_version: appVersion,
  };
}
