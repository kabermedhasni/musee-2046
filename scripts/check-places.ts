// Self-check for Lune's "go to" buttons (placesOf in src/content/visit.ts): run with `npm run check`.
import assert from "node:assert/strict";
import { cardStage, placesOf } from "../src/content/visit.ts";

const stages = (year: number, lang: "fr" | "en" = "fr") => placesOf(year, lang).map((p) => p.stage);
assert.deepEqual(stages(2012), [3, cardStage(2)]); // CRISPR's room and the Higgs card
assert.equal(stages(2015).length, 3); // three timeline cards that year
assert.deepEqual(stages(2021, "en"), [6]); // James Webb's launch, from its first fact
assert.deepEqual(stages(2034), [10]); // an invention of room 5
assert.deepEqual(stages(2046), [11]); // the Earth in 2046
assert.deepEqual(stages(2001), []); // mentioned in a text, shown nowhere
assert.equal(placesOf(2012, "en")[0].name, "Scissors to rewrite life");
console.log("places ok");
