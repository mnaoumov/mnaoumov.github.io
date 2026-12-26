// A post's tags: the names of its `keyword` links, or its plain `tags` when it
// has no keyword. `keyword` is a string for one tag and a list for several.
export function resolveTags(
  keyword: string | string[] | undefined,
  tags: string[]
): string[] {
  const links = typeof keyword === "string" ? [keyword] : keyword;
  return links?.length
    ? links.map(link => link.replace(/^\[([^\]]+)\].*$/, "$1"))
    : tags;
}
