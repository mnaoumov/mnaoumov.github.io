import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { readPosts } from "./helpers/read-posts";

test("reads the tags of a post that has only a tags list", () => {
  assert.deepEqual(readTags("tags:\n  - obsidian\n  - debugging"), [
    "obsidian",
    "debugging",
  ]);
});

test("reads the tags of a post from its keywords links", () => {
  assert.deepEqual(
    readTags('keywords:\n  - "[obsidian](<../Tags/obsidian.md>)"'),
    ["obsidian"]
  );
});

test("prefers keywords to tags", () => {
  assert.deepEqual(
    readTags(
      'keywords:\n  - "[obsidian](<../Tags/obsidian.md>)"\ntags:\n  - other'
    ),
    ["obsidian"]
  );
});

test("falls back to tags when keywords is empty", () => {
  assert.deepEqual(readTags("keywords: []\ntags:\n  - obsidian"), ["obsidian"]);
});

test("reads no tags from a post without keywords and tags", () => {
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
