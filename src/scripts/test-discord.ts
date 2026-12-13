import { createClient, SupabaseClient } from "@supabase/supabase-js";

const DISCORD_API = "https://discord.com/api/v10";

async function main() {
  const token = process.env.DISCORD_BOT_TOKEN;
  const guildId = process.env.DISCORD_GUILD_ID;

  console.log("=== DISCORD TEST ===");
  console.log("Token presente:", !!token);
  console.log("Guild ID:", guildId);

  if (!token || !guildId) {
    console.error("FALTA DISCORD_BOT_TOKEN o DISCORD_GUILD_ID");
    process.exit(1);
  }

  // 1. Listar canales del servidor
  console.log("\n--- Listando canales del servidor ---");
  try {
    const res = await fetch(`${DISCORD_API}/guilds/${guildId}/channels`, {
      headers: { Authorization: `Bot ${token}` },
    });

    if (!res.ok) {
      const text = await res.text();
      console.error(`Error obteniendo canales: ${res.status} ${text}`);
      process.exit(1);
    }

    const channels = await res.json();
    console.log(`Se encontraron ${channels.length} canales:`);
    for (const ch of channels as Array<{ id: string; name: string; type: number }>) {
      const typeName = ch.type === 0 ? "texto" : ch.type === 2 ? "voz" : ch.type === 4 ? "categoría" : "otro";
      console.log(`  - #${ch.name} (id: ${ch.id}, tipo: ${typeName})`);
    }

    // 2. Buscar canal #matches
    const matchesChannel = (channels as Array<{ id: string; name: string }>).find(c => c.name === "matches");
    if (!matchesChannel) {
      console.error("\n❌ No se encontró el canal #matches");
      console.log("Canales con 'match' en el nombre:");
      (channels as Array<{ id: string; name: string }>)
        .filter(c => c.name && c.name.toLowerCase().includes("match"))
        .forEach(c => console.log(`  - #${c.name}`));
      process.exit(1);
    }

    console.log(`\n✅ Canal #matches encontrado: id=${matchesChannel.id}`);

    // 3. Enviar mensaje de prueba
    console.log("\n--- Enviando mensaje de prueba ---");
    const msgRes = await fetch(`${DISCORD_API}/channels/${matchesChannel.id}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bot ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        content: "🔔 **Prueba de conexión — job_agent**\nEl bot de notificaciones de ofertas de empleo está funcionando correctamente en GitHub Actions.",
      }),
    });

    if (!msgRes.ok) {
      const text = await msgRes.text();
      console.error(`Error enviando mensaje: ${msgRes.status} ${text}`);
      process.exit(1);
    }

    const sent = await msgRes.json();
    console.log(`✅ Mensaje enviado correctamente (id: ${sent.id})`);
    console.log("\n=== DISCORD TEST COMPLETADO ===");
    process.exit(0);
  } catch (err) {
    console.error("Excepción:", err);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Error fatal:", err);
  process.exit(1);
});
