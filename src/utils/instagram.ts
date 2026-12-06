export function getInstagramEmbed(url?: string) {
  if (!url) return null;

  try {
    const parsed = new URL(url);

    if (
      !["instagram.com", "www.instagram.com"].includes(parsed.hostname) ||
      parsed.protocol !== "https:" ||
      parsed.username || parsed.password || parsed.port
    ) {
      return null;
    }

    const match = parsed.pathname.match(
      /^\/(reel|p)\/([A-Za-z0-9_-]+)\/?$/,
    );

    return match
      ? `https://www.instagram.com/${match[1]}/${match[2]}/embed/`
      : null;
  } catch {
    return null;
  }
}
