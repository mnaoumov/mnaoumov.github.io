import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { readPosts } from "./helpers/read-posts.ts";

test("reads the tags of a post that has only a tags list", () => {
  assert.deepEqual(readTags("tags:\n  - obsidian\n  - debugging"), [
    "obsidian",
    "debugging",
  ]);
});

test("reads the tag of a post from its single keyword link", () => {
  assert.deepEqual(readTags('keyword: "[obsidian](<../Tags/obsidian.md>)"'), [
    "obsidian",
  ]);
});

test("reads the tags of a post from its list of keyword links", () => {
  assert.deepEqual(
    readTags(
      'keyword:\n  - "[obsidian](<../Tags/obsidian.md>)"\n  - "[debugging](<../Tags/debugging.md>)"'
    ),
    ["obsidian", "debugging"]
  );
});

test("prefers keyword to tags", () => {
  assert.deepEqual(
    readTags(
      'keyword:\n  - "[obsidian](<../Tags/obsidian.md>)"\ntags:\n  - other'
    ),
    ["obsidian"]
  );
});

test("falls back to tags when keyword is empty", () => {
  assert.deepEqual(readTags("keyword: []\ntags:\n  - obsidian"), ["obsidian"]);
});

test("reads no tags from a post without keyword and tags", () => {
  assert.deepEqual(readTags("description: Nothing"), []);
});

function readTags(frontmatter: string): string[] {
  const dir = mkdtempSync(join(tmpdir(), "read-posts-"));
  try {
    writeFileSync(
      join(dir, "2026-11-03 Post.md"),
      `---\ntitle: Post\npubDatetime: 2026-11-03T10:21:00-06:00\n${frontmatter}\n---\n\nBody\n`
    );
    const posts = readPosts(dir);
    assert.equal(posts.length, 1);
    return posts[0].tags;
  } finally {
    rmSync(dir, { recursive: true });
  }
}
