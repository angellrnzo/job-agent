import { createClient, SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL ?? "";
const supabaseServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

let _client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (!_client) {
    _client = createClient(supabaseUrl, supabaseServiceRole, {
      auth: { persistSession: false },
      global: { headers: { "x-application-name": "job_agent_ingest" } },
    });
  }
  return _client;
}

/**
 * Devuelve el id de un search_profile por nombre, o null si no existe.
 */
export async function getSearchProfileId(name: string): Promise<string | null> {
  const sb = getSupabaseClient();
  const { data, error } = await sb
    .from("search_profiles")
    .select("id")
    .eq("name", name)
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error(`supabase getSearchProfileId(${name}): ${error.message}`);
    return null;
  }
  return data?.id ?? null;
}

/**
 * Inserta un search_profile si no existe y devuelve su id.
 */
export async function ensureSearchProfile(input: {
  name: string;
  keywords: string[];
  locations: string[];
  workMode: string;
  jobTypes: string[];
}): Promise<string> {
  const sb = getSupabaseClient();

  const existing = await getSearchProfileId(input.name);
  if (existing) return existing;

  const { data, error } = await sb
    .from("search_profiles")
    .insert({
      name: input.name,
      keywords: input.keywords,
      locations: input.locations,
      work_mode: input.workMode,
      job_types: input.jobTypes,
      is_active: true,
    })
    .select("id")
    .single();

  if (error) {
    console.error(`supabase ensureSearchProfile(${input.name}): ${error.message}`);
    throw error;
  }
  return data.id;
}

/**
 * Devuelve todos los search_profiles activos.
 */
export async function getActiveSearchProfiles(): Promise<
  Array<{
    id: string;
    name: string;
    keywords: string[];
    locations: string[];
    work_mode: string;
    jobTypes: string[];
  }>
> {
  const sb = getSupabaseClient();
  const { data, error } = await sb
    .from("search_profiles")
    .select("id, name, keywords, locations, work_mode, job_types")
    .eq("is_active", true);

  if (error) {
    console.error(`supabase getActiveSearchProfiles: ${error.message}`);
    return [];
  }
  return (data ?? []).map((row: any) => {
    // PostgreSQL devuelve arrays como strings JSON vía REST API de Supabase
    const parseArray = (val: any): string[] => {
      if (Array.isArray(val)) return val;
      if (typeof val === 'string') {
        try {
          return JSON.parse(val);
        } catch {
          return [];
        }
      }
      return [];
    };

    return {
      id: row.id,
      name: row.name,
      keywords: parseArray(row.keywords),
      locations: parseArray(row.locations),
      work_mode: row.work_mode,
      jobTypes: parseArray(row.job_types),
    };
  });
}

/**
 * Inserta un job con deduplicación por fingerprint. Devuelve el id si se insertó, null si ya existía.
 * Usa select primero para verificar existencia, luego insert solo si no existe.
 */
export async function insertJob(job: {
  fingerprint: string;
  title: string;
  company: string;
  location: string | null;
  work_mode: string;
  job_type: string;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
  description_clean: string | null;
  apply_url: string | null;
  source: string;
  published_at: string | null;
}): Promise<string | null> {
  const sb = getSupabaseClient();

  // 1. Verificar si ya existe este fingerprint
  const { data: existing } = await sb
    .from("jobs")
    .select("id")
    .eq("fingerprint", job.fingerprint)
    .limit(1);

  if (Array.isArray(existing) && existing.length > 0) {
    return null; // duplicado, no insertar
  }

  // 2. Insertar nuevo job
  const { data, error } = await sb
    .from("jobs")
    .insert({
      fingerprint: job.fingerprint,
      title: job.title,
      company: job.company,
      location: job.location,
      work_mode: job.work_mode,
      job_type: job.job_type,
      salary_min: job.salary_min,
      salary_max: job.salary_max,
      salary_currency: job.salary_currency,
      description_clean: job.description_clean,
      apply_url: job.apply_url,
      source: job.source,
      published_at: job.published_at,
    })
    .select("id")
    .single();

  if (error) {
    console.error(`supabase insertJob(${job.fingerprint}): ${error.message}`);
    return null;
  }
  return data?.id ?? null;
}

/**
 * Upsert de job_persona_match.
 * Nota: La tabla job_persona_match NO tiene columna 'id', por lo que no se
 * puede usar .select("id") ni .upsert() con onConflict directamente.
 * Se usa select por (job_id, persona) para detectar existencia, luego insert/update.
 */
export async function upsertJobPersonaMatch({
  jobId,
  persona,
  matchScore,
  agentNotes,
}: {
  jobId: string;
  persona: string;
  matchScore: number;
  agentNotes: string;
}): Promise<void> {
  const sb = getSupabaseClient();

  // Verificar si ya existe esta combinación (sin usar columna 'id' que no existe)
  const { data: existing } = await sb
    .from("job_persona_match")
    .select("job_id, persona")
    .eq("job_id", jobId)
    .eq("persona", persona)
    .limit(1);

  if (Array.isArray(existing) && existing.length > 0) {
    // Actualizar existente
    const { error } = await sb
      .from("job_persona_match")
      .update({
        match_score: matchScore,
        agent_notes: agentNotes,
        updated_at: new Date().toISOString(),
      })
      .eq("job_id", jobId)
      .eq("persona", persona);

    if (error) {
      console.error(`supabase upsertJobPersonaMatch update(${jobId},${persona}): ${error.message}`);
    }
    return;
  }

  // Insertar nuevo
  const { error } = await sb
    .from("job_persona_match")
    .insert({
      job_id: jobId,
      persona,
      match_score: matchScore,
      agent_notes: agentNotes,
    });

  if (error) {
    console.error(`supabase upsertJobPersonaMatch insert(${jobId},${persona}): ${error.message}`);
  }
}

/**
 * Actualiza last_run_at de todos los search_profiles activos.
 */
export async function updateSearchProfilesLastRun(startedAt: Date): Promise<void> {
  const sb = getSupabaseClient();
  const { error } = await sb
    .from("search_profiles")
    .update({ last_run_at: startedAt.toISOString() })
    .eq("is_active", true);

  if (error) {
    console.error(`supabase updateSearchProfilesLastRun: ${error.message}`);
  }
}
