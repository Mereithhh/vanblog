/** A stalled counter or comment request must eventually leave its loading state. */
export async function getReaderJson(path: string, signal?: AbortSignal, headers?: HeadersInit) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener("abort", abort, { once: true });
  const timeout = setTimeout(abort, 10000);
  try {
    const response = await fetch(path, { headers, signal: controller.signal });
    if (!response.ok) throw new Error(`Reader request failed (${response.status})`);
    const json = await response.json();
    if (json.errno || (json.statusCode && json.statusCode !== 200)) {
      throw new Error("Reader request failed");
    }
    return json;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abort);
  }
}
