import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHmac, randomUUID } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";

const PROJECT_ROOT = process.cwd();
const isLiveMode = process.argv.includes("--live");

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return {};
  const lines = readFileSync(filePath, "utf8").split(/\r?\n/);
  const result = {};
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    result[key] = val;
  }
  return result;
}

function collectFiles(dir) {
  if (!existsSync(dir)) return [];
  const entries = readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...collectFiles(full));
    else files.push(full);
  }
  return files;
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Server did not become ready at ${url}`);
}

function startNextProdServer(port, envOverrides) {
  const nextBin = path.join(PROJECT_ROOT, "node_modules", "next", "dist", "bin", "next");
  const child = spawn(process.execPath, [nextBin, "start", "-p", String(port), "-H", "127.0.0.1"], {
    cwd: PROJECT_ROOT,
    env: { ...process.env, NODE_ENV: "production", HOSTNAME: "127.0.0.1", ...envOverrides },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let logs = "";
  child.stdout.on("data", (d) => (logs += d.toString()));
  child.stderr.on("data", (d) => (logs += d.toString()));
  return {
    child,
    getLogs: () => logs,
    stop: async () => {
      if (!child.killed) {
        child.kill();
        await new Promise((resolve) => child.once("exit", resolve));
      }
    },
  };
}

function startMockSupabase() {
  const state = {
    leads: [],
    rateLimits: new Map(),
    failNextInsert: false,
    forceRateLimit: false,
  };

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const rawBody = Buffer.concat(chunks).toString("utf8");
    const body = rawBody ? JSON.parse(rawBody) : null;

    res.setHeader("Content-Type", "application/json");

    if (url.pathname === "/rest/v1/rpc/allow_lead_request" && req.method === "POST") {
      if (state.forceRateLimit) {
        res.writeHead(200);
        res.end(JSON.stringify(false));
        return;
      }
      const key = body?.p_key;
      const count = (state.rateLimits.get(key) || 0) + 1;
      state.rateLimits.set(key, count);
      res.writeHead(200);
      res.end(JSON.stringify(count <= 5));
      return;
    }

    if (url.pathname === "/rest/v1/leads" && req.method === "GET") {
      const emailFilter = url.searchParams.get("email")?.replace(/^eq\./, "");
      const serviceFilter = url.searchParams.get("service")?.replace(/^eq\./, "");
      const descFilter = url.searchParams.get("description")?.replace(/^eq\./, "");
      const matches = state.leads.filter(
        (l) =>
          (!emailFilter || l.email === emailFilter) &&
          (!serviceFilter || l.service === serviceFilter) &&
          (!descFilter || l.description === descFilter)
      );
      res.writeHead(200);
      res.end(JSON.stringify(matches));
      return;
    }

    if (url.pathname === "/rest/v1/leads" && req.method === "POST") {
      if (state.failNextInsert) {
        state.failNextInsert = false;
        res.writeHead(500);
        res.end(JSON.stringify({ message: "Simulated database failure" }));
        return;
      }
      const row = {
        id: randomUUID(),
        ...body,
        status: "new",
        created_at: new Date().toISOString(),
      };
      state.leads.push(row);
      const accept = req.headers.accept || "";
      if (accept.includes("application/vnd.pgrst.object+json")) {
        res.writeHead(201);
        res.end(JSON.stringify(row));
      } else {
        res.writeHead(201);
        res.end(JSON.stringify([row]));
      }
      return;
    }

    res.writeHead(404);
    res.end(JSON.stringify({ error: "Not found" }));
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({
        url: `http://127.0.0.1:${addr.port}`,
        state,
        close: () => new Promise((r) => server.close(r)),
      });
    });
  });
}

async function verifyClientBundleSecurity(secrets) {
  const staticDir = path.join(PROJECT_ROOT, ".next", "static");
  assert(existsSync(staticDir), ".next/static must exist (run npm run build first)");
  const files = collectFiles(staticDir).filter((f) => f.endsWith(".js"));
  for (const file of files) {
    const content = readFileSync(file, "utf8");
    for (const secret of secrets) {
      if (secret) {
        assert(!content.includes(secret), `Secret leaked in client bundle: ${file}`);
      }
    }
    assert(
      !content.includes("SUPABASE_SERVICE_ROLE_KEY"),
      `SUPABASE_SERVICE_ROLE_KEY reference found in client bundle: ${file}`
    );
  }
  console.log("PASS [7] No secret credentials exposed in client bundles");
}

async function runMockedVerification() {
  const mockSupabase = await startMockSupabase();
  const port = 3466;
  const baseUrl = `http://127.0.0.1:${port}`;
  const testSecret = "test-rate-limit-secret-0123456789abcdef";
  const testServiceKey = "test-service-role-key-secret-value";

  const server = startNextProdServer(port, {
    NEXT_PUBLIC_SITE_URL: baseUrl,
    SUPABASE_URL: mockSupabase.url,
    SUPABASE_SERVICE_ROLE_KEY: testServiceKey,
    RATE_LIMIT_SECRET: testSecret,
    LEADS_LOCAL_FALLBACK: "true",
  });

  try {
    await waitForServer(`${baseUrl}/contact`, 30000).catch((err) => {
      throw new Error(`${err.message}\nServer logs:\n${server.getLogs()}`);
    });

    const validPayload = {
      name: "  Alex   Mercer  ",
      business: "Mercer Studio",
      email: "Alex.Verify@Example.com",
      whatsapp: "+91 98765 43210",
      service: "website-development",
      budget: "$3,000 - $5,000",
      description: "Looking for a production Next.js website with Supabase lead capture.",
      website: "",
    };

    const postLead = (body, ip = "203.0.113.10") =>
      fetch(`${baseUrl}/api/leads`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: baseUrl,
          "x-forwarded-for": ip,
        },
        body: JSON.stringify(body),
      });

    // 1 & 2. Valid submission reaches Supabase and all fields are saved
    const res1 = await postLead(validPayload);
    if (res1.status !== 201) {
      const errText = await res1.text();
      throw new Error(`Expected 201, got ${res1.status}: ${errText}\nLogs:\n${server.getLogs()}`);
    }
    const json1 = await res1.json();
    assert.equal(json1.success, true);
    assert.equal(json1.storage, "supabase");
    assert.ok(json1.id, "Expected inserted lead id");

    assert.equal(mockSupabase.state.leads.length, 1);
    const saved = mockSupabase.state.leads[0];
    assert.equal(saved.name, "Alex Mercer");
    assert.equal(saved.business_name, "Mercer Studio");
    assert.equal(saved.email, "alex.verify@example.com");
    assert.equal(saved.whatsapp, "+91 98765 43210");
    assert.equal(saved.service, "website-development");
    assert.equal(saved.budget, "$3,000 - $5,000");
    assert.equal(saved.description, validPayload.description);
    console.log("PASS [1 & 2] Valid submission saved all fields to Supabase");

    // 3. Invalid submissions & honeypot rejected
    const badRes = await postLead({ ...validPayload, email: "not-an-email" }, "203.0.113.11");
    assert.equal(badRes.status, 422);
    const spamRes = await postLead({ ...validPayload, website: "https://spam.example" }, "203.0.113.12");
    assert.equal(spamRes.status, 422);
    console.log("PASS [3] Invalid payload and honeypot rejected with 422");

    // 3b. Duplicate submission rejected
    const dupRes = await postLead(validPayload, "203.0.113.13");
    assert.equal(dupRes.status, 409);
    console.log("PASS [3b] Duplicate submission rejected with 409");

    // 4. Rate limiting works
    mockSupabase.state.forceRateLimit = true;
    const rateRes = await postLead(
      { ...validPayload, email: "rate@example.com" },
      "203.0.113.14"
    );
    assert.equal(rateRes.status, 429);
    assert.equal(rateRes.headers.get("retry-after"), "900");
    mockSupabase.state.forceRateLimit = false;
    console.log("PASS [4] Rate limiting enforced (429 + Retry-After)");

    // 5. Database failure handled correctly
    mockSupabase.state.failNextInsert = true;
    const dbFailRes = await postLead(
      { ...validPayload, email: "dbfail@example.com" },
      "203.0.113.15"
    );
    assert.equal(dbFailRes.status, 500);
    const dbFailJson = await dbFailRes.json();
    assert.notEqual(dbFailJson.success, true);
    console.log("PASS [5] Database failure returns 500 without reporting success");

    await server.stop();

    // 6. No local fallback in production
    const prodNoDbPort = 3467;
    const prodNoDbUrl = `http://127.0.0.1:${prodNoDbPort}`;
    const serverNoDb = startNextProdServer(prodNoDbPort, {
      NEXT_PUBLIC_SITE_URL: prodNoDbUrl,
      SUPABASE_URL: "",
      SUPABASE_SERVICE_ROLE_KEY: "",
      RATE_LIMIT_SECRET: "",
      LEADS_LOCAL_FALLBACK: "true",
    });
    try {
      await waitForServer(`${prodNoDbUrl}/contact`);
      const noDbRes = await fetch(`${prodNoDbUrl}/api/leads`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: prodNoDbUrl,
        },
        body: JSON.stringify(validPayload),
      });
      assert.equal(noDbRes.status, 503);
      console.log("PASS [6] Local fallback is disabled in production (503)");
    } finally {
      await serverNoDb.stop();
    }

    // 7. Secret exposure check
    await verifyClientBundleSecurity([testServiceKey, testSecret]);
  } finally {
    await server.stop();
    await mockSupabase.close();
  }
}

async function runLiveVerification() {
  const fileEnv = loadEnvFile(path.join(PROJECT_ROOT, ".env.local"));
  const env = { ...fileEnv, ...process.env };
  const url = env.SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  const secret = env.RATE_LIMIT_SECRET;

  if (!url || !key || !secret) {
    console.error(
      "Missing SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, or RATE_LIMIT_SECRET for --live verification."
    );
    process.exit(1);
  }

  const port = 3458;
  const baseUrl = `http://127.0.0.1:${port}`;
  const testEmail = `verify-${Date.now()}@agendado.invalid`;
  const testIp = "198.51.100.42";
  const fingerprint = createHmac("sha256", secret).update(testIp).digest("hex");

  const server = startNextProdServer(port, {
    NEXT_PUBLIC_SITE_URL: baseUrl,
    SUPABASE_URL: url,
    SUPABASE_SERVICE_ROLE_KEY: key,
    RATE_LIMIT_SECRET: secret,
    LEADS_LOCAL_FALLBACK: "false",
  });

  let insertedId = null;
  try {
    await waitForServer(`${baseUrl}/contact`, 30000).catch((err) => {
      throw new Error(`${err.message}\nServer logs:\n${server.getLogs()}`);
    });
    const payload = {
      name: "Verification Test Lead",
      business: "AGENDADO QA",
      email: testEmail,
      whatsapp: "+91 98765 43210",
      service: "website-development",
      budget: "Not sure",
      description: "Automated non-destructive live verification test lead.",
      website: "",
    };

    const res = await fetch(`${baseUrl}/api/leads`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: baseUrl,
        "x-forwarded-for": testIp,
      },
      body: JSON.stringify(payload),
    });
    assert.equal(res.status, 201);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.equal(json.storage, "supabase");
    insertedId = json.id;
    assert.ok(insertedId, "Expected inserted lead id from Supabase");
    console.log(`PASS [LIVE] Inserted test lead ${insertedId} into Supabase`);
    await verifyClientBundleSecurity([key, secret]);
  } finally {
    await server.stop();
    if (insertedId) {
      await fetch(`${url}/rest/v1/leads?id=eq.${insertedId}`, {
        method: "DELETE",
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
        },
      });
      await fetch(`${url}/rest/v1/lead_rate_limits?fingerprint=eq.${fingerprint}`, {
        method: "DELETE",
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
        },
      });
      console.log(`CLEANUP [LIVE] Removed test lead ${insertedId} and rate-limit record`);
    }
  }
}

if (isLiveMode) {
  await runLiveVerification();
} else {
  await runMockedVerification();
}
