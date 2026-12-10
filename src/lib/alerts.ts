import { logAuditEvent } from "@/lib/audit";
import { loadEngineDotEnv } from "@/lib/env";

export type AlertSeverity = "info" | "warn" | "error";

export interface TelegramAlertOptions {
  title: string;
  severity?: AlertSeverity;
  fields?: Record<string, string | number | boolean | null | undefined>;
  details?: string[];
  actionPath?: string;
}

const SEVERITY_BADGE: Record<AlertSeverity, string> = {
  info: "🟢",
  warn: "🟡",
  error: "🔴",
};

export function escapeTelegramHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function formatTelegramAlertHtml(opts: TelegramAlertOptions): string {
  const severity = opts.severity ?? "info";
  const badge = SEVERITY_BADGE[severity];
  const envLabel = process.env.VERCEL ? "PROD" : "LOCAL";
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://lead-forge.charan-cvs.dev").replace(/\/$/, "");
  const timeIst = new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  const lines: string[] = [
    `${badge} <b>Lead Forge · ${escapeTelegramHtml(opts.title)}</b> <code>[${envLabel}]</code>`,
    "",
  ];

  if (opts.fields) {
    for (const [label, val] of Object.entries(opts.fields)) {
      if (val === undefined || val === null || val === "") continue;
      lines.push(`• <b>${escapeTelegramHtml(label)}:</b> <code>${escapeTelegramHtml(val)}</code>`);
    }
  }

  if (opts.details && opts.details.length > 0) {
    for (const item of opts.details) {
      if (!item) continue;
      lines.push(`• ${escapeTelegramHtml(item)}`);
    }
  }

  lines.push("");
  lines.push(`🕒 <i>${escapeTelegramHtml(timeIst)} IST</i>`);

  if (opts.actionPath) {
    const path = opts.actionPath.startsWith("/") ? opts.actionPath : `/${opts.actionPath}`;
    lines.push(`🔗 <a href="${escapeTelegramHtml(`${baseUrl}${path}`)}">Open in Lead Forge</a>`);
  }

  const full = lines.join("\n");
  return full.length > 3800 ? `${full.slice(0, 3790)}\n…(truncated)` : full;
}

/**
 * Sends a non-blocking HTML-formatted Telegram alert to all configured chat IDs.
 * Supports comma-separated TELEGRAM_CHAT_ID / TELEGRAM_CHAT_IDS.
 * Never throws or blocks primary API responses.
 */
export async function sendTelegramAlert(
  titleOrOpts: string | TelegramAlertOptions,
  details?: string[]
): Promise<void> {
  try {
    const opts: TelegramAlertOptions =
      typeof titleOrOpts === "string" ? { title: titleOrOpts, details } : titleOrOpts;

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

    const html = formatTelegramAlertHtml(opts);
    const results = await Promise.allSettled(
      chatIds.map(async (chatId) => {
        const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: html,
            parse_mode: "HTML",
            disable_web_page_preview: true,
          }),
          signal: AbortSignal.timeout(5000),
          cache: "no-store",
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return chatId;
      })
    );

    const delivered = results.filter((r) => r.status === "fulfilled").length;
    await logAuditEvent({
      event: delivered > 0 ? "alert.telegram_sent" : "alert.telegram_failed",
      actor: "telegram",
      severity: delivered > 0 ? (opts.severity ?? "info") : "error",
      summary: `${opts.title} · delivered to ${delivered}/${chatIds.length} recipient(s)`,
    });
  } catch {
    // Alerts must never break primary request flows
  }
}
