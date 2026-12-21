/**
 * fetch() cannot tell how much of a file has been sent; XMLHttpRequest can. Same answer and same errors as
 * fetch, so lib/api/client.ts can use either (AM-102).
 */
export function fetchWithProgress(
  url: string,
  init: { method: string; headers: Headers; body?: BodyInit; signal?: AbortSignal },
  onProgress: (percent: number) => void,
): Promise<Response> {
  return new Promise((resolve, reject) => {
    const { signal } = init;
    if (signal?.aborted) return reject(signal.reason as Error);
    const xhr = new XMLHttpRequest();
    const abort = () => {
      xhr.abort();
      reject(signal?.reason as Error);
    };
    xhr.open(init.method, url);
    xhr.withCredentials = true;
    init.headers.forEach((value, name) => xhr.setRequestHeader(name, value));
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total > 0) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => resolve(new Response(xhr.status === 204 ? null : xhr.responseText, { status: xhr.status }));
    xhr.onerror = () => reject(new TypeError("Network request failed"));
    xhr.onloadend = () => signal?.removeEventListener("abort", abort);
    signal?.addEventListener("abort", abort);
    xhr.send(init.body as XMLHttpRequestBodyInit | undefined);
  });
}
