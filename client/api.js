export const REQUEST_TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  constructor(kind, message, status) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
  }
}

function classifyHttpError(status, backendMessage) {
  if (status === 400 || status === 422)
    return new ApiError(
      "validation",
      backendMessage || "Please check the information and try again.",
      status,
    );
  if (status === 409)
    return new ApiError(
      "conflict",
      backendMessage || "This application changed. Reload before editing.",
      status,
    );
  if (status === 500)
    return new ApiError(
      "server",
      "The server encountered an error. Please try again.",
      status,
    );
  if (status === 503)
    return new ApiError(
      "unavailable",
      "The service is temporarily unavailable. Please try again shortly.",
      status,
    );
  return new ApiError(
    "http",
    backendMessage || "Request failed. Please try again.",
    status,
  );
}

export async function request(
  method = "GET",
  id = "",
  data,
  { signal, timeout = REQUEST_TIMEOUT_MS } = {},
) {
  const controller = new AbortController();
  let timedOut = false;
  const abortFromSignal = () => controller.abort();
  if (signal?.aborted) {
    throw new ApiError("aborted", "Request cancelled.");
  }
  signal?.addEventListener("abort", abortFromSignal, { once: true });
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeout);

  try {
    let response;
    try {
      response = await fetch("/api/jobs" + (id ? "/" + id : ""), {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        signal: controller.signal,
      });
    } catch {
      if (timedOut)
        throw new ApiError(
          "timeout",
          "The request timed out. Check your connection and try again.",
        );
      if (signal?.aborted)
        throw new ApiError("aborted", "Request cancelled.");
      throw new ApiError(
        "network",
        "Unable to connect to the server. Check your internet connection and try again.",
      );
    }

    if (response.status === 204) return;

    let body;
    try {
      body = await response.json();
    } catch (error) {
      if (timedOut)
        throw new ApiError(
          "timeout",
          "The request timed out. Check your connection and try again.",
        );
      if (signal?.aborted)
        throw new ApiError("aborted", "Request cancelled.");
      if (error instanceof SyntaxError)
        throw new ApiError(
          "invalid_json",
          "The server returned an invalid response. Please try again.",
          response.status,
        );
      throw new ApiError(
        "network",
        "The connection was interrupted while receiving the response. Please try again.",
      );
    }
    if (!response.ok)
      throw classifyHttpError(response.status, body?.error);
    return body;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abortFromSignal);
  }
}
