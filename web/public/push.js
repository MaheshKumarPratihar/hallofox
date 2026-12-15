// The server supplies a lesson ID, never a URL to navigate to.
self.addEventListener("push", (event) => {
  let payload;
  try {
    payload = event.data?.json();
  } catch {
    return;
  }
  if (
    !payload ||
    !Number.isFinite(payload.expires) ||
    Date.now() >= payload.expires
  )
    return;
  const lesson = /^[ABC][12]-(?:[0-9]|1[01])$/.test(payload.lesson)
    ? payload.lesson
    : "";
  event.waitUntil(
    self.registration.showNotification("Hallofox", {
      body: "Ready for a little German practice?",
      tag: "hallofox-study",
      data: { lesson },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(self.registration.scope);
  const lesson = event.notification.data?.lesson;
  if (lesson) url.searchParams.set("lesson", lesson);
  event.waitUntil(self.clients.openWindow(url.href));
});
