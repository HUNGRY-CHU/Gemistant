import { App, TFile, TFolder, normalizePath } from "obsidian";
import {
  ConversationSummary,
  PluginSettings,
  SavedConversation,
} from "./types";

const SESSION_MARKER_START = "<!-- gva-session:start";
const SESSION_MARKER_END = "gva-session:end -->";

export function normalizeHistoryFolder(rawFolder: string): string {
  const trimmed = (rawFolder ?? "").trim();
  if (!trimmed || trimmed === "/") return "Gemini Chats";
  return normalizePath(trimmed).replace(/^\/+|\/+$/g, "") || "Gemini Chats";
}

function sanitizeFileName(raw: string): string {
  const cleaned = raw
    .replace(/[\\/:*?"<>|\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+|\.+$/g, "");
  if (!cleaned) return "새 대화";
  return cleaned.length > 40 ? cleaned.slice(0, 40).trim() : cleaned;
}

function formatDatePrefix(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(
    d.getHours()
  )}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

export function deriveConversationTitle(session: SavedConversation): string {
  const firstUser = session.messages.find(
    (m) => m.role === "user" && m.text.trim().length > 0
  );
  if (!firstUser) return "새 대화";
  const singleLine = firstUser.text.replace(/\s+/g, " ").trim();
  return singleLine.length > 42 ? `${singleLine.slice(0, 42)}...` : singleLine;
}

async function ensureFolderExists(app: App, folderPath: string): Promise<void> {
  const parts = normalizePath(folderPath).split("/").filter(Boolean);
  let current = "";
  for (const part of parts) {
    current = current ? `${current}/${part}` : part;
    const existing = app.vault.getAbstractFileByPath(current);
    if (!existing) {
      await app.vault.createFolder(current);
    }
  }
}

function serializeConversationMarkdown(session: SavedConversation): string {
  const lines: string[] = [
    "---",
    `gva_chat: true`,
    `session_id: "${session.id}"`,
    `title: "${session.title.replace(/"/g, '\\"')}"`,
    `created_at: "${new Date(session.createdAt).toISOString()}"`,
    `updated_at: "${new Date(session.updatedAt).toISOString()}"`,
    "---",
    "",
    `# ${session.title}`,
    "",
  ];

  for (const msg of session.messages) {
    const roleLabel = msg.role === "user" ? "사용자" : "Gemini";
    lines.push(`## ${roleLabel}`);
    if (msg.attachedRefs && msg.attachedRefs.length > 0) {
      const refStr = msg.attachedRefs
        .map((r) => (r.type === "folder" ? `@${r.path}/` : `[[${r.path}]]`))
        .join(", ");
      lines.push(`> 참조: ${refStr}`);
      lines.push("");
    }
    if (msg.error) {
      lines.push(`> 오류: ${msg.error}`);
    } else {
      lines.push(msg.text || "");
    }
    lines.push("");
  }

  // Escape '<' and '>' so HTML comment markers can never be broken by payload text
  const safeJson = JSON.stringify(session)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e");

  lines.push(SESSION_MARKER_START);
  lines.push(safeJson);
  lines.push(SESSION_MARKER_END);
  lines.push("");

  return lines.join("\n");
}

function parseConversationFromContent(
  content: string,
  filePath: string
): SavedConversation | null {
  const startIdx = content.lastIndexOf(SESSION_MARKER_START);
  if (startIdx === -1) return null;
  const jsonStart = startIdx + SESSION_MARKER_START.length;
  const endIdx = content.indexOf(SESSION_MARKER_END, jsonStart);
  if (endIdx === -1) return null;

  const rawJson = content.slice(jsonStart, endIdx).trim();
  try {
    const parsed = JSON.parse(rawJson) as SavedConversation;
    if (!parsed || !Array.isArray(parsed.messages)) return null;
    parsed.filePath = filePath;
    return parsed;
  } catch {
    return null;
  }
}

export async function saveConversationToVault(
  app: App,
  settings: PluginSettings,
  session: SavedConversation
): Promise<string> {
  const folder = normalizeHistoryFolder(settings.chatHistoryFolder);
  await ensureFolderExists(app, folder);

  if (!session.title || session.title === "새 대화") {
    session.title = deriveConversationTitle(session);
  }

  let targetPath = session.filePath ? normalizePath(session.filePath) : "";
  if (!targetPath || !targetPath.startsWith(`${folder}/`)) {
    const baseName = `${formatDatePrefix(session.createdAt)}_${sanitizeFileName(
      session.title
    )}`;
    targetPath = normalizePath(`${folder}/${baseName}.md`);

    // Ensure unique filename if collision with another session
    let suffix = 1;
    while (app.vault.getAbstractFileByPath(targetPath)) {
      const existing = app.vault.getAbstractFileByPath(targetPath);
      if (existing instanceof TFile) {
        const text = await app.vault.cachedRead(existing);
        const parsed = parseConversationFromContent(text, existing.path);
        if (parsed?.id === session.id) break;
      }
      targetPath = normalizePath(`${folder}/${baseName}_${suffix}.md`);
      suffix++;
    }
  }

  session.filePath = targetPath;
  const markdown = serializeConversationMarkdown(session);

  const existingFile = app.vault.getAbstractFileByPath(targetPath);
  if (existingFile instanceof TFile) {
    await app.vault.process(existingFile, () => markdown);
  } else {
    await app.vault.create(targetPath, markdown);
  }

  return targetPath;
}

export async function listSavedConversations(
  app: App,
  settings: PluginSettings
): Promise<ConversationSummary[]> {
  const folder = normalizeHistoryFolder(settings.chatHistoryFolder);
  const abstract = app.vault.getAbstractFileByPath(folder);
  if (!(abstract instanceof TFolder)) {
    return [];
  }

  const mdFiles = app.vault
    .getMarkdownFiles()
    .filter((f) => f.path.startsWith(`${folder}/`));

  const summaries: ConversationSummary[] = [];
  for (const file of mdFiles) {
    const content = await app.vault.cachedRead(file);
    const parsed = parseConversationFromContent(content, file.path);
    if (!parsed) continue;

    const lastMsg = parsed.messages[parsed.messages.length - 1];
    const rawPreview = lastMsg?.text || lastMsg?.error || "";
    const cleanPreview = rawPreview.replace(/\s+/g, " ").trim();
    summaries.push({
      id: parsed.id,
      title: parsed.title || file.basename,
      filePath: file.path,
      updatedAt: parsed.updatedAt || file.stat.mtime,
      messageCount: parsed.messages.length,
      preview:
        cleanPreview.length > 70 ? `${cleanPreview.slice(0, 70)}...` : cleanPreview,
    });
  }

  summaries.sort((a, b) => b.updatedAt - a.updatedAt);
  return summaries;
}

export async function loadConversationFromFile(
  app: App,
  filePath: string
): Promise<SavedConversation | null> {
  const file = app.vault.getAbstractFileByPath(normalizePath(filePath));
  if (!(file instanceof TFile)) return null;
  const content = await app.vault.read(file);
  return parseConversationFromContent(content, file.path);
}

export async function deleteConversationFile(
  app: App,
  filePath: string
): Promise<boolean> {
  const file = app.vault.getAbstractFileByPath(normalizePath(filePath));
  if (!(file instanceof TFile)) return false;
  await app.fileManager.trashFile(file);
  return true;
}
