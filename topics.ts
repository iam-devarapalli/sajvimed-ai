export type Topic = readonly [
  title: string,
  aliases: string[],
  summary: string,
  source: string,
  url: string,
];

export function parseTopic(value: unknown): Topic {
  if (!Array.isArray(value) || value.length !== 5)
    throw new Error("Invalid topic");
  const [title, aliases, summary, source, url]: unknown[] = value;
  if (
    typeof title !== "string" ||
    !Array.isArray(aliases) ||
    !aliases.every(
      (s: unknown): s is string => typeof s === "string" && !!s.trim(),
    ) ||
    typeof summary !== "string" ||
    typeof source !== "string" ||
    typeof url !== "string" ||
    new URL(url).protocol !== "https:"
  )
    throw new Error("Invalid topic fields");
  return [title, aliases, summary, source, url];
}

async function readResponse(response: Response): Promise<unknown> {
  if (!response.ok) throw new Error("Request failed: " + response.status);
  return response.json();
}

export async function loadTopics(): Promise<Topic[]> {
  const data = await readResponse(await fetch("topics.json"));
  if (!Array.isArray(data)) throw new Error("Invalid topic list");
  return data.map(parseTopic);
}

export function findTopic(
  query: string,
  topics: readonly Topic[],
): Topic | undefined {
  const normalized = query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_]+/gu, " ")
    .trim();
  return topics.find(([, aliases]) =>
    aliases.some((alias) =>
      (" " + normalized + " ").includes(" " + alias.toLowerCase() + " "),
    ),
  );
}

export async function lookup(
  query: string,
  topics: readonly Topic[],
): Promise<Topic | undefined> {
  if (!document.documentElement.dataset.local) return findTopic(query, topics);
  const result = await readResponse(
    await fetch("/api/topic", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
    }),
  );
  return result === null ? undefined : parseTopic(result);
}
