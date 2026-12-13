import { detectWorkMode, stripHtml } from "../normalize";
import type { JobSourceAdapter, NormalizedJob } from "./types";

interface HimalayasJob {
  title: string;
  company_name: string;
  location: string;
  url: string;
  description?: string;
  salary_min?: number | null;
  salary_max?: number | null;
  salary_currency?: string | null;
  publication_date?: string;
}

interface HimalayasResponse {
  jobs?: HimalayasJob[];
}

export class HimalayasAdapter implements JobSourceAdapter {
  name = "himalayas";

  private readonly apiKey: string;
  private readonly keywords: string[];

  constructor(apiKey: string, keywords: string[]) {
    this.apiKey = apiKey;
    this.keywords = keywords;
  }

  async fetchJobs(): Promise<NormalizedJob[]> {
    if (!this.apiKey) {
      console.warn("himalayas: falta HIMALAYAS_API_KEY, saltando");
      return [];
    }

    const out: NormalizedJob[] = [];

    for (const keyword of this.keywords) {
      const url = new URL("https://himalayas.app/jobs/api");
      url.searchParams.set("search", keyword);
      url.searchParams.set("remote", "true");

      const res = await fetch(url.toString(), {
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(30_000),
      });

      if (!res.ok) {
        if (res.status === 401) {
          console.error("himalayas: 401 — revisa HIMALAYAS_API_KEY");
        } else {
          console.error(`himalayas ("${keyword}"): HTTP ${res.status}`);
        }
        continue;
      }

      const data = (await res.json()) as HimalayasResponse;
      for (const j of data.jobs ?? []) {
        const description = stripHtml(j.description ?? undefined);
        const workMode = detectWorkMode(
          `${j.title ?? ""} ${j.location ?? ""} ${description ?? ""}`
        );

        out.push({
          title: j.title ?? "Sin título",
          company: j.company_name ?? "Empresa no indicada",
          location: j.location || null,
          workMode: workMode === "unknown" ? "remote" : workMode,
          jobType: "general",
          salaryMin: j.salary_min ?? null,
          salaryMax: j.salary_max ?? null,
          salaryCurrency: j.salary_currency ?? null,
          descriptionClean: description,
          applyUrl: j.url ?? null,
          source: this.name,
          publishedAt: j.publication_date ? new Date(j.publication_date) : null,
        });
      }
    }

    return out;
  }
}
