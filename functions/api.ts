import crypto from "node:crypto";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { Pool } from "pg";
import { createRemoteJWKSet, jwtVerify } from "jose";
import {
  DeleteObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { parseEnv } from "@neon/env";
import { attachDatabasePool } from "@neon/functions";
import config from "../neon";

const env = parseEnv(config, "portfolio");

const pool = new Pool({
  connectionString: env.postgres.databaseUrl,
  max: 5,
});
attachDatabasePool(pool);

const MEDIA_BUCKET = "media";
const storageEndpoint = env.storage.endpoint.replace(/\/+$/, "");

const s3 = new S3Client({
  region: env.storage.region,
  endpoint: storageEndpoint,
  credentials: {
    accessKeyId: env.storage.accessKeyId,
    secretAccessKey: env.storage.secretAccessKey,
  },
  forcePathStyle: true,
});

function buildPublicMediaUrl(key: string): string {
  const encodedKey = key
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `${storageEndpoint}/${MEDIA_BUCKET}/${encodedKey}`;
}

const jwks = createRemoteJWKSet(new URL(env.auth.jwksUrl));
const authIssuer = new URL(env.auth.baseUrl).origin;

const adminEmailSet = new Set(
  env.function.ADMIN_EMAILS.split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
);

const ALLOWED_CATEGORIES = new Set(["web", "mobile", "desktop", "design"]);
const ALLOWED_STATUSES = new Set(["live", "in-progress", "archived", "concept"]);
const ALLOWED_FOLDERS = new Set([
  "projects",
  "avatars",
  "logos",
  "certifications",
  "cv",
  "general",
]);
const ALLOWED_MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
  "application/pdf": "pdf",
};
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

const PROJECT_COLUMNS =
  "repo_name, repo_id, visible, display_order, custom_title, custom_description, category, status, demo_url, image_url, created_at, updated_at";

type AppVariables = {
  userId: string;
  userEmail: string;
};

const app = new Hono<{ Variables: AppVariables }>();

const allowedOrigins = new Set(
  [
    "http://localhost:5173",
    "http://localhost:4173",
    "http://localhost:4174",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:4173",
    "https://afedikou.dev",
    env.function.SITE_URL,
  ].filter((origin): origin is string => Boolean(origin))
);

app.use(
  "*",
  cors({
    origin: (origin) => {
      if (!origin) return "*";
      if (allowedOrigins.has(origin) || origin.endsWith(".vercel.app") || origin.endsWith(".netlify.app")) {
        return origin;
      }
      return undefined;
    },
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
    maxAge: 86400,
  })
);

async function resolveAdminEmail(userId: string, tokenEmail?: unknown): Promise<string | null> {
  if (typeof tokenEmail === "string" && tokenEmail.trim()) {
    return tokenEmail.trim().toLowerCase();
  }
  const { rows } = await pool.query<{ email: string }>(
    'SELECT email FROM neon_auth."user" WHERE id = $1 LIMIT 1',
    [userId]
  );
  return rows[0]?.email ? rows[0].email.trim().toLowerCase() : null;
}

app.use("/admin/*", async (c, next) => {
  const authHeader = c.req.header("authorization");
  if (!authHeader?.toLowerCase().startsWith("bearer ")) {
    return c.json({ error: "Missing bearer token" }, 401);
  }

  try {
    const { payload } = await jwtVerify(authHeader.slice(7).trim(), jwks, {
      issuer: authIssuer,
    });
    if (!payload.sub) {
      return c.json({ error: "Invalid token subject" }, 401);
    }

    const email = await resolveAdminEmail(payload.sub, payload.email);
    if (!email || !adminEmailSet.has(email)) {
      return c.json({ error: "Forbidden: account is not authorized as portfolio admin" }, 403);
    }

    c.set("userId", payload.sub);
    c.set("userEmail", email);
    await next();
  } catch {
    return c.json({ error: "Invalid or expired token" }, 401);
  }
});

app.get("/health", async (c) => {
  await pool.query("SELECT 1");
  return c.json({
    ok: true,
    branch: env.branch?.name ?? process.env.NEON_BRANCH ?? "unknown",
  });
});

app.get("/projects", async (c) => {
  const { rows } = await pool.query(
    `SELECT ${PROJECT_COLUMNS}
     FROM portfolio_projects
     WHERE visible = TRUE
     ORDER BY display_order ASC, updated_at DESC`
  );
  return c.json({ projects: rows });
});

app.get("/site-content", async (c) => {
  const { rows } = await pool.query<{ content: unknown; updated_at: string }>(
    "SELECT content, updated_at FROM portfolio_settings WHERE id = 'default' LIMIT 1"
  );
  return c.json({
    content: rows[0]?.content ?? null,
    updatedAt: rows[0]?.updated_at ?? null,
  });
});

app.get("/admin/projects", async (c) => {
  const { rows } = await pool.query(
    `SELECT ${PROJECT_COLUMNS}
     FROM portfolio_projects
     ORDER BY display_order ASC, updated_at DESC`
  );
  return c.json({
    projects: rows,
    adminEmail: c.get("userEmail"),
  });
});

interface UpsertProjectBody {
  repo_id?: number | null;
  visible?: boolean;
  display_order?: number;
  custom_title?: string | null;
  custom_description?: string | null;
  category?: string;
  status?: string;
  demo_url?: string | null;
  image_url?: string | null;
}

function normalizeOptionalText(val: unknown): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

app.put("/admin/projects/:repoName", async (c) => {
  const repoName = decodeURIComponent(c.req.param("repoName")).trim();
  if (!repoName || repoName.length > 200) {
    return c.json({ error: "Invalid repository name" }, 400);
  }

  let body: UpsertProjectBody;
  try {
    body = await c.req.json<UpsertProjectBody>();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  const visible = Boolean(body.visible);
  const displayOrder = Number.isFinite(body.display_order) ? Math.trunc(Number(body.display_order)) : 0;
  const category = typeof body.category === "string" && ALLOWED_CATEGORIES.has(body.category)
    ? body.category
    : "web";
  const status = typeof body.status === "string" && ALLOWED_STATUSES.has(body.status)
    ? body.status
    : "in-progress";
  const repoId = typeof body.repo_id === "number" && Number.isFinite(body.repo_id) ? body.repo_id : null;
  const customTitle = normalizeOptionalText(body.custom_title);
  const customDescription = normalizeOptionalText(body.custom_description);
  const demoUrl = normalizeOptionalText(body.demo_url);
  const imageUrl = normalizeOptionalText(body.image_url);

  const { rows } = await pool.query(
    `INSERT INTO portfolio_projects (
       repo_name, repo_id, visible, display_order, custom_title, custom_description,
       category, status, demo_url, image_url, updated_at
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
     ON CONFLICT (repo_name) DO UPDATE SET
       repo_id = COALESCE(EXCLUDED.repo_id, portfolio_projects.repo_id),
       visible = EXCLUDED.visible,
       display_order = EXCLUDED.display_order,
       custom_title = EXCLUDED.custom_title,
       custom_description = EXCLUDED.custom_description,
       category = EXCLUDED.category,
       status = EXCLUDED.status,
       demo_url = EXCLUDED.demo_url,
       image_url = EXCLUDED.image_url,
       updated_at = NOW()
     RETURNING ${PROJECT_COLUMNS}`,
    [repoName, repoId, visible, displayOrder, customTitle, customDescription, category, status, demoUrl, imageUrl]
  );

  return c.json({ project: rows[0] });
});

app.post("/admin/projects/reorder", async (c) => {
  let body: { items?: Array<{ repo_name: string; display_order: number }> };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return c.json({ error: "items array is required" }, 400);
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const item of body.items) {
      if (typeof item.repo_name !== "string" || !Number.isFinite(item.display_order)) continue;
      await client.query(
        "UPDATE portfolio_projects SET display_order = $1, updated_at = NOW() WHERE repo_name = $2",
        [Math.trunc(item.display_order), item.repo_name]
      );
    }
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  const { rows } = await pool.query(
    `SELECT ${PROJECT_COLUMNS}
     FROM portfolio_projects
     ORDER BY display_order ASC, updated_at DESC`
  );
  return c.json({ projects: rows });
});

app.delete("/admin/projects/:repoName", async (c) => {
  const repoName = decodeURIComponent(c.req.param("repoName")).trim();
  await pool.query("DELETE FROM portfolio_projects WHERE repo_name = $1", [repoName]);
  return c.json({ deleted: repoName });
});

app.put("/admin/site-content", async (c) => {
  let body: { content?: unknown };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  if (!body.content || typeof body.content !== "object" || Array.isArray(body.content)) {
    return c.json({ error: "content object is required" }, 400);
  }

  const { rows } = await pool.query<{ content: unknown; updated_at: string }>(
    `INSERT INTO portfolio_settings (id, content, updated_at)
     VALUES ('default', $1::jsonb, NOW())
     ON CONFLICT (id) DO UPDATE SET
       content = EXCLUDED.content,
       updated_at = NOW()
     RETURNING content, updated_at`,
    [JSON.stringify(body.content)]
  );

  return c.json({
    content: rows[0].content,
    updatedAt: rows[0].updated_at,
  });
});

app.delete("/admin/site-content", async (c) => {
  await pool.query("DELETE FROM portfolio_settings WHERE id = 'default'");
  return c.json({ reset: true });
});

app.post("/admin/upload", async (c) => {
  const body = await c.req.parseBody();
  const file = body.file;
  const rawFolder = typeof body.folder === "string" ? body.folder.trim().toLowerCase() : "general";
  const folder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : "general";

  if (!(file instanceof File)) {
    return c.json({ error: "Multipart field 'file' is required" }, 400);
  }

  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    return c.json({ error: "File size must be between 1 byte and 10 MB" }, 400);
  }

  const ext = ALLOWED_MIME_EXT[file.type.toLowerCase()];
  if (!ext) {
    return c.json(
      { error: "Unsupported file type. Allowed: JPG, PNG, WebP, GIF, SVG, PDF" },
      400
    );
  }

  const baseName = file.name
    .replace(/\.[^/.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "asset";

  const key = `${folder}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${baseName}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  await s3.send(
    new PutObjectCommand({
      Bucket: MEDIA_BUCKET,
      Key: key,
      Body: bytes,
      ContentType: file.type,
      CacheControl: "public, max-age=31536000, immutable",
    })
  );

  return c.json(
    {
      key,
      url: buildPublicMediaUrl(key),
      contentType: file.type,
      size: file.size,
    },
    201
  );
});

app.get("/admin/media", async (c) => {
  const res = await s3.send(
    new ListObjectsV2Command({
      Bucket: MEDIA_BUCKET,
      MaxKeys: 200,
    })
  );

  const items = (res.Contents ?? [])
    .filter((obj): obj is typeof obj & { Key: string } => Boolean(obj.Key))
    .map((obj) => ({
      key: obj.Key,
      url: buildPublicMediaUrl(obj.Key),
      size: obj.Size ?? 0,
      lastModified: obj.LastModified?.toISOString() ?? null,
    }))
    .sort((a, b) => (b.lastModified ?? "").localeCompare(a.lastModified ?? ""));

  return c.json({ items });
});

app.delete("/admin/media", async (c) => {
  let key = c.req.query("key")?.trim() ?? "";
  if (!key) {
    try {
      const body = await c.req.json<{ key?: string }>();
      key = typeof body.key === "string" ? body.key.trim() : "";
    } catch {
      // ignore empty body
    }
  }

  if (!key || key.includes("..") || key.startsWith("/")) {
    return c.json({ error: "Valid media key is required" }, 400);
  }

  await s3.send(
    new DeleteObjectCommand({
      Bucket: MEDIA_BUCKET,
      Key: key,
    })
  );

  return c.json({ deleted: key });
});

export default app;
