// Self-check for read-aloud text: run with `npm run check`.
import assert from "node:assert/strict";
import { sentences } from "../src/chat/speech.ts";

assert.deepEqual(sentences("**Salle 6** : 2.5 fois. Oui !\n\n- un\n- deux"), ["Salle 6 : 2.5 fois.", "Oui !", "un", "deux"]);
assert.deepEqual(sentences("  "), []);
console.log("speech: ok");
