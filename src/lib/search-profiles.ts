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
			"revit", "navisworks", "civil 3d", "bim", "estructural", "structural", "modelador", "modeler",
			"lod", "clash", "clash detection", "interferencias", "4d", "5d", "cómputos", "computos", "quantities",
			"acero", "steel", "concreto", "concrete", "madera", "timber", "coordinación bim", "bim coordination", "openbim",
			"buildingsmart", "estructuras híbridas", "hybrid structures", "refuerzo", "reinforcement", "anclaje", "anchorage",
			"ingeniería estructural", "structural engineering", "beam", "columna", "column", "losa", "slab", "cimentación", "foundation",
		],
		locations: ["remoto", "remote", "venezuela", "latam", "españa", "spain"],
		workMode: "remote",
		jobTypes: ["bim-estructural"],
	},
	{
		name: "Angel - GIS Geomática",
		persona: "angel",
		keywords: [
			"qgis", "arcgis", "google earth engine", "gee", "geoespacial", "geomatics", "SIG",
			"cartografía", "cartography", "teledetección", "remote sensing", "mde", "dem", "satelital", "satellite", "python", "sig",
			"geomática", "imágenes satelitales", "satellite imagery", "análisis vectorial", "vector analysis", "raster",
			"gps", "lidar", "spatial analysis", "análisis espacial", "mapbox", "postgis", "geodjango",
		],
		locations: ["remoto", "remote", "venezuela", "latam", "españa", "spain"],
		workMode: "remote",
		jobTypes: ["gis-geomatica"],
	},
	{
		name: "Angel - Datos Ambientales",
		persona: "angel",
		keywords: [
			"GEI", "GHG", "IPCC", "CMNUCC", "UNFCCC", "BTR", "TCN", "transparencia",
			"datos ambientales", "environmental data", "QA/QC", "trazabilidad", "traceability", "FAO", "PNUD", "UNDP",
			"inventario", "inventory", "gases de efecto invernadero", "greenhouse gases", "informe de transparencia", "transparency report",
			"bienal", "biennial", "metadatos", "metadata", "CRT", "cambio climático", "climate change", "carbono", "carbon", "sostenibilidad", "sustainability",
			"eia", "evaluación de impacto ambiental", "environmental impact assessment",
		],
		locations: ["remoto", "remote", "venezuela", "latam", "españa", "spain"],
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
			"revit", "navisworks", "civil 3d", "bim", "estructural", "structural", "modeladora", "modeler",
			"paramétrico", "parametric", "openbim", "buildingsmart", "coordinación", "bim coordination", "clash", "clash detection",
			"interferencias", "3d", "4d", "arquitectura", "architecture", "ingeniería estructural", "structural engineering",
			"interoperabilidad", "interoperability", "nomenclatura", "naming convention",
		],
		locations: ["remoto", "remote", "venezuela", "latam", "españa", "spain"],
		workMode: "remote",
		jobTypes: ["bim-estructural"],
	},
	{
		name: "Talmai - GIS Geomática",
		persona: "talmai",
		keywords: [
			"qgis", "arcgis", "google earth engine", "gee", "geoespacial", "geomatics", "SIG",
			"cartografía", "cartography", "teledetección", "remote sensing", "Sentinel-2", "python", "GEE",
			"geomática", "imágenes satelitales", "satellite imagery", "modelo de terreno", "dem", "curvas de nivel", "contour lines",
			"gps", "lidar", "spatial analysis", "análisis espacial", "mapbox", "postgis", "geodjango",
		],
		locations: ["remoto", "remote", "venezuela", "latam", "españa", "spain"],
		workMode: "remote",
		jobTypes: ["gis-geomatica"],
	},
	{
		name: "Talmai - Datos Ambientales",
		persona: "talmai",
		keywords: [
			"GEI", "GHG", "IPCC", "CMNUCC", "UNFCCC", "BTR", "TCN", "transparencia",
			"datos ambientales", "environmental data", "QA/QC", "trazabilidad", "traceability", "FAO", "PNUD", "UNDP",
			"inventario", "inventory", "gases de efecto invernadero", "greenhouse gases", "ciclo de vida", "life cycle", "lca",
			"información", "information", "metadatos", "metadata", "CRT", "cambio climático", "climate change", "carbono", "carbon", "sostenibilidad", "sustainability",
			"eia", "evaluación de impacto ambiental", "environmental impact assessment",
		],
		locations: ["remoto", "remote", "venezuela", "latam", "españa", "spain"],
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
export function toSearchProfileInsert(input: SearchProfileInput) {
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
