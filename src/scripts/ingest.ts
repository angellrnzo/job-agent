process.loadEnvFile(".env");

async function main() {
  const { runIngest } = await import("@/lib/ingest");
  const result = await runIngest();
  console.log(
    `\ningesta ${result.startedAt.toISOString()} -> ${result.finishedAt.toISOString()}`,
  );
  for (const s of result.sources) {
    console.log(
      `${s.source.padEnd(12)} fetched=${s.fetched} inserted=${s.inserted} duplicates=${s.duplicates}${s.error ? ` ERROR: ${s.error.split("\n")[0]}` : ""}`,
    );
  }
  console.log(`total insertadas: ${result.totalInserted}`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});