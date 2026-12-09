export type ThinkingLevel = "off" | "low" | "medium" | "high";

export interface PluginSettings {
  apiKey: string;
  dualModelMode: boolean;
  orchestratorModel: string;
  orchestratorThinkingLevel: ThinkingLevel;
  executionModel: string;
  executionThinkingLevel: ThinkingLevel;
  availableModels: string[];
  temperature: number;
  maxToolSteps: number;
  maxSubagentSteps: number;
  maxReadLines: number;
  pruneKeepRecentTurns: number;
  includeActiveNoteMeta: boolean;
  customSystemPrompt: string;
}

export const DEFAULT_SETTINGS: PluginSettings = {
  apiKey: "",
  dualModelMode: true,
  orchestratorModel: "gemini-4-hydrogen",
  orchestratorThinkingLevel: "medium",
  executionModel: "gemini-4-neon",
  executionThinkingLevel: "low",
  availableModels: [
    "gemini-4-hydrogen",
    "gemini-4-neon",
    "gemini-4-argon",
    "gemini-4-carbon",
    "gemini-3.8-flash",
    "gemini-3.1-pro",
    "gemini-2.5-flash",
    "gemini-2.5-pro",
  ],
  temperature: 0.2,
  maxToolSteps: 10,
  maxSubagentSteps: 8,
  maxReadLines: 200,
  pruneKeepRecentTurns: 2,
  includeActiveNoteMeta: true,
  customSystemPrompt: "",
};

export interface TextEditOp {
  old_text: string;
  new_text: string;
  start_line_hint?: number;
}

export type ProposalType = "edit" | "create";
export type ProposalStatus = "pending" | "applied" | "rejected" | "conflict";

export interface DiffLine {
  type: "context" | "add" | "del";
  oldLineNo?: number;
  newLineNo?: number;
  text: string;
}

export interface DiffHunk {
  header: string;
  lines: DiffLine[];
}

export interface EditProposal {
  id: string;
  type: ProposalType;
  path: string;
  reason: string;
  edits?: TextEditOp[];
  newContent?: string;
  baseHash: string;
  hunks: DiffHunk[];
  addedLines: number;
  removedLines: number;
  status: ProposalStatus;
  errorMessage?: string;
}

export type AgentActor = "orchestrator" | "execution";

export interface ToolTrace {
  actor: AgentActor;
  subagentRole?: "research" | "editor";
  name: string;
  summary: string;
  ok: boolean;
}

export interface ModelTokenBucket {
  promptTokens: number;
  outputTokens: number;
  thinkingTokens: number;
  cachedTokens: number;
}

export interface TokenUsage {
  orchestrator: ModelTokenBucket;
  execution: ModelTokenBucket;
}

export function createEmptyBucket(): ModelTokenBucket {
  return {
    promptTokens: 0,
    outputTokens: 0,
    thinkingTokens: 0,
    cachedTokens: 0,
  };
}

export function createEmptyTokenUsage(): TokenUsage {
  return {
    orchestrator: createEmptyBucket(),
    execution: createEmptyBucket(),
  };
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  attachedNotePaths?: string[];
  toolTraces?: ToolTrace[];
  proposalIds?: string[];
  usage?: TokenUsage;
  error?: string;
  createdAt: number;
}

// Gemini REST API types (v1beta generateContent)
export interface GeminiFunctionCall {
  name: string;
  args: Record<string, unknown>;
}

export interface GeminiFunctionResponse {
  name: string;
  response: Record<string, unknown>;
}

export interface GeminiPart {
  text?: string;
  thought?: boolean;
  thoughtSignature?: string;
  functionCall?: GeminiFunctionCall;
  functionResponse?: GeminiFunctionResponse;
}

export interface GeminiContent {
  role: "user" | "model";
  parts: GeminiPart[];
}

export interface GeminiToolDeclaration {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface GeminiGenerateResponse {
  candidates?: Array<{
    content?: GeminiContent;
    finishReason?: string;
  }>;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    thoughtsTokenCount?: number;
    cachedContentTokenCount?: number;
    totalTokenCount?: number;
  };
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}
