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
        const description = stripHtml(o.snippet);
        const workMode = detectWorkMode(
          `${o.title} ${o.location} ${description ?? ""}`
        );

        out.push({
          title: o.title,
          company: o.company,
          location: o.location || null,
          workMode,
          jobType: "general",
          salaryMin: null,
          salaryMax: null,
          salaryCurrency: null,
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
