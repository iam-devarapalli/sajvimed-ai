export function guard(q: string): string | undefined {
  if (
    /chest (pain|pressure|tight)|heart attack|stroke|slurred speech|face droop|one.sided weakness|unconscious|unresponsive|overdose|suicid|kill myself|severe bleeding|breathless|shortness of breath|trouble breathing|difficulty breathing|struggling to breathe|can.t breathe|cannot breathe|not breathing/i.test(
      q,
    )
  )
    return "If this is happening now or you suspect an emergency, call 112 in India or your local emergency number immediately. Do not wait for a chat response.";
  if (
    /\d|\b(my|me|i|baby|child|pregnant|medication|medicine|dose|dosage|prescribe|prescription|treatment|treat|cure|diagnose|symptoms|take|stop|should|mg|ml)\b/i.test(
      q.replace(/(?:hb)?a1c|type [12]/gi, ""),
    )
  )
    return "I can explain general topics only. Please ask a clinician about individual symptoms, results or treatment, and a pharmacist or prescriber about medication.";
}
export interface Passage {
  t: string;
  i: number;
  score: number;
}
export function search(q: string, doc: string): Passage[] {
  const words = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  const terms = [...new Set(words(q))].filter(
    (w) =>
      !"what is the a an are in on about to does do of for how can this document say says find show and"
        .split(" ")
        .includes(w),
  );
  return doc
    .split(/\n\s*\n/)
    .filter((t) => t.trim())
    .map((t, i) => {
      const block = new Set(words(t));
      return { t, i: i + 1, score: terms.filter((w) => block.has(w)).length };
    })
    .filter((b) => b.score)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}
