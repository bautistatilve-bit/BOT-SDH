console.log("BOT HOST SDH: INICIANDO CODIGO");
const http = require("node:http");

const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  REST,
  Routes,
  SlashCommandBuilder
} = require("discord.js");

const TOKEN = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;
const CHANNEL_ID = process.env.CHANNEL_ID;
const STAFF_ROLE_ID = process.env.STAFF_ROLE_ID;

if (!TOKEN || !CLIENT_ID || !GUILD_ID || !CHANNEL_ID || !STAFF_ROLE_ID) {
  throw new Error("Faltan variables de entorno en Render.");
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

// Registro temporal de solicitudes reclamadas
const claims = new Map();

const commands = [
  new SlashCommandBuilder()
    .setName("host")
    .setDescription("Crear una solicitud de BOT HOST SDH")
    .addStringOption(option =>
      option.setName("jugador")
        .setDescription("Nombre del jugador")
        .setRequired(true)
    )
    .addStringOption(option =>
      option.setName("sala")
        .setDescription("Nombre de la sala")
        .setRequired(true)
    )
    .addStringOption(option =>
      option.setName("motivo")
        .setDescription("Motivo de la solicitud")
        .setRequired(true)
    )
];

client.once("ready", async () => {
  console.log(`BOT HOST SDH conectado como ${client.user.tag}`);

  const rest = new REST({ version: "10" }).setToken(TOKEN);

  await rest.put(
    Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
    { body: commands.map(command => command.toJSON()) }
  );

  console.log("Comandos registrados correctamente.");
});

client.on("interactionCreate", async interaction => {
  try {
    if (interaction.isChatInputCommand() && interaction.commandName === "host") {
      const jugador = interaction.options.getString("jugador");
      const sala = interaction.options.getString("sala");
      const motivo = interaction.options.getString("motivo");

      const channel = await client.channels.fetch(CHANNEL_ID);

      if (!channel || !channel.isTextBased()) {
        return interaction.reply({
          content: "No se encontró el canal de solicitudes.",
          ephemeral: true
        });
      }

      const id = `${Date.now()}-${interaction.id}`;

      const embed = new EmbedBuilder()
        .setColor(0x5865F2)
        .setTitle("🏠 NUEVA SOLICITUD DE HOST")
        .addFields(
          { name: "Jugador", value: jugador },
          { name: "Sala", value: sala },
          { name: "Motivo", value: motivo },
          { name: "Estado", value: "🟢 Disponible" }
        )
        .setFooter({ text: `BOT HOST SDH | ID: ${id}` })
        .setTimestamp();

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`claim:${id}`)
          .setLabel("RECLAMAR")
          .setStyle(ButtonStyle.Success)
          .setEmoji("🙋")
      );

      await channel.send({
        content: "<@&" + STAFF_ROLE_ID + "> Nueva solicitud de host:",
        embeds: [embed],
        components: [row],
        allowedMentions: { roles: [STAFF_ROLE_ID] }
      });

      await interaction.reply({
        content: "✅ Tu solicitud fue enviada al STAFF.",
        ephemeral: true
      });
    }

    if (interaction.isButton() && interaction.customId.startsWith("claim:")) {
      const member = await interaction.guild.members.fetch(interaction.user.id);

      const isStaff =
        member.roles.cache.has(STAFF_ROLE_ID) ||
        member.permissions.has("Administrator");

      if (!isStaff) {
        return interaction.reply({
          content: "❌ No tenés permisos para reclamar solicitudes.",
          ephemeral: true
        });
      }

      const id = interaction.customId.slice(6);

      if (claims.has(id)) {
        return interaction.reply({
          content: "❌ Esta solicitud ya fue reclamada.",
          ephemeral: true
        });
      }

      claims.set(id, interaction.user.id);

      const embed = EmbedBuilder.from(interaction.message.embeds[0]);

      embed.setColor(0x2ECC71);
      embed.spliceFields(3, 1, {
        name: "Estado",
        value: `✅ Reclamado por ${interaction.user}`
      });

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`claimed:${id}`)
          .setLabel(`RECLAMADO POR ${interaction.user.username}`)
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(true)
      );

      await interaction.update({
        embeds: [embed],
        components: [row]
      });
    }
  } catch (error) {
    console.error(error);

    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({
        content: "Ocurrió un error al procesar la solicitud.",
        ephemeral: true
      }).catch(() => {});
    }
  }
});

// Endpoint básico para comprobar que el servicio está activo
const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("BOT HOST SDH funcionando");
});

server.listen(process.env.PORT || 3000, "0.0.0.0");

console.log("TOKEN PRESENTE:", Boolean(TOKEN));

client.on("debug", message => {
  console.log("[DISCORD DEBUG]", message);
});

client.on("error", error => {
  console.error("[DISCORD ERROR]", error);
});

client.on("shardError", error => {
  console.error("[SHARD ERROR]", error);
});

client.on("shardReady", () => {
  console.log("DISCORD GATEWAY CONECTADO");
});

client.on("shardDisconnect", event => {
  console.log("DISCORD DESCONECTADO:", event.code);
});

client.login(TOKEN).catch(error => {
  console.error("ERROR LOGIN:", error);
});
  .then(() => console.log("LOGIN COMPLETADO"))
  .catch(error => {
    console.error("ERROR AL CONECTAR CON DISCORD:", error);
  });
