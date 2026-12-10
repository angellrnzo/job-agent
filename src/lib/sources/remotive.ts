import { detectWorkMode, stripHtml } from "../normalize";
import type { JobSourceAdapter, NormalizedJob } from "./types";

interface RemotiveJob {
  title: string;
  company_name: string;
  candidate_required_location?: string;
  url: string;
  publication_date?: string;
  description?: string;
  salary_from?: number | null;
  salary_to?: number | null;
  salary_currency?: string | null;
}

export class RemotiveAdapter implements JobSourceAdapter {
  name = "remotive";

  async fetchJobs(): Promise<NormalizedJob[]> {
    const res = await fetch("https://remotive.com/api/remote-jobs?limit=500", {
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) {
      throw new Error(`remotive: HTTP ${res.status}`);
    }
    const data = (await res.json()) as { jobs?: RemotiveJob[] };
    return (data.jobs ?? []).map((j) => ({
      title: j.title,
      company: j.company_name,
      location: j.candidate_required_location ?? null,
      workMode: "remote" as const,
      jobType: "general",
      salaryMin: j.salary_from ?? null,
      salaryMax: j.salary_to ?? null,
      salaryCurrency: j.salary_currency ?? null,
      descriptionClean: stripHtml(j.description),
      applyUrl: j.url,
      source: this.name,
      publishedAt: j.publication_date ? new Date(j.publication_date) : null,
    }));
  }
}