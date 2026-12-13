import { notifyJobMatch } from "../lib/discord-notify";

async function main() {
  console.log("Enviando mensaje de prueba a Discord...");

  const resultado = await notifyJobMatch({
    jobType: "bim-estructural",
    persona: "angel",
    matchScore: 85,
    title: "Prueba de conexión — Modelador BIM Estructural",
    company: "Empresa de prueba (job_agent)",
    applyUrl: "https://github.com/angellrnzo/job-agent/actions",
  });

  console.log("Resultado:", resultado);

  if (resultado.specific || resultado.conjunto) {
    console.log("✅ Mensaje de prueba enviado correctamente a Discord");
    process.exit(0);
  } else {
    console.error("❌ No se pudo enviar el mensaje a Discord");
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
