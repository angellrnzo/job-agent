/**
 * Perfiles de búsqueda extraídos de los CVs de Angel y Talmai.
 *
 * Cada perfil define:
 *   - keywords: términos que se buscan en título y descripción de la oferta
 *   - locations: ubicaciones aceptadas (remoto, Venezuela, LATAM)
 *   - workMode: preferencia de modalidad (ambos CVs indican Remoto)
 *   - jobTypes: taxonomía de Discord (bim-estructural, gis-geomatica, datos-ambientales)
 *
 * Fuente: job_agent/cvs/CV-AngelLorenzo.html y CV-TalmaiBetancourt.html
 */

import type { SearchProfile } from "@/db/schema";

export interface SearchProfileInput {
  name: string;
  persona: "angel" | "talmai";
  keywords: string[];
  locations: string[];
  workMode: "remote" | "hybrid" | "onsite" | "any";
  jobTypes: string[];
}

/**
 * Perfiles de búsqueda derivados directamente de los CVs.
 * Se insertan en la tabla search_profiles al ejecutar el seed o la ingesta.
 */
export const SEARCH_PROFILES: SearchProfileInput[] = [
	// =========================================================================
	// ANGEL LORENZO ROMERO
	// Ingeniero Civil · Modelador BIM Estructural · Data Manager GIS
	// =========================================================================
	{
		name: "Angel - BIM Estructural",
		persona: "angel",
		keywords: [
			"revit", "navisworks", "civil 3d", "bim", "estructural", "modelador",
			"lod", "clash", "interferencias", "4d", "5d", "cómputos", "computos",
			"acero", "concreto", "madera", "coordinación bim", "openbim",
			"buildingsmart", "estructuras híbridas", "refuerzo", "anclaje",
		],
		locations: ["remoto", "remote", "venezuela", "latam"],
		workMode: "remote",
		jobTypes: ["bim-estructural"],
	},
	{
		name: "Angel - GIS Geomática",
		persona: "angel",
		keywords: [
			"qgis", "arcgis", "google earth engine", "gee", "geoespacial", "SIG",
			"cartografía", "teledetección", "mde", "satelital", "python", "sig",
			"geomática", "imágenes satelitales", "análisis vectorial", "raster",
		],
		locations: ["remoto", "remote", "venezuela", "latam"],
		workMode: "remote",
		jobTypes: ["gis-geomatica"],
	},
	{
		name: "Angel - Datos Ambientales",
		persona: "angel",
		keywords: [
			"GEI", "IPCC", "CMNUCC", "UNFCCC", "BTR", "TCN", "transparencia",
			"datos ambientales", "QA/QC", "trazabilidad", "FAO", "PNUD",
			"inventario", "gases de efecto invernadero", "informe de transparencia",
			"bienal", "metadatos", "CRT",
		],
		locations: ["remoto", "remote", "venezuela", "latam"],
		workMode: "remote",
		jobTypes: ["datos-ambientales"],
	},

	// =========================================================================
	// TALMAI BETANCOURT LLOVERA
	// Ingeniera Civil · Modeladora BIM Estructural · GIS & Data Manager
	// buildingSMART certified
	// =========================================================================
	{
		name: "Talmai - BIM Estructural",
		persona: "talmai",
		keywords: [
			"revit", "navisworks", "civil 3d", "bim", "estructural", "modeladora",
			"paramétrico", "openbim", "buildingsmart", "coordinación", "clash",
			"interferencias", "3d", "4d", "arquitectura", "ingeniería estructural",
			"interoperabilidad", "nomenclatura",
		],
		locations: ["remoto", "remote", "venezuela", "latam"],
		workMode: "remote",
		jobTypes: ["bim-estructural"],
	},
	{
		name: "Talmai - GIS Geomática",
		persona: "talmai",
		keywords: [
			"qgis", "arcgis", "google earth engine", "gee", "geoespacial", "SIG",
			"cartografía", "teledetección", "Sentinel-2", "python", "GEE",
			"geomática", "imágenes satelitales", "modelo de terreno", "curvas de nivel",
		],
		locations: ["remoto", "remote", "venezuela", "latam"],
		workMode: "remote",
		jobTypes: ["gis-geomatica"],
	},
	{
		name: "Talmai - Datos Ambientales",
		persona: "talmai",
		keywords: [
			"GEI", "IPCC", "CMNUCC", "UNFCCC", "BTR", "TCN", "transparencia",
			"datos ambientales", "QA/QC", "trazabilidad", "FAO", "metadatos",
			"CRT", "inventario", "gases de efecto invernadero", "ciclo de vida",
			"información",
		],
		locations: ["remoto", "remote", "venezuela", "latam"],
		workMode: "remote",
		jobTypes: ["datos-ambientales"],
	},
];

/**
 * Umbral mínimo de puntuación para considerar un match y notificar por Discord.
 */
export const MATCH_THRESHOLD = 40;

/**
 * Convierte un SearchProfileInput en el formato de inserción de Drizzle.
 */
export function toSearchProfileInsert(input: SearchProfileInput): Omit<
	SearchProfile,
	"id" | "createdAt"
> {
	return {
		name: input.name,
		keywords: input.keywords,
		locations: input.locations,
		jobTypes: input.jobTypes,
		workMode: input.workMode,
		isActive: true,
		lastRunAt: null,
	};
}
