import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { HttpError } from "./http.mjs";

const contentKinds = ["packages", "videos"];
const stale = () => new HttpError(409, "This item changed. Reload the latest version and try again.");

export function openStore(dbPath) {
  if (dbPath !== ":memory:") {
    try {
      mkdirSync(dirname(dbPath), { recursive: true, mode: 0o700 });
    } catch (error) {
      if (error.code === "EACCES" || error.code === "EROFS") {
        throw new Error("DATA_DIR is not writable. On Render, mount a persistent disk at the configured path, or use DATA_DIR=backend/data for temporary testing (edits and uploads will not persist across redeploys).", { cause: error });
      }
      throw error;
    }
  }
  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS content (
      kind TEXT NOT NULL CHECK (kind IN ('packages', 'videos')),
      id TEXT NOT NULL,
      draft TEXT NOT NULL,
      live TEXT,
      position INTEGER NOT NULL,
      revision INTEGER NOT NULL DEFAULT 1,
      PRIMARY KEY (kind, id)
    ) STRICT;
    CREATE INDEX IF NOT EXISTS content_order ON content (kind, position, id);
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      credential_hash TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    ) STRICT;
  `);

  const setting = db.prepare("SELECT value FROM settings WHERE key = ?");
  const upsertSetting = db.prepare(`
    INSERT INTO settings (key, value) VALUES (?, ?)
    ON CONFLICT (key) DO UPDATE SET value = excluded.value
  `);
  const insertContent = db.prepare("INSERT INTO content (kind, id, draft, live, position) VALUES (?, ?, ?, ?, ?)");
  const findContent = db.prepare("SELECT draft, revision FROM content WHERE kind = ? AND id = ?");
  const listContent = db.prepare("SELECT id, draft, live, revision FROM content WHERE kind = ? ORDER BY position, id");
  const listPublished = db.prepare("SELECT live FROM content WHERE kind = ? AND live IS NOT NULL ORDER BY position, id");
  const nextPosition = db.prepare("SELECT COALESCE(MAX(position) + 1, 0) AS next FROM content WHERE kind = ?");
  const saveDraft = db.prepare("UPDATE content SET draft = ?, revision = revision + 1 WHERE kind = ? AND id = ?");
  const publish = db.prepare("UPDATE content SET live = ?, revision = revision + 1 WHERE kind = ? AND id = ?");
  const remove = db.prepare("DELETE FROM content WHERE kind = ? AND id = ?");
  const changePosition = db.prepare("UPDATE content SET position = ? WHERE kind = ? AND id = ?");
  const addSession = db.prepare("INSERT INTO sessions VALUES (?, ?, ?)");
  const validSession = db.prepare("SELECT 1 FROM sessions WHERE token_hash = ? AND credential_hash = ? AND expires_at > ?");
  const deleteSession = db.prepare("DELETE FROM sessions WHERE token_hash = ?");
  const deleteExpired = db.prepare("DELETE FROM sessions WHERE expires_at <= ?");

  function transaction(action) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = action();
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  function current(kind, id, revision) {
    const row = findContent.get(kind, id);
    if (!row) throw new HttpError(404, "Content item was not found.");
    if (row.revision !== revision) throw stale();
    return row;
  }

  function list(map) {
    return Object.fromEntries(contentKinds.map((kind) => [kind, map(kind)]));
  }

  return {
    close: () => db.close(),
    seed(seedData) {
      if (setting.get("seeded")) return;
      transaction(() => {
        if (setting.get("seeded")) return;
        const data = seedData();
        for (const kind of contentKinds) {
          data[kind].forEach((entry, position) => {
            const body = JSON.stringify(entry);
            insertContent.run(kind, entry.id, body, body, position);
          });
        }
        upsertSetting.run("seeded", "1");
      });
    },
    replaceDefaultVideos(previous, replacements) {
      transaction(() => {
        const update = db.prepare("UPDATE content SET draft = ?, live = ?, revision = revision + 1 WHERE kind = 'videos' AND id = ? AND draft = ? AND live = ?");
        previous.forEach((entry, index) => {
          const oldBody = JSON.stringify(entry);
          const body = JSON.stringify(replacements[index]);
          update.run(body, body, entry.id, oldBody, oldBody);
        });
      });
    },
    listPublic() {
      return list((kind) => listPublished.all(kind).map(({ live }) => JSON.parse(live)));
    },
    listAdmin() {
      return list((kind) => listContent.all(kind).map(({ id, draft, live, revision }) => ({
        id,
        draft: JSON.parse(draft),
        status: live === null ? "draft" : live === draft ? "published" : "modified",
        revision,
      })));
    },
    create(kind, id, draft) {
      transaction(() => insertContent.run(kind, id, JSON.stringify(draft), null, nextPosition.get(kind).next));
    },
    save(kind, id, draft, revision) {
      transaction(() => {
        current(kind, id, revision);
        saveDraft.run(JSON.stringify(draft), kind, id);
      });
    },
    publish(kind, id, revision, validate) {
      transaction(() => {
        const { draft } = current(kind, id, revision);
        validate(JSON.parse(draft));
        publish.run(draft, kind, id);
      });
    },
    unpublish(kind, id, revision) {
      transaction(() => {
        current(kind, id, revision);
        publish.run(null, kind, id);
      });
    },
    remove(kind, id, revision) {
      transaction(() => {
        current(kind, id, revision);
        remove.run(kind, id);
      });
    },
    reorder(kind, ids, expectedIds) {
      transaction(() => {
        const rows = listContent.all(kind);
        const submitted = new Set(ids);
        if (rows.length !== ids.length || rows.some(({ id }) => !submitted.has(id))) throw stale();
        if (expectedIds && (expectedIds.length !== rows.length || rows.some(({ id }, index) => id !== expectedIds[index]))) {
          throw stale();
        }
        ids.forEach((id, position) => changePosition.run(position, kind, id));
      });
    },
    getPasswordHash() {
      return setting.get("admin_password")?.value;
    },
    setPasswordHash(hash) {
      transaction(() => {
        upsertSetting.run("admin_password", hash);
        db.exec("DELETE FROM sessions");
      });
    },
    addSession(token, credential, expiresAt) {
      transaction(() => {
        deleteExpired.run(Date.now());
        addSession.run(token, credential, expiresAt);
      });
    },
    hasSession: (token, credential) => Boolean(validSession.get(token, credential, Date.now())),
    removeSession: (token) => deleteSession.run(token),
  };
}
