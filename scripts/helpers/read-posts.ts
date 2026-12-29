import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";
import { resolveTags } from "../../src/utils/resolveTags.ts";

const SITE_URL = "https://mnaoumov.dev";

export interface Post {
  title: string;
  url: string;
  published: string;
  tags: string[];
  length: number;
}

// The published, non-draft posts in the blog folder, which `npm run sync:posts`
// copies from the vault. A post's month is the one its own pubDatetime is
// written in, not the UTC one, so a late-evening post stays in its month.
export function readPosts(blogDir: string): Post[] {
  const posts: Post[] = [];
  for (const file of readdirSync(blogDir)) {
    if (!file.endsWith(".md") || file === "!.md") {
      continue;
    }
    const text = readFileSync(resolve(blogDir, file), "utf-8").replace(
      /\r\n/g,
      "\n"
    );
    const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text);
    if (!match) {
      continue;
    }
    const data = (parse(match[1]) ?? {}) as Record<string, unknown>;
    if (data.draft === true || !data.pubDatetime) {
      continue;
    }
    const published =
      data.pubDatetime instanceof Date
        ? data.pubDatetime.toISOString()
        : String(data.pubDatetime);
    posts.push({
      title: String(data.title ?? file.replace(/\.md$/, "")),
      url: `${SITE_URL}/posts/${toSlug(file.replace(/\.md$/, ""))}/`,
      published,
      tags: resolveTags(toStrings(data.keyword), toStrings(data.tags)),
      length: match[2].trim().length,
    });
  }
  return posts.sort((a, b) => a.published.localeCompare(b.published));
}

// The slug Astro's glob loader gives a top-level post: github-slugger's rule,
// which drops punctuation and turns each space into a hyphen.
function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, "")
    .replace(/ /g, "-");
}

function toStrings(value: unknown): string[] {
  if (typeof value === "string") {
    return [value];
  }
  return Array.isArray(value) ? value.map(String) : [];
}
