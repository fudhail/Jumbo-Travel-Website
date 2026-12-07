import assert from "node:assert/strict";
import test from "node:test";
import { films, legacyFilms } from "../../src/data/films.ts";
import { cleanDraft, seedContent } from "../server/content.mjs";
import { openStore } from "../server/store.mjs";

test("new video defaults replace only untouched legacy cards and preserve staff drafts", () => {
  const store = openStore(":memory:");
  try {
    store.seed(() => ({ packages: [], videos: legacyFilms.map(({ id, ...fields }) => cleanDraft("videos", fields, id, true)) }));
    const edited = store.listAdmin().videos[1];
    store.save("videos", edited.id, { ...edited.draft, title: "Staff's own title" }, edited.revision);
    seedContent(store);
    const entries = store.listAdmin().videos;
    assert.equal(entries[0].draft.src, films[0].src);
    assert.equal(entries[1].draft.title, "Staff's own title");
    assert.equal(entries[1].status, "modified");
    assert.equal(entries[2].draft.src, films[2].src);
    seedContent(store);
    assert.deepEqual(store.listAdmin().videos, entries);
  } finally { store.close(); }
});
