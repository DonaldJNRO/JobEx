// A listing created in Studio could not be found by typing its own city.
//
// Run: tsx src/lib/listing-search.test.mjs

import { matchesSearch } from "./listing-search.ts";

let fails = 0;
const ok = (cond, label) => {
  if (!cond) { console.error("  FAIL " + label); fails++; } else { console.log("  ok   " + label); }
};

const stringLoc = { businessName: "Arrows Den", location: "Victoria Island, Lagos", description: "Archery range" };
const objectLoc = { businessName: "Naileditbyd", location: { city: "Lagos", area: "Gbagada" }, description: "Nails and beauty" };

console.log("\nan empty search matches everything");
ok(matchesSearch(stringLoc, "") === true, "empty string");
ok(matchesSearch(stringLoc, "   ") === true, "spaces only");

console.log("\nby name");
ok(matchesSearch(stringLoc, "arrows"), "lowercase");
ok(matchesSearch(stringLoc, "ARROWS"), "uppercase");
ok(matchesSearch(stringLoc, "rows"), "the middle of a word, since people half remember names");

console.log("\nby place, in BOTH stored shapes");
// The bug this replaces: location was read only when it was a string, so
// anything Studio created was unfindable by its own city.
ok(matchesSearch(stringLoc, "lagos"), "a string location");
ok(matchesSearch(objectLoc, "lagos"), "an object location");
ok(matchesSearch(objectLoc, "gbagada"), "and its area");

console.log("\nby description");
ok(matchesSearch(stringLoc, "archery"), "a word only in the description");

console.log("\nno match is no match");
ok(!matchesSearch(stringLoc, "sushi"), "an unrelated word");
ok(!matchesSearch(objectLoc, "abuja"), "a different city");

// ── THE BOX'S OWN PLACEHOLDER ──────────────────────────────────────────────
//
// The field reads "Stays, food, a barber". Measured on the live catalogue of
// 108 cards on 25 Dec 2026, before this: "Stays" found 1, "food" found 1,
// "barber" found 1, and each of those three was a chance substring inside
// somebody's description. A box that names three things it cannot find reads
// as an empty marketplace rather than as a search with a gap in it.
//
// So the three words in the placeholder are a test, and they stay one. If
// the placeholder changes, these change with it.
console.log("\nthe three words in the search box's own placeholder");
const apartment = { businessName: "Cherry Luxury Apartment", role: "HospitalityManager", subCategoryLabel: "Apartment", location: { city: "Lagos" } };
const cafe = { businessName: "Casa Mexicana", role: "FoodBeverageManager", subCategoryLabel: "Restaurant", location: { city: "Lagos" } };
const barber = { businessName: "Isaacjaycutz", role: "ExperienceProviders", subCategoryLabel: "Barbing Salon", location: { city: "Abuja" } };
ok(matchesSearch(apartment, "Stays"), '"Stays", the word on the row heading above the box');
ok(matchesSearch(cafe, "food"), '"food", which is the category Food & Drink');
ok(matchesSearch(barber, "barber"), '"barber", where the data says Barbing Salon');

console.log("\nand by the kind of place, which is what people type");
ok(matchesSearch(apartment, "apartment"), "a subcategory label");
ok(matchesSearch(cafe, "restaurant"), "another one");
ok(matchesSearch(apartment, "stay"), "the singular of a category");
ok(matchesSearch(cafe, "drink"), "the other half of Food & Drink");
ok(!matchesSearch(apartment, "restaurant"), "a stay is not a restaurant");
ok(!matchesSearch(cafe, "barber"), "and a cafe is not a barber");

console.log("\nboth stored shapes of subCategory, the lesson location taught");
ok(matchesSearch({ businessName: "X", role: "Host", subCategory: "event_rental" }, "event"),
  "a bare string key");
ok(matchesSearch({ businessName: "X", role: "Host", subCategory: { id: "vacation_rental", name: "Vacation Rental" } }, "vacation"),
  "a { id, name } map");
ok(matchesSearch({ businessName: "X", role: "Host", subCategory: "event_rental" }, "event rental"),
  "and the underscore in a stored key is not something anybody types");

console.log("\na synonym expands, and does not expand too far");
ok(matchesSearch(barber, "barbers"), "the plural");
ok(matchesSearch({ businessName: "Naileditbyd", role: "ExperienceProviders", subCategoryLabel: "Nail Technician" }, "nails"),
  "nails finds a nail technician");
ok(!matchesSearch(apartment, "barber"), "and an apartment is still not a barber");

console.log("\nnothing a listing can be shaped like throws");
ok(matchesSearch({}, "x") === false, "an empty listing");
ok(matchesSearch({ businessName: null, location: null }, "x") === false, "null fields");
ok(matchesSearch({ location: { city: null } }, "x") === false, "a null inside the object");
ok(matchesSearch({ businessName: "A" }, "a") === true, "a one-letter name still matches");

console.log(fails ? `\n${fails} FAILED\n` : "\nALL PASSED\n");
process.exit(fails ? 1 : 0);
