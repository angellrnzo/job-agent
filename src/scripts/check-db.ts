import postgres from "postgres";

process.loadEnvFile(".env");

async function main() {
  const sql = postgres(process.env.DATABASE_URL ?? "", { prepare: false });
  try {
    const rows = await sql`select source, count(*)::int as n from jobs group by source order by source`;
    console.log("jobs por fuente:", rows);
    const profiles = await sql`select count(*)::int as n from search_profiles`;
    console.log("search_profiles:", profiles);
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error("ERROR:", err.message, err.cause?.errors?.map?.((e: Error) => e.message));
  process.exit(1);
});