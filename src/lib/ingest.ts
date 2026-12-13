import { eq } from "drizzle-orm";
import { db } from "@/db";
import { jobs, searchProfiles, jobPersonaMatch } from "@/db/schema";
import { fingerprint } from "./normalize";
import type {
	IngestResult,
	JobSourceAdapter,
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

function listEnv(name: string): string[] {
	return (process.env[name] ?? "")
		.split(",")
		.map((s) => s.trim())
		.filter(Boolean);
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
 * Asegura que los search_profiles definidos en SEARCH_PROFILES existan en la
 * base de datos. Los inserta si no están (por nombre).
 */
async function ensureSearchProfiles(): Promise<void> {
	for (const input of SEARCH_PROFILES) {
		const existing = await db
			.select({ id: searchProfiles.id })
			.from(searchProfiles)
			.where(eq(searchProfiles.name, input.name))
			.limit(1);

		if (existing.length === 0) {
			await db.insert(searchProfiles).values(toSearchProfileInsert(input));
		}
	}
}

/**
 * Ejecuta la ingesta completa:
 * 1. Asegura search_profiles en BD
 * 2. Para cada adaptador, fetchJobs + insert con deduplicación por fingerprint
 * 3. Para cada job NUEVO insertado, calcula match contra todos los perfiles
 * 4. Inserta/actualiza job_persona_match para los matches que superan el umbral
 * 5. Notifica por Discord los matches nuevos
 */
export async function runIngest(): Promise<IngestResult> {
	const startedAt = new Date();
	const sources: SourceRunStats[] = [];

	// 1. Asegurar perfiles de búsqueda
	await ensureSearchProfiles();

	// Cargar perfiles activos para matching
	const activeProfiles = await db
		.select()
		.from(searchProfiles)
		.where(eq(searchProfiles.isActive, true));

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
				const inserted = await db
					.insert(jobs)
					.values({
						fingerprint: fp,
						title: job.title,
						company: job.company,
						location: job.location,
						workMode: job.workMode,
						jobType: job.jobType,
						salaryMin: job.salaryMin,
						salaryMax: job.salaryMax,
						salaryCurrency: job.salaryCurrency,
						descriptionClean: job.descriptionClean,
						applyUrl: job.applyUrl,
						source: job.source,
						publishedAt: job.publishedAt,
					})
					.onConflictDoNothing({ target: jobs.fingerprint })
					.returning({ id: jobs.id });

				// Solo procesar matching si el job es nuevo (no duplicado)
				if (inserted.length > 0) {
					stats.inserted += 1;
					const jobId = inserted[0].id;

					// 2. Calcular matches contra perfiles activos
					const matches = findMatches(job, activeProfiles);

					for (const match of matches) {
						// 3. Upsert en job_persona_match
						await db
							.insert(jobPersonaMatch)
							.values({
								jobId,
								persona: match.persona,
								matchScore: match.matchScore,
								agentNotes: `Match automático — keywords: ${match.matchedKeywords.join(", ")}`,
							})
							.onConflictDoUpdate({
								target: [jobPersonaMatch.jobId, jobPersonaMatch.persona],
								set: {
									matchScore: match.matchScore,
									agentNotes: `Match automático — keywords: ${match.matchedKeywords.join(", ")}`,
									updatedAt: new Date(),
								},
							});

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
		await db
			.update(searchProfiles)
			.set({ lastRunAt: startedAt })
			.where(eq(searchProfiles.isActive, true));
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
