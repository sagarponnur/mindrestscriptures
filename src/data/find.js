import { emotions } from "./emotions.js";
export const slug = (name) => name.toLowerCase().replace(/\s+/g, "-");
const aliases = {
  Restless: ["sleep", "sleepless", "insomnia", "awake", "peace", "rest"],
  Anxious: ["anxiety", "overthink", "overthinking", "racing thoughts", "worry"],
  Worried: ["worry", "tomorrow", "money", "finances", "bills"],
  Lonely: ["alone", "loneliness", "no friends"],
  Grieving: ["grief", "loss", "bereaved", "died", "lost someone"],
  Stressed: ["stress", "work", "deadline"],
  Overwhelmed: ["too much", "overwhelm"],
  Afraid: ["fear", "afraid", "scared"],
  Weary: ["strength", "fatigue", "tired"],
  Heartbroken: ["heartbreak", "breakup", "broken heart"],
  Sad: ["sadness", "unhappy"],
  "Burned Out": ["burnout", "burnt out"],
  Uncertain: ["direction", "future", "guidance"],
};
const clean = (s) =>
  s
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z ]/g, " ")
    .trim()
    .replace(/\s+/g, " ");
export function find(text) {
  const q = clean(text);
  if (!q) return text.trim() ? [] : emotions;
  const includesWord = (term) => (" " + q + " ").includes(" " + term + " ");
  const rank = ({ name }) => {
    const n = clean(name);
    if (n === q) return 0;
    if (n.startsWith(q)) return 1;
    if (includesWord(n)) return 2;
    if (aliases[name]?.some((a) => a.startsWith(q) || includesWord(a)))
      return 3;
    return n.includes(q) ? 4 : 5;
  };
  return emotions.filter((e) => rank(e) < 5).sort((a, b) => rank(a) - rank(b));
}
