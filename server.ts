import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("vuln_tracker.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS microservices (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    language TEXT,
    type TEXT -- 'service', 'database', 'package'
  );

  CREATE TABLE IF NOT EXISTS vulnerabilities (
    id TEXT PRIMARY KEY,
    microservice_id TEXT NOT NULL,
    severity TEXT NOT NULL, -- 'low', 'medium', 'high', 'critical'
    description TEXT,
    status TEXT DEFAULT 'open', -- 'open', 'fixed', 'ignored'
    detected_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (microservice_id) REFERENCES microservices(id)
  );

  CREATE TABLE IF NOT EXISTS dependencies (
    id TEXT PRIMARY KEY,
    source_id TEXT NOT NULL,
    target_id TEXT NOT NULL,
    type TEXT, -- 'calls', 'uses_package', 'uses_db'
    FOREIGN KEY (source_id) REFERENCES microservices(id),
    FOREIGN KEY (target_id) REFERENCES microservices(id)
  );
`);

async function startServer() {
  const app = express();
  app.use(express.json());
  const PORT = 3000;

  // Seed data if empty
  const serviceCount = db.prepare("SELECT COUNT(*) as count FROM microservices").get() as { count: number };
  if (serviceCount.count === 0) {
    console.log("Database is empty. Waiting for ingestion...");
  }

  // API Routes
  app.get("/api/microservices", (req, res) => {
    const services = db.prepare("SELECT * FROM microservices").all();
    res.json(services);
  });

  app.get("/api/vulnerabilities", (req, res) => {
    const vulns = db.prepare(`
      SELECT v.*, m.name as microservice_name 
      FROM vulnerabilities v 
      JOIN microservices m ON v.microservice_id = m.id
      ORDER BY v.detected_at DESC
    `).all();
    res.json(vulns);
  });

  app.get("/api/dependencies", (req, res) => {
    const deps = db.prepare("SELECT * FROM dependencies").all();
    res.json(deps);
  });

  app.post("/api/vulnerabilities", (req, res) => {
    const { id, microservice_id, severity, description } = req.body;
    const insert = db.prepare("INSERT INTO vulnerabilities (id, microservice_id, severity, description) VALUES (?, ?, ?, ?)");
    insert.run(id || `v-${Date.now()}`, microservice_id, severity, description);
    res.json({ success: true });
  });

  // Ingest Trivy Report
  app.post("/api/ingest/trivy", (req, res) => {
    const { serviceId, serviceName, language, report } = req.body;

    if (!serviceId || !report) {
      return res.status(400).json({ error: "serviceId and report are required" });
    }

    // Ensure service exists
    const upsertService = db.prepare(`
      INSERT INTO microservices (id, name, language, type) 
      VALUES (?, ?, ?, 'service')
      ON CONFLICT(id) DO UPDATE SET name=excluded.name, language=excluded.language
    `);
    upsertService.run(serviceId, serviceName || serviceId, language || "Unknown");

    const insertVuln = db.prepare(`
      INSERT INTO vulnerabilities (id, microservice_id, severity, description, detected_at) 
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(id) DO NOTHING
    `);

    let count = 0;
    if (report.Results) {
      for (const result of report.Results) {
        if (result.Vulnerabilities) {
          for (const v of result.Vulnerabilities) {
            const severity = (v.Severity || "medium").toLowerCase();
            insertVuln.run(
              v.VulnerabilityID + "-" + serviceId,
              serviceId,
              severity,
              v.Title || v.Description || "No description",
              new Date().toISOString()
            );
            count++;
          }
        }
      }
    }

    res.json({ success: true, vulnerabilities_ingested: count });
  });

  // Ingest Dependencies
  app.post("/api/ingest/dependencies", (req, res) => {
    const { sourceId, sourceName, dependencies } = req.body;

    if (!sourceId || !dependencies) {
      return res.status(400).json({ error: "sourceId and dependencies are required" });
    }

    // Ensure source service exists
    const upsertSource = db.prepare(`
      INSERT INTO microservices (id, name, type) 
      VALUES (?, ?, 'service')
      ON CONFLICT(id) DO UPDATE SET name=excluded.name
    `);
    upsertSource.run(sourceId, sourceName || sourceId);

    const upsertTarget = db.prepare(`
      INSERT INTO microservices (id, name, type) 
      VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET name=excluded.name
    `);

    const insertDep = db.prepare(`
      INSERT INTO dependencies (id, source_id, target_id, type) 
      VALUES (?, ?, ?, ?)
      ON CONFLICT(id) DO NOTHING
    `);

    for (const dep of dependencies) {
      const targetId = dep.targetId;
      const targetType = dep.targetType || "package";
      
      // Ensure target exists
      upsertTarget.run(targetId, dep.targetName || targetId, targetType);

      // Create dependency
      insertDep.run(
        `${sourceId}-${targetId}`,
        sourceId,
        targetId,
        dep.type || "uses"
      );
    }

    res.json({ success: true, dependencies_ingested: dependencies.length });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
