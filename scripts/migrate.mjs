import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { neon } from "@neondatabase/serverless";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl?.startsWith("postgres")) {
  console.error(
    "db:migrate needs a postgres DATABASE_URL; put it in .env.local (dev branch only).",
  );
  process.exit(1);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const migrationsDir = path.join(root, "db", "migrations");
const sql = neon(databaseUrl);

function splitStatements(source) {
  const statements = [];
  let current = "";
  let inString = false;

  for (const char of source) {
    if (char === "'") inString = !inString;
    if (char === ";" && !inString) {
      if (current.trim()) statements.push(current.trim());
      current = "";
      continue;
    }
    current += char;
  }
  if (current.trim()) statements.push(current.trim());
  return statements;
}

await sql`create table if not exists schema_migrations (
  version text primary key,
  applied_at timestamptz not null default now()
)`;

const appliedRows = await sql`select version from schema_migrations`;
const applied = new Set(appliedRows.map((row) => row.version));

const files = (await readdir(migrationsDir))
  .filter((name) => name.endsWith(".sql"))
  .sort();

if (files.length === 0) {
  console.log("No migrations found.");
}

for (const file of files) {
  if (applied.has(file)) {
    console.log(`skip  ${file}`);
    continue;
  }

  const source = await readFile(path.join(migrationsDir, file), "utf8");
  const statements = splitStatements(source);
  await sql.transaction(statements.map((text) => sql.query(text)));
  await sql`insert into schema_migrations (version) values (${file})`;
  console.log(`apply ${file} (${statements.length} statements)`);
}

console.log("Migrations up to date.");
