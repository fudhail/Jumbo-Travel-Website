import { randomUUID, randomBytes, createCipheriv, createDecipheriv } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { isVideoFeedMode } from "../../src/utils/videoFeedMode.ts";
import { HttpError } from "./http.mjs";

const contentKinds = ["packages", "videos"];
const stale = () => new HttpError(409, "This item changed. Reload the latest version and try again.");

function adminEntry({ id, draft, live, revision }) {
  return { id, draft: JSON.parse(draft), status: live === null ? "draft" : live === draft ? "published" : "modified", revision };
}

function checkRevision(row, revision) {
  if (!row) throw new HttpError(404, "Content item was not found.");
  if (row.revision !== revision) throw stale();
  return row;
}

function checkOrder(rows, ids, expectedIds) {
  const submitted = new Set(ids);
  if (rows.length !== ids.length || rows.some(({ id }) => !submitted.has(id))) throw stale();
  if (expectedIds && (expectedIds.length !== rows.length || rows.some(({ id }, index) => id !== expectedIds[index]))) {
    throw stale();
  }
}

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
  let secretKey;
  function key() {
    if (secretKey) return secretKey;
    if (dbPath === ":memory:") return secretKey = randomBytes(32);
    const path = join(dirname(dbPath), ".integration-key");
    try { writeFileSync(path, randomBytes(32), { flag: "wx", mode: 0o600 }); }
    catch (error) { if (error.code !== "EEXIST") throw error; }
    secretKey = readFileSync(path);
    if (secretKey.length !== 32) throw new Error("Invalid integration settings key.");
    return secretKey;
  }
  const secretFields = ["metaAccessToken", "instagapiApiKey", "enquiryWebhookSecret"];
  function encryptSettings(value) {
    const result = { ...value };
    for (const field of secretFields) {
      if (!result[field]) continue;
      const iv = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", key(), iv);
      const ciphertext = Buffer.concat([cipher.update(result[field], "utf8"), cipher.final()]);
      result[field] = { encrypted: 1, iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"), data: ciphertext.toString("base64") };
    }
    return result;
  }
  function decryptSettings(value) {
    const result = { ...value };
    for (const field of secretFields) {
      const item = result[field];
      if (!item || typeof item === "string") continue;
      if (item.encrypted !== 1) throw new Error("Invalid encrypted integration setting.");
      const decipher = createDecipheriv("aes-256-gcm", key(), Buffer.from(item.iv, "base64"));
      decipher.setAuthTag(Buffer.from(item.tag, "base64"));
      result[field] = Buffer.concat([decipher.update(Buffer.from(item.data, "base64")), decipher.final()]).toString("utf8");
    }
    return result;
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
    CREATE TABLE IF NOT EXISTS destination_content (
      id TEXT PRIMARY KEY,
      draft TEXT NOT NULL,
      live TEXT,
      position INTEGER NOT NULL,
      revision INTEGER NOT NULL DEFAULT 1
    ) STRICT;
    CREATE INDEX IF NOT EXISTS destination_order ON destination_content (position, id);
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      credential_hash TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS enquiries (
      id TEXT PRIMARY KEY,
      submission_id TEXT NOT NULL UNIQUE,
      reference TEXT NOT NULL UNIQUE,
      package_title TEXT NOT NULL,
      payload TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'closed')),
      notes TEXT NOT NULL DEFAULT '',
      revision INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS enquiries_recent ON enquiries (created_at DESC, id DESC);
    CREATE INDEX IF NOT EXISTS enquiries_status_recent ON enquiries (status, created_at DESC, id DESC);
    CREATE TABLE IF NOT EXISTS enquiry_delivery (
      enquiry_id TEXT PRIMARY KEY,
      delivered_at TEXT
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
  const findPublishedPackage = db.prepare("SELECT live FROM content WHERE kind = 'packages' AND id = ? AND live IS NOT NULL");
  const findDestination = db.prepare("SELECT draft, revision FROM destination_content WHERE id = ?");
  const listDestinations = db.prepare("SELECT id, draft, live, revision FROM destination_content ORDER BY position, id");
  const listPublishedDestinations = db.prepare(`
    SELECT destination.live
    FROM destination_content AS destination
    JOIN content AS package ON package.kind = 'packages'
      AND package.id = json_extract(destination.live, '$.packageId')
    WHERE destination.live IS NOT NULL AND package.live IS NOT NULL
    ORDER BY destination.position, destination.id
  `);
  const insertDestination = db.prepare("INSERT INTO destination_content (id, draft, live, position) VALUES (?, ?, ?, ?)");
  const nextDestinationPosition = db.prepare("SELECT COALESCE(MAX(position) + 1, 0) AS next FROM destination_content");
  const saveDestination = db.prepare("UPDATE destination_content SET draft = ?, revision = revision + 1 WHERE id = ?");
  const publishDestination = db.prepare("UPDATE destination_content SET live = ?, revision = revision + 1 WHERE id = ?");
  const removeDestination = db.prepare("DELETE FROM destination_content WHERE id = ?");
  const moveDestination = db.prepare("UPDATE destination_content SET position = ? WHERE id = ?");
  const findSubmission = db.prepare("SELECT id, reference, payload FROM enquiries WHERE submission_id = ?");
  const insertEnquiry = db.prepare(`
    INSERT INTO enquiries (id, submission_id, reference, package_title, payload, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const enquiryFields = `
    id, reference, package_title AS packageTitle, payload, status, notes, revision,
    created_at AS createdAt, updated_at AS updatedAt
  `;
  const enquiryOrder = "ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?";
  const listEnquiries = db.prepare(`SELECT ${enquiryFields} FROM enquiries ${enquiryOrder}`);
  const listEnquiriesByStatus = db.prepare(`SELECT ${enquiryFields} FROM enquiries WHERE status = ? ${enquiryOrder}`);
  const countEnquiries = db.prepare("SELECT COUNT(*) AS total FROM enquiries");
  const countEnquiriesByStatus = db.prepare("SELECT COUNT(*) AS total FROM enquiries WHERE status = ?");
  const findEnquiry = db.prepare(`SELECT ${enquiryFields} FROM enquiries WHERE id = ?`);
  const queueEnquiry = db.prepare("INSERT INTO enquiry_delivery (enquiry_id) VALUES (?)");
  const pendingDeliveries = db.prepare("SELECT enquiry_id FROM enquiry_delivery WHERE delivered_at IS NULL ORDER BY rowid LIMIT 25");
  const completeDelivery = db.prepare("UPDATE enquiry_delivery SET delivered_at = ? WHERE enquiry_id = ?");
  const updateEnquiry = db.prepare(`
    UPDATE enquiries SET status = ?, notes = ?, revision = revision + 1, updated_at = ?
    WHERE id = ? AND revision = ? RETURNING ${enquiryFields}
  `);

  function readEnquiry({ payload, ...fields }) {
    return { ...fields, ...JSON.parse(payload) };
  }

  function transaction(action, write = true) {
    db.exec(write ? "BEGIN IMMEDIATE" : "BEGIN");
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
    return checkRevision(findContent.get(kind, id), revision);
  }

  function list(map) {
    return Object.fromEntries(contentKinds.map((kind) => [kind, map(kind)]));
  }

  function listDestinationsPublic() {
    return listPublishedDestinations.all().map(({ live }) => JSON.parse(live));
  }

  return {
    close: () => db.close(),
    getIntegrationSettings() { return decryptSettings(JSON.parse(setting.get("integration_settings")?.value ?? "{}")); },
    setIntegrationSettings(value) { transaction(() => upsertSetting.run("integration_settings", JSON.stringify(encryptSettings(value)))); },
    resetWebsiteContent({ packages, videos, destinations, categories, images = {}, videoFeedMode = "both" }) {
      if (!isVideoFeedMode(videoFeedMode)) throw new HttpError(400, "Invalid video feed mode.");
      return transaction(() => {
        db.exec("DELETE FROM content; DELETE FROM destination_content;");
        for (const [kind, entries] of [["packages", packages], ["videos", videos]]) {
          entries.forEach((entry, position) => {
            const body = JSON.stringify(entry);
            insertContent.run(kind, entry.id, body, body, position);
          });
        }
        destinations.forEach((entry, position) => {
          const body = JSON.stringify(entry);
          insertDestination.run(entry.id, body, body, position);
        });
        for (const key of ["seeded", "destinations_seeded", "demo_packages_v2"]) upsertSetting.run(key, "1");
        upsertSetting.run("package_categories", JSON.stringify(categories));
        upsertSetting.run("package_category_images", JSON.stringify(images));
        upsertSetting.run("video_feed_mode", videoFeedMode);
      });
    },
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
    seedAdditionalPackages(packages) {
      const key = "demo_packages_v2";
      if (!packages.length || setting.get(key)) return;
      transaction(() => {
        if (setting.get(key)) return;
        let position = nextPosition.get("packages").next;
        for (const entry of packages) {
          if (findContent.get("packages", entry.id)) continue;
          const body = JSON.stringify(entry);
          insertContent.run("packages", entry.id, body, body, position++);
        }
        upsertSetting.run(key, "1");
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
    seedDestinations(seedData) {
      const key = "destinations_seeded";
      if (setting.get(key)) return;
      transaction(() => {
        if (setting.get(key)) return;
        seedData().forEach((entry, position) => {
          const body = JSON.stringify(entry);
          insertDestination.run(entry.id, body, body, position);
        });
        upsertSetting.run(key, "1");
      });
    },
    listPublic() {
      return transaction(() => ({
        ...list((kind) => listPublished.all(kind).map(({ live }) => JSON.parse(live))),
        destinations: listDestinationsPublic(),
      }), false);
    },
    getCategories(fallback) {
      const saved = setting.get("package_categories")?.value;
      if (!saved) return [...fallback];
      try {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) && parsed.length ? parsed : [...fallback];
      } catch {
        return [...fallback];
      }
    },
    getCategoryImages(categories) {
      const saved = setting.get("package_category_images")?.value;
      if (!saved) return {};
      try {
        const parsed = JSON.parse(saved);
        if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return {};
        const names = new Map(categories.map((name) => [name.toLowerCase(), name]));
        const images = [];
        for (const [rawName, url] of Object.entries(parsed)) {
          const category = names.get(rawName.toLowerCase());
          if (category && typeof url === "string" && url) images.push([category, url]);
        }
        return Object.fromEntries(images);
      } catch {
        return {};
      }
    },
    setCategories(categories, images) {
      transaction(() => {
        upsertSetting.run("package_categories", JSON.stringify(categories));
        upsertSetting.run("package_category_images", JSON.stringify(images));
      });
    },
    getVideoFeedMode() {
      const saved = setting.get("video_feed_mode")?.value;
      return isVideoFeedMode(saved) ? saved : "both";
    },
    setVideoFeedMode(mode) {
      if (!isVideoFeedMode(mode)) {
        throw new HttpError(400, "mode must be api, upload, or both.");
      }
      transaction(() => {
        upsertSetting.run("video_feed_mode", mode);
      });
      return mode;
    },
    listDestinationsPublic,
    listDestinationsAdmin() {
      return listDestinations.all().map(adminEntry);
    },
    createDestination(id, draft) {
      transaction(() => insertDestination.run(id, JSON.stringify(draft), null, nextDestinationPosition.get().next));
    },
    saveDestination(id, draft, revision) {
      transaction(() => {
        checkRevision(findDestination.get(id), revision);
        saveDestination.run(JSON.stringify(draft), id);
      });
    },
    publishDestination(id, revision, validate) {
      transaction(() => {
        const { draft } = checkRevision(findDestination.get(id), revision);
        const entry = JSON.parse(draft);
        validate(entry);
        if (!findPublishedPackage.get(entry.packageId)) {
          throw new HttpError(400, "Choose a published travel package before publishing this destination.");
        }
        publishDestination.run(draft, id);
      });
    },
    unpublishDestination(id, revision) {
      transaction(() => {
        checkRevision(findDestination.get(id), revision);
        publishDestination.run(null, id);
      });
    },
    removeDestination(id, revision) {
      transaction(() => {
        checkRevision(findDestination.get(id), revision);
        removeDestination.run(id);
      });
    },
    reorderDestinations(ids, expectedIds) {
      transaction(() => {
        checkOrder(listDestinations.all(), ids, expectedIds);
        ids.forEach((id, position) => moveDestination.run(position, id));
      });
    },
    submitEnquiry({ submissionId, ...fields }, accept) {
      const payload = JSON.stringify(fields);
      return transaction(() => {
        const existing = findSubmission.get(submissionId);
        if (existing) {
          if (existing.payload !== payload) {
            throw new HttpError(409, "This submission ID was already used with different details.");
          }
          return { created: false, id: existing.id, reference: existing.reference };
        }
        const general = fields.packageId === "general-enquiry";
        const row = general ? null : findPublishedPackage.get(fields.packageId);
        if (!general && !row) throw new HttpError(400, "This travel package is no longer available.");
        accept();
        const title = general ? "General travel enquiry" : JSON.parse(row.live).title;
        const id = randomUUID();
        const reference = `JT-${id.replaceAll("-", "").slice(0, 16).toUpperCase()}`;
        const now = new Date().toISOString();
        insertEnquiry.run(id, submissionId, reference, title, payload, now, now);
        queueEnquiry.run(id);
        return { created: true, id, reference };
      });
    },
    pendingEnquiryDeliveries() {
      return pendingDeliveries.all().map(({ enquiry_id }) => readEnquiry(findEnquiry.get(enquiry_id)));
    },
    completeEnquiryDelivery(id) {
      completeDelivery.run(new Date().toISOString(), id);
    },
    listEnquiries({ status, limit, offset }) {
      return transaction(() => {
        const rows = status ? listEnquiriesByStatus.all(status, limit, offset) : listEnquiries.all(limit, offset);
        const { total } = status ? countEnquiriesByStatus.get(status) : countEnquiries.get();
        return { enquiries: rows.map(readEnquiry), total };
      }, false);
    },
    updateEnquiry(id, { status, notes, revision }) {
      return transaction(() => {
        const row = updateEnquiry.get(status, notes, new Date().toISOString(), id, revision);
        if (row) return readEnquiry(row);
        if (!findEnquiry.get(id)) throw new HttpError(404, "Enquiry was not found.");
        throw stale();
      });
    },
    listAdmin() {
      return list((kind) => listContent.all(kind).map(adminEntry));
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
        checkOrder(listContent.all(kind), ids, expectedIds);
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
