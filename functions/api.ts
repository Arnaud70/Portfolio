import { Hono } from "hono";
import { cors } from "hono/cors";
import { Pool } from "pg";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { parseEnv } from "@neon/env";
import { attachDatabasePool } from "@neon/functions";
import config from "../neon";

const env = parseEnv(config, "portfolio");

const pool = new Pool({
  connectionString: env.postgres.databaseUrl,
  max: 5,
});
attachDatabasePool(pool);

const jwks = createRemoteJWKSet(new URL(env.auth.jwksUrl));
const authIssuer = new URL(env.auth.baseUrl).origin;

const adminEmailSet = new Set(
  env.function.ADMIN_EMAILS.split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
);

const ALLOWED_CATEGORIES = new Set(["web", "mobile", "desktop", "design"]);
const ALLOWED_STATUSES = new Set(["live", "in-progress", "archived", "concept"]);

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

export default app;
