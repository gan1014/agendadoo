import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";

const PROJECT_ROOT = process.cwd();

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
      const matches = state.leads.filter(
        (l) =>
          (!emailFilter || l.email === emailFilter) &&
          (!serviceFilter || l.service === serviceFilter)
      );
      res.writeHead(200);
      res.end(JSON.stringify(matches));
      return;
    }

    if (url.pathname === "/rest/v1/leads" && req.method === "POST") {
      const row = {
        id: randomUUID(),
        ...body,
        status: "new",
        created_at: new Date().toISOString(),
      };
      state.leads.push(row);
      const accept = req.headers.accept || "";
      res.writeHead(201);
      res.end(
        JSON.stringify(
          accept.includes("application/vnd.pgrst.object+json") ? row : [row]
        )
      );
      return;
    }

    if (url.pathname === "/rest/v1/leads" && req.method === "PATCH") {
      res.writeHead(200);
      res.end(JSON.stringify([]));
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

async function run() {
  const mockSupabase = await startMockSupabase();
  const port = 3477;
  const baseUrl = `http://127.0.0.1:${port}`;
  const testSecret = "booking-verify-secret-0123456789abcdef";
  const testServiceKey = "booking-verify-service-role-key";

  const server = startNextProdServer(port, {
    NEXT_PUBLIC_SITE_URL: baseUrl,
    SUPABASE_URL: mockSupabase.url,
    SUPABASE_SERVICE_ROLE_KEY: testServiceKey,
    RATE_LIMIT_SECRET: testSecret,
    LEADS_LOCAL_FALLBACK: "false",
  });

  try {
    await waitForServer(`${baseUrl}/contact`, 30000);

    // 1. /contact page renders interactive booking flow
    const contactHtml = await (await fetch(`${baseUrl}/contact`)).text();
    assert(contactHtml.includes("Select &amp; book your services."));
    assert(contactHtml.includes("Website Development"));
    console.log("PASS [1] /contact renders interactive booking flow");

    // 2. Submit multi-service customized booking (Website + AI Automation + Social Media 4-post + Portfolio)
    const validBooking = {
      items: [
        {
          serviceId: "website-development",
          packageId: "business-website", // 1999 + 1500 = 3499
          quantity: 5, // 2 extra pages * 399 = 798
          featureIds: ["cms-editing"], // +799 => subtotal 5096
          timeline: "2–4 weeks",
          description: "Modern studio website with interactive portfolio.",
          specialRequirements: "Needs fast mobile load.",
        },
        {
          serviceId: "ai-business-automation",
          packageId: "basic-workflow", // 1999
          quantity: 1, // 0
          featureIds: ["crm-sync"], // +699 => subtotal 2698
          timeline: "1–2 weeks",
          description: "Automate incoming WhatsApp leads.",
          specialRequirements: "",
        },
      ],
      customer: {
        name: "  Priya   Sharma  ",
        business: "Sharma Interiors",
        email: "Priya.Booking@Example.com",
        whatsapp: "+91 98765 43210",
        additionalNotes: "Launching next month.",
      },
      website: "",
    };

    const postBooking = (body, ip = "203.0.113.20") =>
      fetch(`${baseUrl}/api/bookings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: baseUrl,
          "x-forwarded-for": ip,
        },
        body: JSON.stringify(body),
      });

    const res = await postBooking(validBooking);
    assert.equal(res.status, 201);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.match(json.bookingReference, /^AGD-\d{4}-[A-F0-9]{6}$/);
    assert.equal(json.currency, "INR");
    assert.equal(json.estimatedTotal, 7794); // 5096 + 2698
    assert.equal(json.lines.length, 2);
    assert.ok(json.pdfToken, "Expected signed PDF token");
    assert.equal(mockSupabase.state.leads.length, 1);
    assert.equal(mockSupabase.state.leads[0].service, "multiple");
    assert.equal(mockSupabase.state.leads[0].estimated_total, 7794);
    assert.equal(mockSupabase.state.leads[0].currency, "INR");
    console.log(`PASS [2] Multi-service booking saved (${json.bookingReference}, Est. INR 7,794)`);

    // 2b. Verify Social Media (4 posts, ₹1,499) + Portfolio (₹699)
    const smPortfolioRes = await postBooking(
      {
        items: [
          {
            serviceId: "social-media-management",
            packageId: "starter-4-posts",
            quantity: 4,
            featureIds: ["instagram-mgmt"],
            timeline: "Start this week",
            description: "4 monthly posts",
            specialRequirements: "",
          },
          {
            serviceId: "portfolio-website",
            packageId: "single-page-portfolio",
            quantity: 1,
            featureIds: [],
            timeline: "3–5 days",
            description: "Personal portfolio",
            specialRequirements: "",
          },
        ],
        customer: {
          name: "Aarav Mehta",
          business: "",
          email: "aarav@example.com",
          whatsapp: "+91 98765 11111",
          additionalNotes: "",
        },
        website: "",
      },
      "203.0.113.25"
    );
    assert.equal(smPortfolioRes.status, 201);
    const smJson = await smPortfolioRes.json();
    assert.equal(smJson.estimatedTotal, 2198); // 1499 + 699
    assert.equal(smJson.lines[0].quantityLabel, "4 posts/mo");
    console.log("PASS [2b] Social Media (4 posts, ₹1,499) + Portfolio (₹699) verified");

    // 3. Download real PDF from /api/bookings/pdf
    const pdfRes = await fetch(`${baseUrl}/api/bookings/pdf`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: json.pdfToken }),
    });
    assert.equal(pdfRes.status, 200);
    assert.equal(pdfRes.headers.get("content-type"), "application/pdf");
    const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
    assert(pdfBuf.subarray(0, 5).toString("utf8") === "%PDF-");
    assert(pdfBuf.length > 1500, "Expected non-trivial PDF content");
    console.log(`PASS [3] Quotation PDF generated (${pdfBuf.length} bytes)`);

    // 4. Reject invalid email, honeypot, and duplicate
    const badRes = await postBooking(
      {
        ...validBooking,
        customer: { ...validBooking.customer, email: "invalid-email" },
      },
      "203.0.113.21"
    );
    assert.equal(badRes.status, 422);

    const spamRes = await postBooking(
      { ...validBooking, website: "https://spam.invalid" },
      "203.0.113.22"
    );
    assert.equal(spamRes.status, 422);

    const dupRes = await postBooking(validBooking, "203.0.113.23");
    assert.equal(dupRes.status, 409);
    console.log("PASS [4] Invalid payload (422), honeypot (422), and duplicate (409) rejected");

    // 5. Rate limiting
    mockSupabase.state.forceRateLimit = true;
    const rateRes = await postBooking(
      {
        ...validBooking,
        customer: { ...validBooking.customer, email: "other@example.com" },
      },
      "203.0.113.24"
    );
    assert.equal(rateRes.status, 429);
    mockSupabase.state.forceRateLimit = false;
    console.log("PASS [5] Rate limiting enforced (429)");

    // 6. Client bundle secret check
    const staticDir = path.join(PROJECT_ROOT, ".next", "static");
    const files = collectFiles(staticDir).filter((f) => f.endsWith(".js"));
    for (const file of files) {
      const content = readFileSync(file, "utf8");
      assert(!content.includes(testServiceKey), `Secret leaked in ${file}`);
      assert(!content.includes(testSecret), `Secret leaked in ${file}`);
    }
    console.log("PASS [6] No secrets leaked in client bundles");
  } finally {
    await server.stop();
    await mockSupabase.close();
  }
}

await run();
