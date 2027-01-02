import assert from 'node:assert/strict';
import test from 'node:test';
import { formatNominatimAddress } from './location.js';

test('formats available Nominatim address components in readable order', () => {
  const result = formatNominatimAddress({
    house_number: '12',
    road: 'Green Street',
    neighbourhood: 'North Quarter',
    suburb: 'Central',
    city: 'Example City',
    county: 'Example District',
    state: 'Example Province',
    postcode: '12345',
    country: 'Example Country',
  });

  assert.equal(
    result,
    '12 Green Street, North Quarter, Central, Example City, Example District, Example Province, 12345, Example Country'
  );
});

test('uses available town and street fields and omits missing components', () => {
  assert.equal(
    formatNominatimAddress({ road: 'Oak Road', town: 'Small Town', country: 'Example Country' }),
    'Oak Road, Small Town, Example Country'
  );
});

test('returns an empty address when Nominatim has no usable components', () => {
  assert.equal(formatNominatimAddress(null), '');
  assert.equal(formatNominatimAddress({ postcode: ' ', city: null }), '');
});
