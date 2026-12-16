const byteLimit = 8192;

// Bound the body even if the request has no Content-Length.
export async function readBody(request) {
  if (Number(request.headers.get("Content-Length")) > byteLimit) return null;
  const bytes = new Uint8Array(byteLimit);
  let size = 0;
  const reader = request.body?.getReader();
  if (!reader) return "";
  while (true) {
    const { done, value } = await reader.read();
    if (done)
      return new TextDecoder("utf-8", { fatal: true }).decode(
        bytes.subarray(0, size),
      );
    if (size + value.length > byteLimit) {
      await reader.cancel();
      return null;
    }
    bytes.set(value, size);
    size += value.length;
  }
}
