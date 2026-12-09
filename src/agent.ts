import { App } from "obsidian";
import { generateGeminiTurn } from "./geminiClient";
import { getTranslations } from "./i18n";
import {
  AttachedRef,
  EditProposal,
  GeminiContent,
  GeminiGenerateResponse,
  GeminiPart,
  ModelTokenBucket,
  PluginSettings,
  TokenUsage,
  ToolTrace,
  createEmptyTokenUsage,
} from "./types";
import {
  EDITOR_SUBAGENT_TOOL_DECLARATIONS,
  ORCHESTRATOR_TOOL_DECLARATIONS,
  READ_ONLY_TOOL_DECLARATIONS,
  SINGLE_MODEL_TOOL_DECLARATIONS,
  executeVaultTool,
} from "./vaultTools";

export interface AgentCancelToken {
  cancelled: boolean;
}

export interface AgentRunCallbacks {
  onStatus: (statusText: string) => void;
  onToolTrace: (trace: ToolTrace) => void;
  onProposalCreated: (proposal: EditProposal) => void;
}

export interface AgentRunResult {
  replyText: string;
  history: GeminiContent[];
  usage: TokenUsage;
  cancelled: boolean;
}

function addUsage(
  bucket: ModelTokenBucket,
  meta?: GeminiGenerateResponse["usageMetadata"]
): void {
  if (!meta) return;
  bucket.promptTokens += meta.promptTokenCount ?? 0;
  bucket.outputTokens += meta.candidatesTokenCount ?? 0;
  bucket.thinkingTokens += meta.thoughtsTokenCount ?? 0;
  bucket.cachedTokens += meta.cachedContentTokenCount ?? 0;
}

function extractVisibleText(parts: GeminiPart[]): string {
  return parts
    .filter((p) => !p.thought && typeof p.text === "string" && p.text.length > 0)
    .map((p) => p.text as string)
    .join("\n")
    .trim();
}

function buildOrchestratorSystemInstruction(
  app: App,
  settings: PluginSettings,
  attachedRefs: AttachedRef[]
): string {
  const vaultName = app.vault.getName();
  const totalNotes = app.vault.getMarkdownFiles().length;
  const activeFile = settings.includeActiveNoteMeta
    ? app.workspace.getActiveFile()
    : null;

  const lines: string[] = [
    `You are an Obsidian Vault AI Assistant operating inside the user's side view.`,
    `Vault: "${vaultName}" (${totalNotes} markdown notes).`,
    ``,
  ];

  if (settings.dualModelMode) {
    lines.push(
      `Role: ORCHESTRATOR (Planning, Synthesis, and User Communication).`,
      `You coordinate a fast Execution Subagent ('delegate_research' and 'delegate_edit') running on a lighter model to minimize token cost while keeping accuracy high.`,
      ``,
      `Orchestration Rules:`,
      `1. Never guess note contents. Use lightweight metadata tools ('list_files', 'search_notes', 'get_note_outline') first to locate relevant notes.`,
      `2. Delegate bulky reading & multi-note synthesis to 'delegate_research' so raw note text stays in the Execution subagent's isolated context rather than bloating your history.`,
      `3. Delegate ALL note edits and creations to 'delegate_edit'. Provide clear, unambiguous instructions and any reference paths so the Execution subagent inspects exact lines and produces reviewable Diff proposals ('propose_edit' / 'propose_create_note').`,
      `4. Never claim a note has been saved or modified yet—all edits wait in the side view for explicit user confirmation.`,
      `5. Reply in the same language as the user (Korean if user writes Korean), clearly summarizing findings and proposed diffs.`
    );
  } else {
    lines.push(
      `Core Rules (Token Efficiency + High Accuracy):`,
      `1. Never guess note contents. Use tools to inspect the vault before answering or proposing edits.`,
      `2. Progressive disclosure: start with 'search_notes' or 'list_files', use 'get_note_outline' on unfamiliar/large notes to see headings & line numbers, and use 'read_note' with targeted line ranges instead of dumping entire large files.`,
      `3. All modifications MUST go through 'propose_edit' or 'propose_create_note'. These create diff proposals for the user to review and approve—never claim a file has been saved or modified yet.`,
      `4. For 'propose_edit', provide minimal, surgical 'old_text' -> 'new_text' patches with unique context.`,
      `5. Reply in the same language as the user (Korean if user writes Korean), keeping explanations clear and concise.`
    );
  }

  if (activeFile) {
    lines.push(`Currently open active note: "${activeFile.path}".`);
  }

  const fileRefs = attachedRefs.filter((r) => r.type === "file").map((r) => r.path);
  const folderRefs = attachedRefs.filter((r) => r.type === "folder").map((r) => r.path);

  if (fileRefs.length > 0) {
    lines.push(
      `User explicitly referenced these note(s): ${fileRefs
        .map((p) => `"${p}"`)
        .join(", ")}. Prioritize inspecting them.`
    );
  }
  if (folderRefs.length > 0) {
    lines.push(
      `User explicitly referenced these folder(s): ${folderRefs
        .map((p) => `"${p}"`)
        .join(", ")}. Use 'list_files' or 'search_notes' with folder filter to inspect notes inside them.`
    );
  }

  if (settings.customSystemPrompt.trim()) {
    lines.push("", "User Custom Instructions:", settings.customSystemPrompt.trim());
  }

  return lines.join("\n");
}

function buildSubagentSystemInstruction(
  role: "research" | "editor",
  settings: PluginSettings
): string {
  if (role === "research") {
    return [
      `You are the Execution Research Subagent for an Obsidian vault.`,
      `Your job: efficiently read the relevant note sections using 'get_note_outline', 'search_notes', and 'read_note' (line ranges), then return a concise, high-accuracy summary answering the Orchestrator's goal.`,
      `Include exact note paths, heading names, and line numbers for key facts so the Orchestrator or Editor can act accurately.`,
      `Do NOT speculate about unread content.`,
    ].join("\n");
  }

  const lines = [
    `You are the Execution Editor Subagent for an Obsidian vault.`,
    `Your job: inspect the target note (using 'get_note_outline' and 'read_note') and any reference notes, then call 'propose_edit' or 'propose_create_note' to generate exact, minimal Diff proposals for user review.`,
    `Rules:`,
    `1. Always read the target area with 'read_note' before calling 'propose_edit' so 'old_text' matches exact whitespace and punctuation.`,
    `2. Make minimal surgical patches rather than rewriting whole notes.`,
    `3. If 'propose_edit' returns an ambiguity or not-found error, re-read the lines and fix the patch immediately.`,
    `4. Once proposals are created, return a concise summary of the exact changes proposed.`,
  ];

  if (settings.customSystemPrompt.trim()) {
    lines.push("", "User Style Rules:", settings.customSystemPrompt.trim());
  }

  return lines.join("\n");
}

async function runExecutionSubagent(params: {
  role: "research" | "editor";
  taskPrompt: string;
  app: App;
  settings: PluginSettings;
  usage: TokenUsage;
  cancelToken: AgentCancelToken;
  callbacks: AgentRunCallbacks;
}): Promise<{ ok: boolean; output: string; proposalIds: string[] }> {
  const { role, taskPrompt, app, settings, usage, cancelToken, callbacks } =
    params;

  const execModel =
    settings.executionModel.trim() ||
    settings.orchestratorModel.trim() ||
    "gemini-4-hydrogen";
  const tools =
    role === "research"
      ? READ_ONLY_TOOL_DECLARATIONS
      : EDITOR_SUBAGENT_TOOL_DECLARATIONS;
  const systemInstruction = buildSubagentSystemInstruction(role, settings);
  const subHistory: GeminiContent[] = [
    { role: "user", parts: [{ text: taskPrompt }] },
  ];
  const createdProposalIds: string[] = [];
  const maxSteps = Math.max(2, settings.maxSubagentSteps || 8);

  const t = getTranslations(settings.language);
  const roleLabel =
    role === "research" ? t.roleResearchLabel : t.roleEditorLabel;

  for (let step = 0; step < maxSteps; step++) {
    if (cancelToken.cancelled) {
      return {
        ok: false,
        output: "Subagent cancelled by user.",
        proposalIds: createdProposalIds,
      };
    }

    callbacks.onStatus(
      t.subagentWorking(roleLabel, execModel, step + 1, maxSteps)
    );

    const response = await generateGeminiTurn({
      settings,
      model: execModel,
      thinkingLevel: settings.executionThinkingLevel,
      systemInstruction,
      contents: subHistory,
      tools,
    });

    addUsage(usage.execution, response.usageMetadata);

    const candidate = response.candidates?.[0];
    const modelContent = candidate?.content;
    if (!modelContent || !Array.isArray(modelContent.parts)) {
      return {
        ok: false,
        output: `Execution subagent returned empty response (${candidate?.finishReason ?? "UNKNOWN"}).`,
        proposalIds: createdProposalIds,
      };
    }

    subHistory.push({ role: "model", parts: modelContent.parts });

    const functionCalls = modelContent.parts.filter((p) => p.functionCall);
    if (functionCalls.length === 0) {
      const text = extractVisibleText(modelContent.parts);
      return {
        ok: true,
        output: text || "Subagent completed without text summary.",
        proposalIds: createdProposalIds,
      };
    }

    const responseParts: GeminiPart[] = [];
    for (const part of functionCalls) {
      if (cancelToken.cancelled) {
        return {
          ok: false,
          output: "Subagent cancelled during tool execution.",
          proposalIds: createdProposalIds,
        };
      }

      const call = part.functionCall!;
      callbacks.onStatus(t.subagentToolRun(roleLabel, call.name));

      const result = await executeVaultTool(call.name, call.args ?? {}, {
        app,
        settings,
        onProposalCreated: (proposal) => {
          createdProposalIds.push(proposal.id);
          callbacks.onProposalCreated(proposal);
        },
      });

      callbacks.onToolTrace({
        actor: "execution",
        subagentRole: role,
        name: call.name,
        summary: result.summary,
        ok: result.ok,
      });

      responseParts.push({
        functionResponse: {
          name: call.name,
          response: result.response,
        },
      });
    }

    subHistory.push({ role: "user", parts: responseParts });
  }

  return {
    ok: createdProposalIds.length > 0,
    output: `Execution subagent reached max steps (${maxSteps}). Created proposals: ${createdProposalIds.length}.`,
    proposalIds: createdProposalIds,
  };
}

export async function runAgentTurn(params: {
  app: App;
  settings: PluginSettings;
  history: GeminiContent[];
  userText: string;
  attachedRefs: AttachedRef[];
  cancelToken: AgentCancelToken;
  callbacks: AgentRunCallbacks;
}): Promise<AgentRunResult> {
  const {
    app,
    settings,
    history,
    userText,
    attachedRefs,
    cancelToken,
    callbacks,
  } = params;

  const workingHistory: GeminiContent[] = [
    ...history,
    {
      role: "user",
      parts: [{ text: userText }],
    },
  ];

  const systemInstruction = buildOrchestratorSystemInstruction(
    app,
    settings,
    attachedRefs
  );

  const t = getTranslations(settings.language);
  const usage = createEmptyTokenUsage();
  const maxSteps = Math.max(1, settings.maxToolSteps || 10);
  const orchModel = settings.orchestratorModel.trim() || "gemini-4-carbon";
  const tools = settings.dualModelMode
    ? ORCHESTRATOR_TOOL_DECLARATIONS
    : SINGLE_MODEL_TOOL_DECLARATIONS;

  for (let step = 0; step < maxSteps; step++) {
    if (cancelToken.cancelled) {
      return {
        replyText: t.cancelledReply,
        history: workingHistory,
        usage,
        cancelled: true,
      };
    }

    const prefix = settings.dualModelMode ? t.actorOrch : "";
    callbacks.onStatus(
      step === 0
        ? prefix
          ? `${prefix} ${t.orchPlanning(orchModel)}`
          : t.assistantThinking(orchModel)
        : prefix
        ? `${prefix} ${t.orchSynthesizing(step + 1, maxSteps)}`
        : t.orchSynthesizing(step + 1, maxSteps)
    );

    const response = await generateGeminiTurn({
      settings,
      model: orchModel,
      thinkingLevel: settings.orchestratorThinkingLevel,
      systemInstruction,
      contents: workingHistory,
      tools,
    });

    addUsage(usage.orchestrator, response.usageMetadata);

    const candidate = response.candidates?.[0];
    const modelContent = candidate?.content;

    if (!modelContent || !Array.isArray(modelContent.parts)) {
      const finishReason = candidate?.finishReason ?? "UNKNOWN";
      throw new Error(
        `Gemini가 빈 응답을 반환했습니다 (finishReason: ${finishReason}).`
      );
    }

    // Preserve exact model content (including thoughtSignature if present)
    workingHistory.push({
      role: "model",
      parts: modelContent.parts,
    });

    const functionCalls = modelContent.parts.filter((p) => p.functionCall);
    if (functionCalls.length === 0) {
      const replyText = extractVisibleText(modelContent.parts);
      return {
        replyText: replyText || t.emptyReplyText,
        history: workingHistory,
        usage,
        cancelled: false,
      };
    }

    const responseParts: GeminiPart[] = [];
    for (const part of functionCalls) {
      if (cancelToken.cancelled) {
        return {
          replyText: t.cancelledToolReply,
          history: workingHistory,
          usage,
          cancelled: true,
        };
      }

      const call = part.functionCall!;
      const args = call.args ?? {};

      if (call.name === "delegate_research") {
        const goal = String(args.goal ?? "");
        const targetPaths = Array.isArray(args.target_paths)
          ? (args.target_paths as string[])
          : [];
        const searchQuery =
          typeof args.search_query === "string" ? args.search_query : "";

        const promptLines = [`Research Goal: ${goal}`];
        if (targetPaths.length > 0) {
          promptLines.push(`Target Notes: ${targetPaths.join(", ")}`);
        }
        if (searchQuery) {
          promptLines.push(`Suggested Search Query: ${searchQuery}`);
        }

        const subRes = await runExecutionSubagent({
          role: "research",
          taskPrompt: promptLines.join("\n"),
          app,
          settings,
          usage,
          cancelToken,
          callbacks,
        });

        callbacks.onToolTrace({
          actor: "orchestrator",
          name: "delegate_research",
          summary:
            settings.language === "en"
              ? `Delegated research (${targetPaths.length > 0 ? targetPaths.join(", ") : searchQuery || "vault"})`
              : `연구 위임 완료 (${targetPaths.length > 0 ? targetPaths.join(", ") : searchQuery || "vault"})`,
          ok: subRes.ok,
        });

        responseParts.push({
          functionResponse: {
            name: call.name,
            response: {
              ok: subRes.ok,
              report: subRes.output,
            },
          },
        });
        continue;
      }

      if (call.name === "delegate_edit") {
        const path = String(args.path ?? "");
        const instruction = String(args.instruction ?? "");
        const referencePaths = Array.isArray(args.reference_paths)
          ? (args.reference_paths as string[])
          : [];
        const createIfMissing = Boolean(args.create_if_missing);

        const promptLines = [
          `Target Note Path: ${path}`,
          `Mode: ${createIfMissing ? "Create new note (propose_create_note)" : "Edit existing note (propose_edit)"}`,
          `Editing Instruction: ${instruction}`,
        ];
        if (referencePaths.length > 0) {
          promptLines.push(`Reference Notes: ${referencePaths.join(", ")}`);
        }

        const subRes = await runExecutionSubagent({
          role: "editor",
          taskPrompt: promptLines.join("\n"),
          app,
          settings,
          usage,
          cancelToken,
          callbacks,
        });

        callbacks.onToolTrace({
          actor: "orchestrator",
          name: "delegate_edit",
          summary:
            settings.language === "en"
              ? `Delegated edit (${path}) → ${subRes.proposalIds.length} proposal(s)`
              : `편집 위임 (${path}) → 제안 ${subRes.proposalIds.length}건`,
          ok: subRes.ok,
        });

        responseParts.push({
          functionResponse: {
            name: call.name,
            response: {
              ok: subRes.ok,
              proposal_ids: subRes.proposalIds,
              summary: subRes.output,
            },
          },
        });
        continue;
      }

      callbacks.onStatus(t.orchToolRun(prefix || t.actorOrch, call.name));

      const result = await executeVaultTool(call.name, args, {
        app,
        settings,
        onProposalCreated: callbacks.onProposalCreated,
      });

      callbacks.onToolTrace({
        actor: "orchestrator",
        name: call.name,
        summary: result.summary,
        ok: result.ok,
      });

      responseParts.push({
        functionResponse: {
          name: call.name,
          response: result.response,
        },
      });
    }

    workingHistory.push({
      role: "user",
      parts: responseParts,
    });
  }

  return {
    replyText: t.maxStepsReached(maxSteps),
    history: workingHistory,
    usage,
    cancelled: false,
  };
}
