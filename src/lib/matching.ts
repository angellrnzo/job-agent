/**
 * Motor de matching simple entre ofertas de empleo y perfiles de búsqueda.
 *
 * Calcula un match_score (0-100) contando cuántas keywords del perfil
 * aparecen en el título y la descripción de la oferta.
 *
 * Fuente de los perfiles: job_agent/cvs/CV-AngelLorenzo.html y
 * CV-TalmaiBetancourt.html (ver src/lib/search-profiles.ts).
 */

import type { NormalizedJob } from "./sources/types";
import type { SearchProfile } from "@/db/schema";
import { SEARCH_PROFILES, MATCH_THRESHOLD } from "./search-profiles";

export interface MatchResult {
	persona: "angel" | "talmai";
	jobType: string;
	matchScore: number;
	matchedKeywords: string[];
	meetsThreshold: boolean;
}

/**
 * Normaliza texto para comparación: minúsculas, sin acentos básicos, sin
 * puntuación excesiva.
 */
function normalize(text: string): string {
	return text
		.toLowerCase()
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "") // quitar tildes
		.replace(/[^a-z0-9\s]/g, " ") // quitar puntuación
		.replace(/\s+/g, " ")
		.trim();
}

/**
 * Cuenta cuántas keywords del perfil aparecen en el texto de la oferta.
 */
function countMatchedKeywords(
	keywords: string[],
	textNormalized: string
): { count: number; matched: string[] } {
	let count = 0;
	const matched: string[] = [];

	for (const kw of keywords) {
		const kwNorm = normalize(kw);
		if (!kwNorm) continue;
		// Buscar la keyword como palabra completa o dentro del texto
		if (textNormalized.includes(kwNorm)) {
			count += 1;
			matched.push(kw);
		}
	}

	return { count, matched };
}

/**
 * Calcula el match_score de un job contra un perfil de búsqueda.
 * score = (keywords encontradas / total keywords del perfil) * 100
 */
export function calculateMatch(
	job: NormalizedJob,
	profile: SearchProfile
): MatchResult {
	const textToSearch = normalize(
		`${job.title ?? ""} ${job.descriptionClean ?? ""} ${job.company ?? ""}`
	);

	const { count, matched } = countMatchedKeywords(
		profile.keywords,
		textToSearch
	);

	const totalKeywords = profile.keywords.length;
	const score = totalKeywords > 0 ? Math.round((count / totalKeywords) * 100) : 0;

	const persona = profile.name.startsWith("Angel")
		? "angel"
		: "talmai";
	const jobType = profile.jobTypes[0] ?? "general";

	return {
		persona,
		jobType,
		matchScore: score,
		matchedKeywords: matched,
		meetsThreshold: score >= MATCH_THRESHOLD,
	};
}

/**
 * Evalúa un job contra todos los perfiles activos y retorna los matches
 * que superan el umbral, ordenados por puntuación descendente.
 */
export function findMatches(
	job: NormalizedJob,
	profiles: SearchProfile[]
): MatchResult[] {
	const results: MatchResult[] = [];

	for (const profile of profiles) {
		const match = calculateMatch(job, profile);
		if (match.meetsThreshold) {
			results.push(match);
		}
	}

	return results.sort((a, b) => b.matchScore - a.matchScore);
}

/**
 * Devuelve el mejor match para un job (puntuación más alta), o undefined si
 * ninguno supera el umbral.
 */
export function findBestMatch(
	job: NormalizedJob,
	profiles: SearchProfile[]
): MatchResult | undefined {
	const matches = findMatches(job, profiles);
	return matches[0];
}
