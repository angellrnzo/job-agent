import {
	IngestResult,
	JobSourceAdapter,
	NormalizedJob,
	SourceRunStats,
} from "./sources/types";
import { GreenhouseAdapter } from "./sources/greenhouse";
import { LeverAdapter } from "./sources/lever";
import { RemotiveAdapter } from "./sources/remotive";
import { ArbeitnowAdapter } from "./sources/arbeitnow";
import { JoobleAdapter } from "./sources/jooble";
import { HimalayasAdapter } from "./sources/himalayas";
import { JSearchAdapter } from "./sources/jsearch";
import {
	SEARCH_PROFILES,
	toSearchProfileInsert,
	MATCH_THRESHOLD,
} from "./search-profiles";
import { findMatches } from "./matching";
import { notifyJobMatch } from "./discord-notify";
import { fingerprint, normalizeText } from "./normalize";
import {
	ensureSearchProfile,
	getActiveSearchProfiles,
	insertJob,
	upsertJobPersonaMatch,
	updateSearchProfilesLastRun,
} from "../db/supabase";

function listEnv(name: string): string[] {
	return (process.env[name] ?? "")
		.split(",")
		.map((s) => s.trim())
		.filter(Boolean);
}

/**
 * Clasifica automáticamente el job_type de una oferta basado en qué perfil
 * de búsqueda tiene más keywords coincidentes con el título/descripción.
 * Devuelve el job_type del perfil ganador, o "general" si no hay coincidencia
 * significativa (menos de 1 keyword coincidente).
 */
function classifyJobType(job: NormalizedJob, profiles: any[]): string {
	const textToSearch = normalizeText(
		`${job.title ?? ""} ${job.descriptionClean ?? ""} ${job.company ?? ""}`
	);

	let bestProfile: any = null;
	let bestCount = 0;

	for (const profile of profiles) {
		const keywords = Array.isArray(profile.keywords)
			? profile.keywords
			: [];
		let count = 0;
		for (const kw of keywords) {
			if (textToSearch.includes(kw.toLowerCase())) {
				count++;
			}
		}
		if (count > bestCount) {
			bestCount = count;
			bestProfile = profile;
		}
	}

	// Solo asignar un job_type específico si hay al menos 1 keyword coincidente
	if (bestCount > 0 && bestProfile && Array.isArray(bestProfile.job_types) && bestProfile.job_types.length > 0) {
		return bestProfile.job_types[0];
	}

	return "general";
}

export function buildAdapters(): JobSourceAdapter[] {
	const adapters: JobSourceAdapter[] = [];
	const greenhouse = listEnv("GREENHOUSE_BOARDS");
	const lever = listEnv("LEVER_COMPANIES");
	if (greenhouse.length) adapters.push(new GreenhouseAdapter(greenhouse));
	if (lever.length) adapters.push(new LeverAdapter(lever));
	adapters.push(new RemotiveAdapter());
	adapters.push(new ArbeitnowAdapter());

	// Keywords de búsqueda para fuentes agregadoras (ES / LATAM / remoto)
	const defaultKeywords = [
		"BIM",
		"GIS",
		"modelador estructural",
		"geomática",
		"datos ambientales",
		"remote",
		"teletrabajo",
	];

	// Jooble ES
	const joobleKey = process.env.JOOBLE_KEY_ES;
	if (joobleKey) {
		adapters.push(new JoobleAdapter(joobleKey, defaultKeywords, "España"));
	}

	// Himalayas (remoto global)
	const himalayasKey = process.env.HIMALAYAS_API_KEY;
	if (himalayasKey) {
		adapters.push(new HimalayasAdapter(himalayasKey, defaultKeywords));
	}

	// JSearch (RapidAPI — Google Jobs, España)
	const jsearchKey = process.env.JSEARCH_API_KEY;
	if (jsearchKey) {
		adapters.push(new JSearchAdapter(jsearchKey, defaultKeywords));
	}

	// InfoJobs — pendiente de registro (app registration cerrado en InfoJobs)
	// Cuando se abra, agregar: import { InfoJobsAdapter } from "./sources/infojobs";
	// y descomentar el bloque abajo:
	/*
	const infojobsId = process.env.INFOJOBS_APP_ID;
	const infojobsSecret = process.env.INFOJOBS_APP_SECRET;
	if (infojobsId && infojobsSecret) {
		const keywords = listEnv("INFOJOBS_KEYWORDS") || defaultKeywords;
		const province = process.env.INFOJOBS_PROVINCE ?? undefined;
		adapters.push(new InfoJobsAdapter(infojobsId, infojobsSecret, keywords, province));
	}
	*/

	return adapters;
}

/**
 * Ejecuta la ingesta completa:
 * 1. Asegura search_profiles en BD (vía Supabase JS/REST)
 * 2. Para cada adaptador, fetchJobs + insert con deduplicación por fingerprint
 * 3. Para cada job NUEVO insertado, calcula match contra todos los perfiles
 * 4. Inserta/actualiza job_persona_match para los matches que superan el umbral
 * 5. Notifica por Discord los matches nuevos
 * 6. Actualiza last_run_at de los perfiles activos
 */
export async function runIngest(): Promise<IngestResult> {
	const startedAt = new Date();
	const sources: SourceRunStats[] = [];

	// 1. Asegurar perfiles de búsqueda (vía Supabase JS)
	for (const input of SEARCH_PROFILES) {
		await ensureSearchProfile(toSearchProfileInsert(input));
	}

	// Cargar perfiles activos para matching (vía Supabase JS)
	const activeProfiles = await getActiveSearchProfiles();

	for (const adapter of buildAdapters()) {
		const stats: SourceRunStats = {
			source: adapter.name,
			fetched: 0,
			inserted: 0,
			duplicates: 0,
			error: null,
		};
		try {
			const normalized = await adapter.fetchJobs();
			stats.fetched = normalized.length;

			for (const job of normalized) {
				const fp = fingerprint(
					job.company,
					job.title,
					job.location
				);

				const jobId = await insertJob({
					fingerprint: fp,
					title: job.title,
					company: job.company,
					location: job.location,
					work_mode: job.workMode,
					job_type: classifyJobType(job, activeProfiles),
					salary_min: job.salaryMin,
					salary_max: job.salaryMax,
					salary_currency: job.salaryCurrency,
					description_clean: job.descriptionClean,
					apply_url: job.applyUrl,
					source: job.source,
					published_at: job.publishedAt?.toISOString() ?? null,
				});

				// Solo procesar matching si el job es nuevo (no duplicado)
				if (jobId) {
					stats.inserted += 1;

					// 2. Calcular matches contra perfiles activos
					let matches: any[] = [];
					try {
						matches = findMatches(job, activeProfiles as any);
					} catch (err) {
						console.error(`Error calculando match para job ${jobId}:`, err);
					}

					for (const match of matches) {
						// 3. Upsert en job_persona_match
						try {
							await upsertJobPersonaMatch({
								jobId,
								persona: match.persona,
								matchScore: match.matchScore,
								agentNotes: `Match automático — keywords: ${match.matchedKeywords.join(", ")}`,
							});
						} catch (err) {
							console.error(`Error guardando match job ${jobId}:`, err);
						}

						// 4. Notificar por Discord si supera el umbral
						if (match.matchScore >= MATCH_THRESHOLD) {
							try {
								await notifyJobMatch({
									jobType: match.jobType,
									persona: match.persona,
									matchScore: match.matchScore,
									title: job.title ?? "",
									company: job.company ?? "",
									applyUrl: job.applyUrl ?? "",
								});
							} catch (err) {
								console.error(
									`Error notificando Discord para job ${jobId}:`,
									err
								);
							}
						}
					}
				} else {
					stats.duplicates += 1;
				}
			}
		} catch (err) {
			stats.error = err instanceof Error ? err.message : String(err);
		}
		sources.push(stats);
	}

	try {
		await updateSearchProfilesLastRun(startedAt);
	} catch {
		// Perfiles opcionales; no tumba la ingesta.
	}

	return {
		startedAt,
		finishedAt: new Date(),
		sources,
		totalInserted: sources.reduce((acc, s) => acc + s.inserted, 0),
	};
}
