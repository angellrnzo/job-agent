// Forzar resolución IPv4 primero (GitHub Actions no tiene IPv6 confiable a Supabase)
import dns from "node:dns";
const _lookup = dns.lookup;
dns.lookup = (hostname: string, options: any, callback?: any) => {
  if (typeof options === "function") {
    callback = options;
    options = {};
  }
  options = { ...options, family: 4 };
  return _lookup(hostname, options, callback);
};

// Las variables de entorno se inyectan desde el entorno (local: .env vía scripts/*.ps1;
// CI: GitHub Actions secrets en .github/workflows/ingest.yml).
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