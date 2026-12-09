import { App, TFile, getAllTags, normalizePath } from "obsidian";
import { applyPatchEdits, computeDiffHunks, hashText } from "./diff";
import { getTranslations } from "./i18n";
import {
  EditProposal,
  GeminiToolDeclaration,
  PluginSettings,
  TextEditOp,
  UiLanguage,
} from "./types";

export const READ_ONLY_TOOL_DECLARATIONS: GeminiToolDeclaration[] = [
  {
    name: "list_files",
    description:
      "List markdown notes in the vault (metadata only, no content). Use folder or pattern to narrow results.",
    parameters: {
      type: "OBJECT",
      properties: {
        folder: {
          type: "STRING",
          description: "Optional folder prefix, e.g. 'Projects' or 'Daily/2026'.",
        },
        pattern: {
          type: "STRING",
          description: "Optional case-insensitive substring filter on file path.",
        },
        limit: {
          type: "INTEGER",
          description: "Max number of files to return (default 50, max 150).",
        },
      },
    },
  },
  {
    name: "search_notes",
    description:
      "Search notes by keyword, tag, or folder. Returns matching paths, tags, and short line snippets with line numbers.",
    parameters: {
      type: "OBJECT",
      properties: {
        query: {
          type: "STRING",
          description: "Case-insensitive search keyword or phrase (can be empty if filtering by tag/folder).",
        },
        tag: {
          type: "STRING",
          description: "Optional tag filter, with or without '#'.",
        },
        folder: {
          type: "STRING",
          description: "Optional folder prefix filter.",
        },
        limit: {
          type: "INTEGER",
          description: "Max matching notes to return (default 12, max 30).",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "get_note_outline",
    description:
      "Get a note's lightweight structure from Obsidian's cache: headings with line numbers, frontmatter keys, tags, outgoing links, and total line count. Call this before reading large notes.",
    parameters: {
      type: "OBJECT",
      properties: {
        path: {
          type: "STRING",
          description: "Vault-relative path to the markdown note.",
        },
      },
      required: ["path"],
    },
  },
  {
    name: "read_note",
    description:
      "Read numbered lines from a note. Prefer reading only relevant line ranges on large notes.",
    parameters: {
      type: "OBJECT",
      properties: {
        path: {
          type: "STRING",
          description: "Vault-relative path to the markdown note.",
        },
        start_line: {
          type: "INTEGER",
          description: "1-based start line (default 1).",
        },
        end_line: {
          type: "INTEGER",
          description: "1-based inclusive end line (optional; capped by plugin maxReadLines).",
        },
      },
      required: ["path"],
    },
  },
];

export const EDIT_PROPOSAL_TOOL_DECLARATIONS: GeminiToolDeclaration[] = [
  {
    name: "propose_edit",
    description:
      "Propose targeted edits to an existing note for user review. Does NOT modify the file immediately; displays a diff for confirmation.",
    parameters: {
      type: "OBJECT",
      properties: {
        path: {
          type: "STRING",
          description: "Vault-relative path to the existing note.",
        },
        reason: {
          type: "STRING",
          description: "Short explanation of why this edit is proposed (shown to user).",
        },
        edits: {
          type: "ARRAY",
          description: "Ordered list of exact search-and-replace operations.",
          items: {
            type: "OBJECT",
            properties: {
              old_text: {
                type: "STRING",
                description: "Exact existing text in the note to replace (include enough context to be unique).",
              },
              new_text: {
                type: "STRING",
                description: "Replacement text.",
              },
              start_line_hint: {
                type: "INTEGER",
                description: "Optional 1-based line number hint if old_text appears multiple times.",
              },
            },
            required: ["old_text", "new_text"],
          },
        },
      },
      required: ["path", "edits", "reason"],
    },
  },
  {
    name: "propose_create_note",
    description:
      "Propose creating a brand-new note for user confirmation. Fails if the file already exists.",
    parameters: {
      type: "OBJECT",
      properties: {
        path: {
          type: "STRING",
          description: "Vault-relative path for the new note (e.g. 'Notes/Summary.md').",
        },
        content: {
          type: "STRING",
          description: "Full markdown content for the new note.",
        },
        reason: {
          type: "STRING",
          description: "Short explanation of why this note should be created.",
        },
      },
      required: ["path", "content", "reason"],
    },
  },
];

export const DELEGATION_TOOL_DECLARATIONS: GeminiToolDeclaration[] = [
  {
    name: "delegate_research",
    description:
      "Delegate reading and analyzing one or more notes to the fast Execution subagent. Keeps bulky raw note text out of orchestrator context and returns a concise structured summary with file paths and line numbers.",
    parameters: {
      type: "OBJECT",
      properties: {
        goal: {
          type: "STRING",
          description: "What information or synthesis to extract from the vault.",
        },
        target_paths: {
          type: "ARRAY",
          description: "Optional list of specific note paths to inspect.",
          items: { type: "STRING" },
        },
        search_query: {
          type: "STRING",
          description: "Optional search keyword if target paths are not all known yet.",
        },
      },
      required: ["goal"],
    },
  },
  {
    name: "delegate_edit",
    description:
      "Delegate creating a diff proposal (editing an existing note or creating a new note) to the Execution subagent. The subagent inspects the target note and creates a reviewable diff proposal for user approval.",
    parameters: {
      type: "OBJECT",
      properties: {
        path: {
          type: "STRING",
          description: "Target vault-relative note path to edit or create.",
        },
        instruction: {
          type: "STRING",
          description: "Clear editing specification: what sections/contents to modify, add, or create and why.",
        },
        reference_paths: {
          type: "ARRAY",
          description: "Optional supporting note paths the execution agent may read for context.",
          items: { type: "STRING" },
        },
        create_if_missing: {
          type: "BOOLEAN",
          description: "Set true if creating a brand-new note rather than editing an existing one.",
        },
      },
      required: ["path", "instruction"],
    },
  },
];

export const SINGLE_MODEL_TOOL_DECLARATIONS: GeminiToolDeclaration[] = [
  ...READ_ONLY_TOOL_DECLARATIONS,
  ...EDIT_PROPOSAL_TOOL_DECLARATIONS,
];

export const ORCHESTRATOR_TOOL_DECLARATIONS: GeminiToolDeclaration[] = [
  ...READ_ONLY_TOOL_DECLARATIONS,
  ...DELEGATION_TOOL_DECLARATIONS,
];

export const EDITOR_SUBAGENT_TOOL_DECLARATIONS: GeminiToolDeclaration[] = [
  ...READ_ONLY_TOOL_DECLARATIONS,
  ...EDIT_PROPOSAL_TOOL_DECLARATIONS,
];

function resolveMarkdownFile(app: App, rawPath: string): TFile | null {
  const cleaned = normalizePath(rawPath.trim());
  const direct = app.vault.getAbstractFileByPath(cleaned);
  if (direct instanceof TFile) return direct;

  if (!cleaned.endsWith(".md")) {
    const withExt = app.vault.getAbstractFileByPath(`${cleaned}.md`);
    if (withExt instanceof TFile) return withExt;
  }

  // Fallback: match by basename or linkpath via metadataCache
  const linkTarget = cleaned.replace(/\.md$/i, "");
  const resolved = app.metadataCache.getFirstLinkpathDest(linkTarget, "");
  if (resolved instanceof TFile) return resolved;

  return null;
}

function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export interface ToolExecutionContext {
  app: App;
  settings: PluginSettings;
  onProposalCreated: (proposal: EditProposal) => void;
}

export interface ToolExecutionResult {
  response: Record<string, unknown>;
  summary: string;
  ok: boolean;
}

function isInsideChatHistoryFolder(
  filePath: string,
  settings: PluginSettings,
  requestedFolder?: string
): boolean {
  const historyFolder = normalizePath((settings.chatHistoryFolder ?? "").trim()).replace(/\/+$/, "");
  if (!historyFolder || historyFolder === "/") return false;
  // Allow access if user explicitly targeted the chat history folder
  if (requestedFolder) {
    const req = normalizePath(requestedFolder.trim()).replace(/\/+$/, "");
    if (req === historyFolder || req.startsWith(`${historyFolder}/`)) {
      return false;
    }
  }
  return filePath === historyFolder || filePath.startsWith(`${historyFolder}/`);
}

export async function executeVaultTool(
  name: string,
  args: Record<string, unknown>,
  ctx: ToolExecutionContext
): Promise<ToolExecutionResult> {
  const { app, settings, onProposalCreated } = ctx;

  try {
    switch (name) {
      case "list_files": {
        const folder = typeof args.folder === "string" ? normalizePath(args.folder.trim()).replace(/\/+$/, "") : "";
        const pattern = typeof args.pattern === "string" ? args.pattern.trim().toLowerCase() : "";
        const limit = Math.min(Math.max(Number(args.limit) || 50, 1), 150);

        let files = app.vault
          .getMarkdownFiles()
          .filter((f) => !isInsideChatHistoryFolder(f.path, settings, folder));
        if (folder && folder !== "/") {
          const prefix = `${folder}/`;
          files = files.filter((f) => f.path.startsWith(prefix) || f.path === folder);
        }
        if (pattern) {
          files = files.filter((f) => f.path.toLowerCase().includes(pattern));
        }

        files.sort((a, b) => b.stat.mtime - a.stat.mtime);
        const total = files.length;
        const sliced = files.slice(0, limit).map((f) => ({
          path: f.path,
          bytes: f.stat.size,
        }));

        return {
          ok: true,
          summary: `파일 목록 ${sliced.length}/${total}개 조회`,
          response: {
            total_matches: total,
            returned: sliced.length,
            files: sliced,
          },
        };
      }

      case "search_notes": {
        const query = typeof args.query === "string" ? args.query.trim().toLowerCase() : "";
        const rawTag = typeof args.tag === "string" ? args.tag.trim() : "";
        const tagFilter = rawTag
          ? (rawTag.startsWith("#") ? rawTag : `#${rawTag}`).toLowerCase()
          : "";
        const folder = typeof args.folder === "string" ? normalizePath(args.folder.trim()).replace(/\/+$/, "") : "";
        const limit = Math.min(Math.max(Number(args.limit) || 12, 1), 30);

        let files = app.vault
          .getMarkdownFiles()
          .filter((f) => !isInsideChatHistoryFolder(f.path, settings, folder));
        if (folder && folder !== "/") {
          const prefix = `${folder}/`;
          files = files.filter((f) => f.path.startsWith(prefix));
        }

        if (tagFilter) {
          files = files.filter((f) => {
            const cache = app.metadataCache.getFileCache(f);
            if (!cache) return false;
            const tags = getAllTags(cache) ?? [];
            return tags.some((t) => t.toLowerCase() === tagFilter);
          });
        }

        const results: Array<{
          path: string;
          title_match: boolean;
          tags: string[];
          snippets: Array<{ line: number; text: string }>;
        }> = [];

        // Prioritize recent files first
        files.sort((a, b) => b.stat.mtime - a.stat.mtime);

        for (const file of files) {
          if (results.length >= limit) break;

          const titleMatch = query ? file.path.toLowerCase().includes(query) : true;
          const cache = app.metadataCache.getFileCache(file);
          const tags = cache ? getAllTags(cache) ?? [] : [];

          if (!query) {
            results.push({
              path: file.path,
              title_match: false,
              tags: tags.slice(0, 8),
              snippets: [],
            });
            continue;
          }

          const content = await app.vault.cachedRead(file);
          const lower = content.toLowerCase();
          const contentIdx = lower.indexOf(query);

          if (!titleMatch && contentIdx === -1) continue;

          const snippets: Array<{ line: number; text: string }> = [];
          if (contentIdx !== -1) {
            const lines = content.split(/\r?\n/);
            for (let i = 0; i < lines.length; i++) {
              if (lines[i].toLowerCase().includes(query)) {
                const trimmed = lines[i].trim();
                snippets.push({
                  line: i + 1,
                  text: trimmed.length > 160 ? `${trimmed.slice(0, 160)}...` : trimmed,
                });
                if (snippets.length >= 3) break;
              }
            }
          }

          results.push({
            path: file.path,
            title_match: titleMatch,
            tags: tags.slice(0, 8),
            snippets,
          });
        }

        return {
          ok: true,
          summary: `검색 "${query || tagFilter}" → ${results.length}건`,
          response: {
            query,
            tag: tagFilter || undefined,
            count: results.length,
            results,
          },
        };
      }

      case "get_note_outline": {
        const rawPath = String(args.path ?? "");
        const file = resolveMarkdownFile(app, rawPath);
        if (!file) {
          return {
            ok: false,
            summary: `아웃라인 실패: ${rawPath}`,
            response: { error: `Note not found: ${rawPath}` },
          };
        }

        const content = await app.vault.cachedRead(file);
        const totalLines = content.split(/\r?\n/).length;
        const cache = app.metadataCache.getFileCache(file);

        const headings = (cache?.headings ?? []).map((h) => ({
          level: h.level,
          heading: h.heading,
          line: h.position.start.line + 1,
        }));
        const tags = cache ? getAllTags(cache) ?? [] : [];
        const links = (cache?.links ?? []).slice(0, 25).map((l) => l.link);
        const frontmatterKeys = cache?.frontmatter
          ? Object.keys(cache.frontmatter).filter((k) => k !== "position")
          : [];

        return {
          ok: true,
          summary: `아웃라인: ${file.path} (${totalLines}줄)`,
          response: {
            path: file.path,
            total_lines: totalLines,
            bytes: file.stat.size,
            frontmatter_keys: frontmatterKeys,
            tags,
            headings,
            outgoing_links: links,
          },
        };
      }

      case "read_note": {
        const rawPath = String(args.path ?? "");
        const file = resolveMarkdownFile(app, rawPath);
        if (!file) {
          return {
            ok: false,
            summary: `읽기 실패: ${rawPath}`,
            response: { error: `Note not found: ${rawPath}` },
          };
        }

        const content = await app.vault.cachedRead(file);
        const lines = content.replace(/\r\n/g, "\n").split("\n");
        const totalLines = lines.length;

        const startLine = Math.max(1, Number(args.start_line) || 1);
        const maxSpan = Math.max(20, settings.maxReadLines || 200);
        const requestedEnd = Number(args.end_line) || startLine + maxSpan - 1;
        const endLine = Math.min(totalLines, requestedEnd, startLine + maxSpan - 1);

        if (startLine > totalLines) {
          return {
            ok: false,
            summary: `읽기 범위 초과: ${file.path}`,
            response: {
              error: `start_line (${startLine}) exceeds total_lines (${totalLines}).`,
              total_lines: totalLines,
            },
          };
        }

        const numbered = lines
          .slice(startLine - 1, endLine)
          .map((line, idx) => `${startLine + idx}| ${line}`)
          .join("\n");

        return {
          ok: true,
          summary: `읽기: ${file.path} (${startLine}-${endLine}/${totalLines}줄)`,
          response: {
            path: file.path,
            start_line: startLine,
            end_line: endLine,
            total_lines: totalLines,
            has_more: endLine < totalLines,
            next_start_line: endLine < totalLines ? endLine + 1 : null,
            numbered_content: numbered,
          },
        };
      }

      case "propose_edit": {
        const rawPath = String(args.path ?? "");
        const reason = String(args.reason ?? "AI 수정 제안").trim();
        const rawEdits = Array.isArray(args.edits) ? (args.edits as TextEditOp[]) : [];

        const file = resolveMarkdownFile(app, rawPath);
        if (!file) {
          return {
            ok: false,
            summary: `수정 제안 실패: ${rawPath}`,
            response: { error: `Note not found: ${rawPath}` },
          };
        }

        const original = await app.vault.read(file);
        const patchResult = applyPatchEdits(original, rawEdits);
        if (!patchResult.ok) {
          return {
            ok: false,
            summary: `수정 매칭 실패: ${file.path}`,
            response: { error: patchResult.error },
          };
        }

        if (patchResult.content === original) {
          return {
            ok: false,
            summary: `변경 없음: ${file.path}`,
            response: { error: "Proposed edits produce no changes to the note." },
          };
        }

        const { hunks, addedLines, removedLines } = computeDiffHunks(
          original,
          patchResult.content
        );

        const proposal: EditProposal = {
          id: generateId("prop"),
          type: "edit",
          path: file.path,
          reason,
          edits: rawEdits,
          baseHash: hashText(original),
          hunks,
          addedLines,
          removedLines,
          status: "pending",
        };

        onProposalCreated(proposal);

        return {
          ok: true,
          summary: `수정 제안 생성: ${file.path} (+${addedLines}/-${removedLines})`,
          response: {
            status: "pending_user_confirmation",
            proposal_id: proposal.id,
            path: file.path,
            added_lines: addedLines,
            removed_lines: removedLines,
            message:
              "Diff proposal created and shown in the side view. Wait for the user to approve or reject it.",
          },
        };
      }

      case "propose_create_note": {
        const rawPath = String(args.path ?? "").trim();
        const content = String(args.content ?? "");
        const reason = String(args.reason ?? "새 노트 생성 제안").trim();

        if (!rawPath) {
          return {
            ok: false,
            summary: "새 노트 생성 실패: 경로 없음",
            response: { error: "path is required." },
          };
        }

        let targetPath = normalizePath(rawPath);
        if (!targetPath.endsWith(".md")) {
          targetPath = `${targetPath}.md`;
        }

        const existing = app.vault.getAbstractFileByPath(targetPath);
        if (existing) {
          return {
            ok: false,
            summary: `생성 실패(이미 존재): ${targetPath}`,
            response: {
              error: `File already exists at ${targetPath}. Use propose_edit to modify an existing note.`,
            },
          };
        }

        const { hunks, addedLines, removedLines } = computeDiffHunks("", content);
        const proposal: EditProposal = {
          id: generateId("prop"),
          type: "create",
          path: targetPath,
          reason,
          newContent: content,
          baseHash: hashText(""),
          hunks,
          addedLines,
          removedLines,
          status: "pending",
        };

        onProposalCreated(proposal);

        return {
          ok: true,
          summary: `새 노트 제안: ${targetPath} (+${addedLines}줄)`,
          response: {
            status: "pending_user_confirmation",
            proposal_id: proposal.id,
            path: targetPath,
            added_lines: addedLines,
            message:
              "New note creation proposal is displayed for user confirmation.",
          },
        };
      }

      default:
        return {
          ok: false,
          summary: `알 수 없는 도구: ${name}`,
          response: { error: `Unknown tool: ${name}` },
        };
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      summary: `도구 오류 (${name})`,
      response: { error: message },
    };
  }
}

async function ensureParentFolderExists(app: App, filePath: string): Promise<void> {
  const parts = normalizePath(filePath).split("/");
  if (parts.length <= 1) return;
  let current = "";
  for (let i = 0; i < parts.length - 1; i++) {
    current = current ? `${current}/${parts[i]}` : parts[i];
    const existing = app.vault.getAbstractFileByPath(current);
    if (!existing) {
      await app.vault.createFolder(current);
    }
  }
}

/**
 * Safely applies a user-approved proposal to the vault using atomic `vault.process`
 * and verifies baseHash to protect against concurrent manual edits.
 */
export async function applyProposal(
  app: App,
  proposal: EditProposal,
  language: UiLanguage = "ko"
): Promise<{ ok: true } | { ok: false; error: string }> {
  const t = getTranslations(language);
  if (proposal.status !== "pending") {
    return { ok: false, error: t.alreadyProcessedError };
  }

  if (proposal.type === "create") {
    const normalized = normalizePath(proposal.path);
    if (app.vault.getAbstractFileByPath(normalized)) {
      proposal.status = "conflict";
      proposal.errorMessage = t.alreadyExistsError;
      return { ok: false, error: proposal.errorMessage };
    }
    await ensureParentFolderExists(app, normalized);
    await app.vault.create(normalized, proposal.newContent ?? "");
    proposal.status = "applied";
    return { ok: true };
  }

  const file = resolveMarkdownFile(app, proposal.path);
  if (!file) {
    proposal.status = "conflict";
    proposal.errorMessage = t.sourceNotFoundError;
    return { ok: false, error: proposal.errorMessage };
  }

  let conflictError: string | null = null;
  await app.vault.process(file, (currentContent) => {
    if (hashText(currentContent) !== proposal.baseHash) {
      conflictError = t.conflictEditedError;
      return currentContent;
    }
    const patched = applyPatchEdits(currentContent, proposal.edits ?? []);
    if (!patched.ok) {
      conflictError = patched.error;
      return currentContent;
    }
    return patched.content;
  });

  if (conflictError) {
    proposal.status = "conflict";
    proposal.errorMessage = conflictError;
    return { ok: false, error: conflictError };
  }

  proposal.status = "applied";
  return { ok: true };
}
