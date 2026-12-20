// Format only the card label. Keep emoji, scripture references and numbers like #1.
export function videoTitle(title) {
  return title
    .replace(/(?<![\p{L}\p{M}\p{N}_])(?:[#＃](?=[\p{M}\p{N}_]*\p{L})[\p{L}\p{M}\p{N}_]+)+/gu, "")
    .replace(/\s+/gu, " ")
    .trim()
    .replace(/(?:\s*[|•·–—-])+$/u, "")
    .trim() || "Watch prayer on YouTube";
}
