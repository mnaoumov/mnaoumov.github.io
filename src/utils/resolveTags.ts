// A post's tags: the names of its `keywords` links, or its plain `tags` when it
// has no keywords.
export function resolveTags(
  keywords: string[] | undefined,
  tags: string[]
): string[] {
  return keywords?.length
    ? keywords.map(link => link.replace(/^\[([^\]]+)\].*$/, "$1"))
    : tags;
}
