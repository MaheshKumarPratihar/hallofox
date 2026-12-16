export const topics = {
  improvement: "Improvement",
  feature: "New feature",
  problem: "Problem",
  other: "Other",
};
export const messageLimit = 1000;
export const statuses = [
  "new",
  "reviewing",
  "planned",
  "done",
  "archived",
] as const;
export type Status = (typeof statuses)[number];
export const pageSize = 20;

export type Suggestion = {
  id: string;
  category: keyof typeof topics;
  message: string;
};

const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validSuggestion(value: unknown): value is Suggestion {
  if (!value || typeof value !== "object" || Object.keys(value).length !== 3)
    return false;
  const { id, category, message } = value as Partial<Suggestion>;
  return (
    typeof id === "string" &&
    uuid.test(id) &&
    typeof category === "string" &&
    Object.hasOwn(topics, category) &&
    typeof message === "string" &&
    message.trim().length > 0 &&
    message.length <= messageLimit &&
    !message.includes("\0")
  );
}
