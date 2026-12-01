// An answer as spoken pieces, one per sentence: some browsers cut off one long utterance.
export const sentences = (text: string) =>
  text
    .replace(/\*\*/g, "")
    .replace(/^[-*•] /gm, "")
    .split(/(?<=[.!?…])\s+|\n+/) // needs the space, so "2.5" stays whole
    .map((s) => s.trim())
    .filter(Boolean);
