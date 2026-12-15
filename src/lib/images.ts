/** Split API-supplied image URLs into safe (http/https) and unusable ones. */
export function parseImageUrls(urls: string[]): { valid: string[]; invalid: string[] } {
  const valid = new Set<string>();
  const invalid: string[] = [];

  for (const raw of urls) {
    const url = raw.trim();
    try {
      const { protocol } = new URL(url);
      if (protocol === "https:" || protocol === "http:") valid.add(url);
      else invalid.push(raw);
    } catch {
      invalid.push(raw);
    }
  }
  return { valid: [...valid], invalid };
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function shortUrl(url: string): string {
  try {
    const { hostname, pathname, search } = new URL(url);
    const file = pathname.split("/").filter(Boolean).pop();
    return file ? `${hostname} › ${file}${search}` : hostname;
  } catch {
    return url;
  }
}

export function isHttpUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value.trim());
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}
