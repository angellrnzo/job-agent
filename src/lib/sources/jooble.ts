import { detectWorkMode, stripHtml } from "../normalize";
import type { JobSourceAdapter, NormalizedJob } from "./types";

interface JoobleOffer {
  title: string;
  company: string;
  location: string;
  snippet: string;
  link: string;
  salary?: string;
  updated?: string;
}

interface JoobleResponse {
  offers?: JoobleOffer[];
}

function parseJoobleSalary(salary?: string): { min: number | null; max: number | null; currency: string | null } {
  if (!salary) return { min: null, max: null, currency: null };
  const match = salary.match(/([\d\.]+)\s*[-–]\s*([\d\.]+)\s*([A-Z]{3})/);
  if (match) {
    return { min: parseFloat(match[1]), max: parseFloat(match[2]), currency: match[3] };
  }
  const match2 = salary.match(/([\d\.]+)\s*([A-Z]{3})/);
  if (match2) {
    return { min: parseFloat(match2[1]), max: null, currency: match2[2] };
  }
  return { min: null, max: null, currency: null };
}

export class JoobleAdapter implements JobSourceAdapter {
  name = "jooble";

  private readonly apiKey: string;
  private readonly keywords: string[];
  private readonly location: string;

  constructor(apiKey: string, keywords: string[], location = "España") {
    this.apiKey = apiKey;
    this.keywords = keywords;
    this.location = location;
  }

  async fetchJobs(): Promise<NormalizedJob[]> {
    if (!this.apiKey) {
      console.warn("jooble: falta JOOBLE_KEY_ES, saltando");
      return [];
    }

    const out: NormalizedJob[] = [];

    for (const keyword of this.keywords) {
      const body = {
        keywords: keyword,
        location: this.location,
        page: "1",
      };

      const res = await fetch(`https://es.jooble.org/api/${this.apiKey}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30_000),
      });

      if (!res.ok) {
        if (res.status === 401) {
          console.error("jooble: 401 — revisa JOOBLE_KEY_ES");
        } else {
          console.error(`jooble ("${keyword}"): HTTP ${res.status}`);
        }
        continue;
      }

      const data = (await res.json()) as JoobleResponse;
      for (const o of data.offers ?? []) {
        const description = stripHtml(o.snippet ?? undefined);
        const salary = parseJoobleSalary(o.salary);
        const workMode = detectWorkMode(
          `${o.title ?? ""} ${o.location ?? ""} ${description ?? ""}`
        );

        out.push({
          title: o.title ?? "Sin título",
          company: o.company ?? "Empresa no indicada",
          location: o.location || null,
          workMode,
          jobType: "general",
          salaryMin: salary.min,
          salaryMax: salary.max,
          salaryCurrency: salary.currency,
          descriptionClean: description,
          applyUrl: o.link ?? null,
          source: this.name,
          publishedAt: o.updated ? new Date(o.updated) : null,
        });
      }
    }

    return out;
  }
}
