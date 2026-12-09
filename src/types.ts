export type ThinkingLevel = "off" | "low" | "medium" | "high";
export type UiLanguage = "ko" | "en";

export interface PluginSettings {
  language: UiLanguage;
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
  autoOpenDiffInMainTab: boolean;
  chatHistoryFolder: string;
  customSystemPrompt: string;
}

export const BUILTIN_GEMINI_MODELS: string[] = [
  "gemini-4-carbon",
  "gemini-4-neon",
  "gemini-4-hydrogen",
  "gemini-3.8-flash",
  "gemini-3.1-pro",
  "gemini-2.5-pro",
  "gemini-2.5-flash",
];

export const MODEL_DESCRIPTIONS: Record<string, string> = {
  "gemini-4-carbon": "최고 추론 성능 (오케스트레이션 추천)",
  "gemini-4-neon": "고지능 · 고속 작업 (고급 오케스트레이션/실행)",
  "gemini-4-hydrogen": "고효율 · 저비용 (실행 모델 추천)",
  "gemini-3.8-flash": "범용 빠른 에이전트",
  "gemini-3.1-pro": "고성능 추론 (이전 세대)",
  "gemini-2.5-pro": "안정형 추론 (레거시)",
  "gemini-2.5-flash": "경량 빠른 모델 (레거시)",
};

export const DEFAULT_SETTINGS: PluginSettings = {
  language: "ko",
  apiKey: "",
  dualModelMode: true,
  orchestratorModel: "gemini-4-carbon",
  orchestratorThinkingLevel: "medium",
  executionModel: "gemini-4-hydrogen",
  executionThinkingLevel: "low",
  availableModels: [...BUILTIN_GEMINI_MODELS],
  temperature: 0.2,
  maxToolSteps: 10,
  maxSubagentSteps: 8,
  maxReadLines: 200,
  pruneKeepRecentTurns: 2,
  includeActiveNoteMeta: true,
  autoOpenDiffInMainTab: false,
  chatHistoryFolder: "Gemini Chats",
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

export interface AttachedRef {
  type: "file" | "folder";
  path: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  attachedRefs?: AttachedRef[];
  attachedNotePaths?: string[];
  toolTraces?: ToolTrace[];
  proposalIds?: string[];
  usage?: TokenUsage;
  error?: string;
  createdAt: number;
}

export interface SavedConversation {
  id: string;
  title: string;
  filePath: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
  geminiHistory: GeminiContent[];
  proposals: EditProposal[];
  sessionUsage: TokenUsage;
}

export interface ConversationSummary {
  id: string;
  title: string;
  filePath: string;
  updatedAt: number;
  messageCount: number;
  preview: string;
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
