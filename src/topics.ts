const TOPIC_RE = /^0x[0-9a-f]{64}$/;

export type TopicPosition = (string | null)[];

export function normalizeTopic(raw: string): string | null {
  const value = raw.trim().toLowerCase();
  if (value === "" || value === "*" || value === "any") return null;
  if (!TOPIC_RE.test(value)) throw new Error(`topic must be 32 bytes of hex: ${raw}`);
  return value;
}

export function parseTopicList(input: string): TopicPosition {
  const parts = input
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  if (parts.length === 0) throw new Error("topic list is empty");
  const values = parts.map(normalizeTopic);
  if (values.includes(null)) return [null];
  return values as string[];
}

export function buildTopicPositions(inputs: string[]): TopicPosition[] {
  if (inputs.length > 4) throw new Error("at most four topic positions are supported");
  return inputs.map(parseTopicList);
}

export function formatTopics(positions: TopicPosition[]): string {
  if (positions.length === 0) return "any";
  return positions
    .map((position) => position.map((value) => value ?? "*").join("|"))
    .join(" ");
}
