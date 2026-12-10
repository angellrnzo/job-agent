import { detectWorkMode, stripHtml } from "../normalize";
import type { JobSourceAdapter, NormalizedJob } from "./types";

interface LeverPosting {
  text?: string;
  categories?: { team?: string; location?: string; commitment?: string };
  hostedUrl?: string;
  applyUrl?: string;
  createdAt?: number;
  descriptionPlain?: string;
  lists?: { text?: string }[];
}

export class LeverAdapter implements JobSourceAdapter {
  name = "lever";

  constructor(private readonly companies: string[]) {}

  async fetchJobs(): Promise<NormalizedJob[]> {
    const out: NormalizedJob[] = [];
    for (const company of this.companies) {
      const url = `https://api.lever.co/v0/postings/${encodeURIComponent(company)}?mode=json`;
      const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (!res.ok) {
        throw new Error(`lever ${company}: HTTP ${res.status}`);
      }
      const data = (await res.json()) as LeverPosting[];
      for (const p of data) {
        const location = p.categories?.location ?? null;
        const description = stripHtml(
          [p.descriptionPlain, ...(p.lists ?? []).map((l) => l.text ?? "")]
            .filter(Boolean)
            .join("\n"),
        );
        out.push({
          title: p.text ?? "Untitled",
          company,
          location,
          workMode: detectWorkMode(`${p.text ?? ""} ${location ?? ""}`),
          jobType: "general",
          salaryMin: null,
          salaryMax: null,
          salaryCurrency: null,
          descriptionClean: description,
          applyUrl: p.hostedUrl ?? p.applyUrl ?? null,
          source: this.name,
          publishedAt: p.createdAt ? new Date(p.createdAt) : null,
        });
      }
    }
    return out;
  }
}