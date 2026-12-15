export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly body?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** User-facing text for any error thrown while talking to the API. */
export function describeError(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 401) return "The stock service rejected our credentials. Check the API key.";
    if (e.status === 404) return "That product no longer exists.";
    if (e.status === 503) return "Could not reach the stock service. Please try again.";
    return `The stock service rejected the request (${e.status}): ${e.message}`;
  }
  console.error(e);
  return "Something went wrong. Please try again.";
}
