// What we tell a search engine about somebody else's business.
//
// Run:  npx tsx src/lib/listing-jsonld.test.mjs
//
// THE FAILURE THIS GUARDS is not a crash. Structured data that overstates is
// worse than none at all: Google treats an invented rating or a price that
// does not match the page as spam, and the penalty lands on the whole domain,
// not the one listing. Every case below is a shape that exists in production,
// read live on 29 November 2026 across all 97 ad documents.

import { listingJsonLd, jsonLdText } from './listing-jsonld.ts';

let fails = 0;
const it = (name, fn) => {
  try { fn(); console.log(`  ok   ${name}`); }
  catch (e) { fails += 1; console.log(`  FAIL ${name}\n       ${e.message}`); }
};
const assert = (cond, msg) => { if (!cond) throw new Error(msg || 'assertion failed'); };
const eq = (got, want, msg) => {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a !== b) throw new Error(`${msg || ''} got ${a} want ${b}`);
};

const URL = 'https://www.sabieapp.com/listing/la-campagne-tropicana';
const biz = (d) => d['@graph'][0];

// La Campagne Tropicana, the largest stay on the platform.
const laCampagne = {
  id: 'abc', role: 'HospitalityManager', businessName: 'La Campagne Tropicana Beach Resort',
  description: 'A beach resort on the Lagos lagoon.',
  coverImage: 'https://img/cover.jpg',
  imageUrls: [{ url: 'https://img/cover.jpg' }, { url: 'https://img/two.jpg' }],
  currency: 'NGN',
  roomTypesData: { minPrice: 326900, maxPrice: 982200, currency: 'NGN', roomCount: 7 },
  location: { address: 'Ikegun, Lekki', city: 'Lagos', state: 'Lagos', country: 'Nigeria', latitude: 6.43, longitude: 3.65 },
};

console.log('the business itself');

it('a stay is a LodgingBusiness, a café a Restaurant, anything else local', () => {
  eq(biz(listingJsonLd(laCampagne, URL))['@type'], 'LodgingBusiness');
  eq(biz(listingJsonLd({ ...laCampagne, role: 'FoodBeverageManager' }, URL))['@type'], 'Restaurant');
  eq(biz(listingJsonLd({ ...laCampagne, role: 'ExperienceProviders' }, URL))['@type'], 'LocalBusiness');
});

it('carries the name, the canonical url and the operator\'s own words', () => {
  const b = biz(listingJsonLd(laCampagne, URL));
  eq(b.name, 'La Campagne Tropicana Beach Resort');
  eq(b.url, URL);
  eq(b.description, 'A beach resort on the Lagos lagoon.');
});

it('deduplicates the cover against the gallery', () => {
  // coverImage is nearly always imageUrls[0] as well.
  eq(biz(listingJsonLd(laCampagne, URL)).image, ['https://img/cover.jpg', 'https://img/two.jpg']);
});

it('returns null rather than markup with no name', () => {
  eq(listingJsonLd({ role: 'HospitalityManager' }, URL), null);
  eq(listingJsonLd(laCampagne, ''), null);
});

console.log('\nthe price, which must match what the page prints');

it('A STAY IS PRICED FROM ITS ROOMS, which is the bug this work started from', () => {
  // Sixteen live listings showed no price at all because the only price read
  // was customPrice. Casa Gracia at ₦180,000, the whole apartment catalogue.
  const o = biz(listingJsonLd(laCampagne, URL)).makesOffer;
  eq(o, { '@type': 'Offer', price: 326900, priceCurrency: 'NGN', availability: 'https://schema.org/InStock' });
});

it('the room summary\'s own currency wins, because four listings are not naira', () => {
  const reverside = {
    role: 'HospitalityManager', businessName: 'Reverside Hotel',
    roomTypesData: { minPrice: 80, maxPrice: 120, currency: 'USD', roomCount: 2 },
    location: { city: 'Bamako', country: 'ML' },
  };
  const o = biz(listingJsonLd(reverside, URL)).makesOffer;
  eq(o.price, 80);
  eq(o.priceCurrency, 'USD');
});

it('the operator\'s own headline beats the rooms', () => {
  const o = biz(listingJsonLd({ ...laCampagne, customPrice: { price: 400000 } }, URL)).makesOffer;
  eq(o.price, 400000);
});

it('NO OFFER FOR A CAFE, which can never be paid through Sabię', () => {
  const cafe = {
    role: 'FoodBeverageManager', businessName: 'Chia cafe',
    customPrice: { price: 5000 }, currency: 'NGN',
    location: { city: 'Lagos' },
  };
  assert(!('makesOffer' in biz(listingJsonLd(cafe, URL))), 'a café was advertised with a price');
});

it('no offer at all when nothing is priced', () => {
  // Peregrine Hotel and Isaacjaycutz, the only two genuinely unpriced listings.
  const bare = { role: 'HospitalityManager', businessName: 'Peregrine Hotel', location: { city: 'Lagos' } };
  assert(!('makesOffer' in biz(listingJsonLd(bare, URL))), 'invented an offer');
});

console.log('\nthings that must NEVER appear');

it('NO aggregateRating, because zero reviews exist on the platform', () => {
  // 0 of 97 documents carry a rating above zero, 0 carry a review count and
  // the reviews collection is empty. `rating` being on the type is exactly
  // what invites a four point eight nobody gave.
  const withRating = { ...laCampagne, rating: 4.8, reviewCount: 0 };
  const json = JSON.stringify(listingJsonLd(withRating, URL));
  assert(!/aggregateRating|ratingValue|reviewCount/i.test(json), 'a rating was published');
});

it('NO telephone, because that turns a marketplace into a directory', () => {
  const withPhone = { ...laCampagne, phone: '08012345678', whatsapp: '08012345678' };
  const json = JSON.stringify(listingJsonLd(withPhone, URL));
  assert(!/telephone|08012345678/.test(json), 'an operator\'s number was published');
});

console.log('\nthe address and the map pin');

it('builds a PostalAddress from the object shape', () => {
  eq(biz(listingJsonLd(laCampagne, URL)).address, {
    '@type': 'PostalAddress', streetAddress: 'Ikegun, Lekki',
    addressLocality: 'Lagos', addressRegion: 'Lagos', addressCountry: 'Nigeria',
  });
});

it('keeps the older string shape whole, and claims no city from it', () => {
  // "Rayfield, Jos, Plateau" is written most specific first, so the first
  // segment is a neighbourhood as often as a city. listingPlace refuses to
  // read it as one and this must not either: addressLocality is a claim, and
  // publishing Rayfield as the city of a resort in Jos is a wrong one.
  const old = { role: 'LocalBusiness', businessName: 'Rayfield Resort', location: 'Rayfield, Jos, Plateau' };
  const a = biz(listingJsonLd(old, URL)).address;
  eq(a.streetAddress, 'Rayfield, Jos, Plateau');
  assert(!('addressLocality' in a), 'guessed a city out of a free text address');
});

it('omits geo entirely rather than publishing the Atlantic', () => {
  // 0,0 is what an unset coordinate pair looks like, and it is in the sea off
  // Ghana. 38 of 97 documents have no coordinates at all.
  assert(!('geo' in biz(listingJsonLd({ ...laCampagne, location: { city: 'Lagos' }, coordinates: { latitude: 0, longitude: 0 } }, URL))), 'published 0,0');
  assert(!('geo' in biz(listingJsonLd({ ...laCampagne, location: { city: 'Lagos' } }, URL))), 'published a missing pin');
  eq(biz(listingJsonLd(laCampagne, URL)).geo, { '@type': 'GeoCoordinates', latitude: 6.43, longitude: 3.65 });
});

console.log('\nthe opening hours, where a fragment is a false claim');

const week = (open, close) => Object.fromEntries(
  ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    .map((d) => [d, { open, close, closed: false }]),
);

it('publishes a full week', () => {
  const spec = biz(listingJsonLd({ ...laCampagne, openingHours: week('08:00', '20:00') }, URL)).openingHoursSpecification;
  eq(spec.length, 7);
  eq(spec[0], { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Monday', opens: '08:00', closes: '20:00' });
});

it('DROPS THE BLOCK when most of the week is unknown', () => {
  // 21 of 97 documents carry all seven days as empty strings, so the field
  // existing proves nothing. Worse, a Monday to Friday fragment published
  // alone is a claim that the business is shut at the weekend.
  const blank = week('', '');
  assert(!('openingHoursSpecification' in biz(listingJsonLd({ ...laCampagne, openingHours: blank }, URL))), 'published empty hours');

  const partial = { ...week('', ''), monday: { open: '09:00', close: '17:00' }, tuesday: { open: '09:00', close: '17:00' } };
  assert(!('openingHoursSpecification' in biz(listingJsonLd({ ...laCampagne, openingHours: partial }, URL))), 'published a fragment as the whole week');
});

it('a day marked closed counts as known, and beats stale times on it', () => {
  const hours = { ...week('09:00', '17:00'), sunday: { open: '09:00', close: '17:00', closed: true } };
  const spec = biz(listingJsonLd({ ...laCampagne, openingHours: hours }, URL)).openingHoursSpecification;
  eq(spec.length, 7);
  eq(spec[6], { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Sunday', opens: '00:00', closes: '00:00' });
});

it('pads a single digit hour and refuses nonsense', () => {
  const hours = { ...week('7:30', '19:00'), monday: { open: '25:00', close: '19:00' } };
  const spec = biz(listingJsonLd({ ...laCampagne, openingHours: hours }, URL)).openingHoursSpecification;
  eq(spec[0].opens, '07:30', 'tuesday should be padded');
  assert(!spec.some((s) => s.dayOfWeek === 'Monday'), 'published hour 25');
});

console.log('\nthe breadcrumb');

it('every crumb points at a page that exists', () => {
  // There is no /explore/{city} route on this site, so a city crumb would
  // publish a 404 as part of the site's own structure.
  const crumbs = listingJsonLd(laCampagne, URL)['@graph'][1].itemListElement;
  eq(crumbs.map((c) => c.item), [
    'https://www.sabieapp.com',
    'https://www.sabieapp.com/explore',
    URL,
  ]);
  eq(crumbs.map((c) => c.position), [1, 2, 3]);
});

console.log('\nputting it in the page');

it('ESCAPES MARKUP, because the description is the operator\'s own text', () => {
  // An operator typing </script> into their description would otherwise close
  // the tag and spill the rest of the document into the page as content.
  const nasty = { ...laCampagne, businessName: 'Spa </script><img src=x onerror=alert(1)>' };
  const text = jsonLdText(listingJsonLd(nasty, URL));
  assert(!text.includes('</script>'), 'the script tag was not neutralised');
  assert(!text.includes('<'), 'a raw angle bracket survived');
  assert(!text.includes('>'), 'a raw angle bracket survived');
  // and it is still valid JSON that round trips to the original text
  eq(JSON.parse(text)['@graph'][0].name, 'Spa </script><img src=x onerror=alert(1)>');
});

it('is parseable JSON for every case above', () => {
  for (const l of [laCampagne, { ...laCampagne, role: 'FoodBeverageManager' }, { role: 'X', businessName: 'Bare' }]) {
    const t = jsonLdText(listingJsonLd(l, URL));
    if (t) JSON.parse(t);
  }
  eq(jsonLdText(null), null);
});

console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
process.exit(fails ? 1 : 0);
