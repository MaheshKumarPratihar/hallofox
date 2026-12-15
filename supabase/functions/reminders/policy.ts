// Inputs come from the server. Do not copy free-form learner text into a message.
export function chooseLesson(
  data: {
    level: string;
    done: string[];
    resume: Record<string, unknown>;
    lastLesson?: string;
  },
  titles: Record<string, string>,
) {
  const valid = Object.keys(titles);
  const preferred = valid.filter((id) => id.startsWith(data.level + "-"));
  const ordered = [
    ...preferred,
    ...valid.filter((id) => !preferred.includes(id)),
  ];
  const open = ordered.filter((id) => data.resume?.[id]);
  return (
    (data.lastLesson && open.includes(data.lastLesson)
      ? data.lastLesson
      : open[0]) ??
    ordered.find((id) => !data.done?.includes(id)) ??
    ordered[0]
  );
}

// Do not dispatch to arbitrary destinations supplied by a browser.
export function allowedEndpoint(value: string) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.port &&
      !url.username &&
      !url.password &&
      (url.hostname === "fcm.googleapis.com" ||
        url.hostname === "updates.push.services.mozilla.com" ||
        url.hostname.endsWith(".push.apple.com"))
    );
  } catch {
    return false;
  }
}
