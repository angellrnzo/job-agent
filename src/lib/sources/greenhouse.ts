import { detectWorkMode, stripHtml } from "../normalize";
import type { JobSourceAdapter, NormalizedJob } from "./types";

interface GreenhouseJob {
  title: string;
  company_name?: string;
  location?: { name?: string };
  absolute_url?: string;
  updated_at?: string;
  first_published?: string;
  content?: string;
}

export class GreenhouseAdapter implements JobSourceAdapter {
  name = "greenhouse";

  constructor(private readonly boards: string[]) {}

  async fetchJobs(): Promise<NormalizedJob[]> {
    const out: NormalizedJob[] = [];
    for (const board of this.boards) {
      const url = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(board)}/jobs?content=true`;
      const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (!res.ok) {
        throw new Error(`greenhouse ${board}: HTTP ${res.status}`);
      }
      const data = (await res.json()) as { jobs?: GreenhouseJob[] };
      for (const j of data.jobs ?? []) {
        const company = j.company_name ?? board;
        const location = j.location?.name ?? null;
        const description = stripHtml(j.content);
        out.push({
          title: j.title,
          company,
          location,
          workMode: detectWorkMode(`${j.title} ${location ?? ""} ${description ?? ""}`),
          jobType: "general",
          salaryMin: null,
          salaryMax: null,
          salaryCurrency: null,
          descriptionClean: description,
          applyUrl: j.absolute_url ?? null,
          source: this.name,
          publishedAt: j.first_published ? new Date(j.first_published) : null,
        });
      }
    }
    return out;
  }
}