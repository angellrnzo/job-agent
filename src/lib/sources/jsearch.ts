import { detectWorkMode, stripHtml } from "../normalize";
import type { JobSourceAdapter, NormalizedJob } from "./types";

interface JSearchItem {
  job_title: string;
  employer_name: string;
  job_city: string;
  job_country: string;
  job_description: string;
  job_apply_link: string;
  job_posted_at_datetime_utc: string;
  job_min_salary?: number | null;
  job_max_salary?: number | null;
  job_salary_currency?: string | null;
}

interface JSearchResponse {
  jobs?: JSearchItem[];
}

export class JSearchAdapter implements JobSourceAdapter {
  name = "jsearch";

  private readonly apiKey: string;
  private readonly queries: string[];

  constructor(apiKey: string, queries: string[]) {
    this.apiKey = apiKey;
    this.queries = queries;
  }

  async fetchJobs(): Promise<NormalizedJob[]> {
    if (!this.apiKey) {
      console.warn("jsearch: falta JSEARCH_API_KEY, saltando");
      return [];
    }

    const out: NormalizedJob[] = [];

    for (const query of this.queries) {
      const url = new URL("https://jsearch.p.rapidapi.com/search-v2");
      url.searchParams.set("query", query);
      url.searchParams.set("country", "es");
      url.searchParams.set("page", "1");
      url.searchParams.set("num_pages", "1");

      const res = await fetch(url.toString(), {
        headers: {
          "X-RapidAPI-Key": this.apiKey,
          "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(30_000),
      });

      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          console.error("jsearch: 401/403 — revisa JSEARCH_API_KEY");
        } else {
          console.error(`jsearch ("${query}"): HTTP ${res.status}`);
        }
        continue;
      }

      const data = (await res.json()) as JSearchResponse;
      for (const j of data.jobs ?? []) {
        const description = stripHtml(j.job_description ?? undefined);
        const workMode = detectWorkMode(
          `${j.job_title ?? ""} ${j.job_city ?? ""} ${j.job_country ?? ""} ${description ?? ""}`
        );

        out.push({
          title: j.job_title ?? "Sin título",
          company: j.employer_name ?? "Empresa no indicada",
          location: j.job_city
            ? `${j.job_city}, ${j.job_country}`
            : j.job_country || null,
          workMode,
          jobType: "general",
          salaryMin: j.job_min_salary ?? null,
          salaryMax: j.job_max_salary ?? null,
          salaryCurrency: j.job_salary_currency ?? null,
          descriptionClean: description,
          applyUrl: j.job_apply_link ?? null,
          source: this.name,
          publishedAt: j.job_posted_at_datetime_utc
            ? new Date(j.job_posted_at_datetime_utc)
            : null,
        });
      }
    }

    return out;
  }
}
