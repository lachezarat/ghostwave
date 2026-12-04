#!/usr/bin/env node
// UserPromptSubmit hook (.kiro/hooks/log-prompts.json).
// Appends each prompt to a local raw log that /kiro-log distills into docs/kiro-log.md.
// It must never block or change the prompt, so it prints nothing and always exits 0.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const logPath = process.env.KIRO_PROMPT_LOG ?? join(root, "docs", "prompt-log.local.md");
const MAX_CHARS = 8000;

try {
  let event = {};
  if (!process.stdin.isTTY) {
    const raw = readFileSync(0, "utf8");
    if (raw.trim()) {
      try {
        event = JSON.parse(raw);
      } catch {
        // Not JSON: fall back to the USER_PROMPT env var.
      }
    }
  }

  let prompt = String(
    process.env.USER_PROMPT ?? event.prompt ?? event.user_prompt ?? event.userPrompt ?? "",
  ).trim();

  if (prompt) {
    if (prompt.length > MAX_CHARS) prompt = `${prompt.slice(0, MAX_CHARS)}\n[truncated]`;
    const stamp = new Date().toLocaleString("sv-SE").slice(0, 16); // YYYY-MM-DD HH:MM, local time
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const session = event.session_id ?? event.sessionId;
    const heading = `## ${stamp} (${tz})${session ? ` · session ${String(session).slice(0, 8)}` : ""}`;
    const body = prompt
      .split("\n")
      .map((line) => `> ${line}`.trimEnd())
      .join("\n");

    if (!existsSync(logPath)) {
      mkdirSync(dirname(logPath), { recursive: true });
      appendFileSync(
        logPath,
        "# Raw prompt log (local only)\n\n" +
          "Written by `.kiro/hooks/log-prompts.json` on every prompt. Gitignored. " +
          "Run `/kiro-log` to distill it into `docs/kiro-log.md`.\n\n",
      );
    }
    appendFileSync(logPath, `${heading}\n\n${body}\n\n`);
  }
} catch {
  // Logging must never get in the way of the prompt.
}
process.exit(0);
