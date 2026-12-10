import { loadEngineDotEnv } from "@/lib/env";

/**
 * Sends a non-blocking Telegram alert when TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID(S) are configured.
 * Supports comma-separated chat IDs (e.g. "123456789,987654321") so one bot can alert multiple accounts.
 * Silently no-ops in local/unconfigured environments.
 */
export async function sendTelegramAlert(title: string, details: string[]): Promise<void> {
  try {
    const engineEnv = await loadEngineDotEnv();
    const token = (process.env.TELEGRAM_BOT_TOKEN || engineEnv.TELEGRAM_BOT_TOKEN)?.trim();
    const rawChatIds = (
      process.env.TELEGRAM_CHAT_IDS ||
      process.env.TELEGRAM_CHAT_ID ||
      engineEnv.TELEGRAM_CHAT_IDS ||
      engineEnv.TELEGRAM_CHAT_ID
    )?.trim();
    if (!token || !rawChatIds) return;

    const chatIds = Array.from(
      new Set(
        rawChatIds
          .split(",")
          .map((id) => id.trim())
          .filter(Boolean)
      )
    );
    if (chatIds.length === 0) return;

    const text = [`*Lead Forge — ${title}*`, ...details].join("\n");
    await Promise.allSettled(
      chatIds.map((chatId) =>
        fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text,
            parse_mode: "Markdown",
            disable_web_page_preview: true,
          }),
          cache: "no-store",
        })
      )
    );
  } catch {
    // Alerts must never break primary request flows
  }
}
