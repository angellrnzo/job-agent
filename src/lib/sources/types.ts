export type WorkMode = "remote" | "hybrid" | "onsite" | "any" | "unknown";

export interface NormalizedJob {
  title: string;
  company: string;
  location: string | null;
  workMode: WorkMode;
  jobType: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  descriptionClean: string | null;
  applyUrl: string | null;
  source: string;
  publishedAt: Date | null;
}

export interface JobSourceAdapter {
  name: string;
  fetchJobs(): Promise<NormalizedJob[]>;
}

export interface SourceRunStats {
  source: string;
  fetched: number;
  inserted: number;
  duplicates: number;
  error: string | null;
}

export interface IngestResult {
  startedAt: Date;
  finishedAt: Date;
  sources: SourceRunStats[];
  totalInserted: number;
}