import { eq } from "drizzle-orm";
import { db } from "@/db";
import { jobs, searchProfiles } from "@/db/schema";
import { fingerprint } from "./normalize";
import type { IngestResult, JobSourceAdapter, SourceRunStats } from "./sources/types";
import { GreenhouseAdapter } from "./sources/greenhouse";
import { LeverAdapter } from "./sources/lever";
import { RemotiveAdapter } from "./sources/remotive";
import { ArbeitnowAdapter } from "./sources/arbeitnow";

function listEnv(name: string): string[] {
  return (process.env[name] ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function buildAdapters(): JobSourceAdapter[] {
  const adapters: JobSourceAdapter[] = [];
  const greenhouse = listEnv("GREENHOUSE_BOARDS");
  const lever = listEnv("LEVER_COMPANIES");
  if (greenhouse.length) adapters.push(new GreenhouseAdapter(greenhouse));
  if (lever.length) adapters.push(new LeverAdapter(lever));
  adapters.push(new RemotiveAdapter());
  adapters.push(new ArbeitnowAdapter());
  return adapters;
}

export async function runIngest(): Promise<IngestResult> {
  const startedAt = new Date();
  const sources: SourceRunStats[] = [];

  for (const adapter of buildAdapters()) {
    const stats: SourceRunStats = {
      source: adapter.name,
      fetched: 0,
      inserted: 0,
      duplicates: 0,
      error: null,
    };
    try {
      const normalized = await adapter.fetchJobs();
      stats.fetched = normalized.length;
      for (const job of normalized) {
        const fp = fingerprint(job.company, job.title, job.location);
        const inserted = await db
          .insert(jobs)
          .values({
            fingerprint: fp,
            title: job.title,
            company: job.company,
            location: job.location,
            workMode: job.workMode,
            jobType: job.jobType,
            salaryMin: job.salaryMin,
            salaryMax: job.salaryMax,
            salaryCurrency: job.salaryCurrency,
            descriptionClean: job.descriptionClean,
            applyUrl: job.applyUrl,
            source: job.source,
            publishedAt: job.publishedAt,
          })
          .onConflictDoNothing({ target: jobs.fingerprint })
          .returning({ id: jobs.id });
        if (inserted.length) stats.inserted += 1;
        else stats.duplicates += 1;
      }
    } catch (err) {
      stats.error = err instanceof Error ? err.message : String(err);
    }
    sources.push(stats);
  }

  try {
    await db
      .update(searchProfiles)
      .set({ lastRunAt: startedAt })
      .where(eq(searchProfiles.isActive, true));
  } catch {
    // Perfiles opcionales; no tumba la ingesta.
  }

  return {
    startedAt,
    finishedAt: new Date(),
    sources,
    totalInserted: sources.reduce((acc, s) => acc + s.inserted, 0),
  };
}