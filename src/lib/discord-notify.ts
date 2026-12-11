/**
 * Notificaciones de Discord para job_agent.
 *
 * Envía avisos de nuevas ofertas de empleo a los canales del servidor
 * configurados en PLAN.md §8: un canal por job_type × persona y un canal
 * conjunto #matches.
 *
 * Requiere variables de entorno:
 *   DISCORD_BOT_TOKEN   — token del bot de NexusLib (en master_nexuslib/_local/)
 *   DISCORD_GUILD_ID    — ID del servidor job_agent (1579138564728295444)
 *
 * El bot debe estar invitado al servidor con permisos:
 *   Ver canales, Enviar mensajes, Insertar enlaces, Adjuntar archivos.
 */

const DISCORD_API = "https://discord.com/api/v10";

let channelCache: Map<string, string> | null = null;

function cacheKey(jobType: string, persona: string) {
	return `${jobType}:${persona}`;
}

/**
 * Mapeo job_type × persona → nombre de canal de Discord (sin #).
 * Coincide con la taxonomía definida en docs/PENDIENTES.md.
 */
const CHANNEL_MAP: Record<string, Record<string, string>> = {
	"bim-estructural": {
		angel: "match-angel-bim-estructural",
		talmai: "match-talmai-bim-estructural",
	},
	"gis-geomatica": {
		angel: "match-angel-gis-geomatica",
		talmai: "match-talmai-gis-geomatica",
	},
	"datos-ambientales": {
		angel: "match-angel-datos-ambientales",
		talmai: "match-talmai-datos-ambientales",
	},
};

const CANAL_CONJUNTO = "matches";

/**
 * Resuelve y cachea los channel IDs del guild consultando la API de Discord.
 * Se llama una vez y se reutiliza en el mismo proceso.
 */
async function resolveChannelIds(): Promise<Map<string, string>> {
	if (channelCache) return channelCache;

	const token = process.env.DISCORD_BOT_TOKEN;
	const guildId = process.env.DISCORD_GUILD_ID;

	if (!token || !guildId) {
		throw new Error(
			"Discord no configurado: falta DISCORD_BOT_TOKEN o DISCORD_GUILD_ID",
		);
	}

	const res = await fetch(`${DISCORD_API}/guilds/${guildId}/channels`, {
		headers: { Authorization: `Bot ${token}` },
	});

	if (!res.ok) {
		throw new Error(
			`Discord API error ${res.status}: ${await res.text()}`,
		);
	}

	const channels = await res.json();
	const map = new Map<string, string>();

	for (const ch of channels as Array<{ id: string; name: string }>) {
		map.set(ch.name, ch.id);
	}

	channelCache = map;
	return map;
}

async function getChannelId(name: string): Promise<string | null> {
	const map = await resolveChannelIds();
	return map.get(name) ?? null;
}

/**
 * Envía un mensaje de texto a un canal de Discord por su nombre.
 */
async function postToChannel(
	channelName: string,
	content: string,
): Promise<boolean> {
	const channelId = await getChannelId(channelName);
	if (!channelId) {
		console.warn(`Canal de Discord no encontrado: ${channelName}`);
		return false;
	}

	const token = process.env.DISCORD_BOT_TOKEN;
	if (!token) return false;

	try {
		const res = await fetch(`${DISCORD_API}/channels/${channelId}/messages`, {
			method: "POST",
			headers: {
				Authorization: `Bot ${token}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({ content }),
		});

		if (!res.ok) {
			console.error(
				`Discord send error ${res.status} en #${channelName}: ${await res.text()}`,
			);
			return false;
		}
		return true;
	} catch (err) {
		console.error(`Excepción enviando a #${channelName}:`, err);
		return false;
	}
}

/**
 * Notifica una nueva oferta de empleo con match a los canales de Discord.
 *
 * Envía al canal específico (job_type × persona) y al canal conjunto #matches.
 * Retorna un objeto con el resultado de cada envío.
 */
export async function notifyJobMatch({
	jobType,
	persona,
	matchScore,
	title,
	company,
	applyUrl,
}: {
	jobType: string;
	persona: "angel" | "talmai";
	matchScore: number;
	title: string;
	company: string;
	applyUrl: string;
}): Promise<{ specific: boolean; conjunto: boolean }> {
	const specificChannel = CHANNEL_MAP[jobType]?.[persona];
	const channels: string[] = [];
	if (specificChannel) channels.push(specificChannel);
	channels.push(CANAL_CONJUNTO);

	const content = `🔔 *Nueva oferta — match ${matchScore}%*\n**${title}** — ${company}\n${applyUrl}`;

	const results = await Promise.allSettled(
		channels.map((ch) => postToChannel(ch, content)),
	);

	let specific = false;
	let conjunto = false;

	for (let i = 0; i < results.length; i++) {
		const r = results[i];
		if (r.status === "fulfilled" && r.value) {
			if (i === 0 && specificChannel) specific = true;
			if (i === results.length - 1) conjunto = true;
		}
	}

	return { specific, conjunto };
}

/**
 * Limpia el caché de channel IDs (útil para tests o tras crear canales nuevos).
 */
export function resetChannelCache() {
	channelCache = null;
}
