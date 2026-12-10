import { detectWorkMode, stripHtml } from "../normalize";
import type { JobSourceAdapter, NormalizedJob } from "./types";

interface ArbeitnowJob {
  title: string;
  company_name: string;
  location: string;
  remote: boolean;
  url: string;
  created_at: number;
  description: string;
}

export class ArbeitnowAdapter implements JobSourceAdapter {
  name = "arbeitnow";

  async fetchJobs(): Promise<NormalizedJob[]> {
    const res = await fetch("https://www.arbeitnow.com/api/job-board-api", {
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) {
      throw new Error(`arbeitnow: HTTP ${res.status}`);
    }
    const data = (await res.json()) as { data?: ArbeitnowJob[] };
    return (data.data ?? []).map((j) => ({
      title: j.title,
      company: j.company_name,
      location: j.location || null,
      workMode: j.remote ? ("remote" as const) : detectWorkMode(j.title),
      jobType: "general",
      salaryMin: null,
      salaryMax: null,
      salaryCurrency: null,
      descriptionClean: stripHtml(j.description),
      applyUrl: j.url,
      source: this.name,
      publishedAt: j.created_at ? new Date(j.created_at * 1000) : null,
    }));
  }
}