import { detectWorkMode, stripHtml } from "../normalize";
import type { JobSourceAdapter, NormalizedJob } from "./types";

interface JoobleOffer {
  id: string;
  title: string;
  company: string;
  location: string;
  snippet: string;
  link: string;
  salary?: string;
  type?: string;
  updated?: string;
  source?: string;
}

interface JoobleResponse {
  jobs?: JoobleOffer[];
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
    const url = `https://jooble.org/api/${this.apiKey}`;

    for (const keyword of this.keywords) {
      const body = {
        keywords: keyword,
        location: this.location,
        radius: "50",
        page: "1",
        companysearch: "false",
      };

      let lastError: string | null = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const res = await fetch(url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(30_000),
          });

          if (res.status === 429) {
            lastError = `jooble rate limited (429) on attempt ${attempt + 1}`;
            await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
            continue;
          }

          if (!res.ok) {
            if (res.status === 401 || res.status === 403) {
              console.error(
                "jooble: 401/403 — revisa JOOBLE_KEY_ES. La clave puede estar caducada o Jooble puede estar bloqueando peticiones desde GitHub Actions.",
              );
            } else {
              console.error(`jooble ("${keyword}"): HTTP ${res.status}`);
            }
            lastError = `jooble ("${keyword}"): HTTP ${res.status}`;
            break;
          }

          const data = (await res.json()) as JoobleResponse;
          for (const o of data.jobs ?? []) {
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
              jobType: o.type ?? "general",
              salaryMin: salary.min,
              salaryMax: salary.max,
              salaryCurrency: salary.currency,
              descriptionClean: description,
              applyUrl: o.link ?? null,
              source: this.name,
              publishedAt: o.updated ? new Date(o.updated) : null,
            });
          }
          break; // éxito, salir del reintentos
        } catch (err) {
          lastError = `jooble network error: ${err}`;
          await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
        }
      }

      if (lastError && !out.length) {
        console.error(lastError);
      }
    }

    return out;
  }
}
