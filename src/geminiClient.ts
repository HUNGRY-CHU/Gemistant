import { requestUrl } from "obsidian";
import { getTranslations } from "./i18n";
import {
  GeminiContent,
  GeminiGenerateResponse,
  GeminiPart,
  GeminiToolDeclaration,
  PluginSettings,
  ThinkingLevel,
  UiLanguage,
} from "./types";

const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

function buildThinkingConfig(
  model: string,
  level: ThinkingLevel
): Record<string, unknown> | undefined {
  if (level === "off") {
    if (model.includes("gemini-2.5-flash")) {
      return { thinkingBudget: 0 };
    }
    return undefined;
  }

  if (model.includes("gemini-2.5")) {
    const budgetMap: Record<Exclude<ThinkingLevel, "off">, number> = {
      low: 1024,
      medium: 4096,
      high: 8192,
    };
    return { thinkingBudget: budgetMap[level] };
  }

  // Gemini 3 / 4 series
  return { thinkingLevel: level };
}

/**
 * Prunes bulky tool outputs (like old `read_note` contents) from older conversation turns
 * before sending the payload to Gemini. This dramatically reduces multi-turn input tokens
 * while preserving exact functionCall/functionResponse pairing and recent context.
 */
export function pruneHistoryForRequest(
  history: GeminiContent[],
  keepRecentUserTurns: number
): GeminiContent[] {
  if (keepRecentUserTurns <= 0) return history;

  // Identify indices of genuine user text turns (not tool functionResponse turns)
  const userTurnIndices: number[] = [];
  for (let i = 0; i < history.length; i++) {
    const msg = history[i];
    if (
      msg.role === "user" &&
      msg.parts.some((p) => typeof p.text === "string" && p.text.length > 0)
    ) {
      userTurnIndices.push(i);
    }
  }

  if (userTurnIndices.length <= keepRecentUserTurns) {
    return history;
  }

  const cutoffIndex =
    userTurnIndices[userTurnIndices.length - keepRecentUserTurns];

  return history.map((msg, idx) => {
    if (idx >= cutoffIndex) return msg;

    const prunedParts: GeminiPart[] = msg.parts.map((part) => {
      // Strip internal thought text from very old turns to save input tokens
      if (part.thought && part.text) {
        return { thought: true, text: "[thought omitted]" };
      }

      if (!part.functionResponse) return part;

      const { name, response } = part.functionResponse;
      if (name === "read_note" && typeof response.numbered_content === "string") {
        if (response.numbered_content.length > 250) {
          return {
            functionResponse: {
              name,
              response: {
                path: response.path,
                start_line: response.start_line,
                end_line: response.end_line,
                total_lines: response.total_lines,
                note: "[Content pruned from older turn to save tokens. Call read_note again if needed.]",
              },
            },
          };
        }
      }

      if (
        (name === "search_notes" || name === "list_files") &&
        JSON.stringify(response).length > 500
      ) {
        return {
          functionResponse: {
            name,
            response: {
              summary: `[Older ${name} result pruned to save tokens. Re-run if needed.]`,
            },
          },
        };
      }

      return part;
    });

    return {
      role: msg.role,
      parts: prunedParts,
    };
  });
}

export async function generateGeminiTurn(params: {
  settings: PluginSettings;
  model?: string;
  thinkingLevel?: ThinkingLevel;
  systemInstruction: string;
  contents: GeminiContent[];
  tools: GeminiToolDeclaration[];
}): Promise<GeminiGenerateResponse> {
  const { settings, systemInstruction, contents, tools } = params;

  if (!settings.apiKey.trim()) {
    throw new Error(getTranslations(settings.language).apiKeyMissingError);
  }

  const model =
    (params.model ?? settings.orchestratorModel).trim() || "gemini-4-hydrogen";
  const thinkingLevel =
    params.thinkingLevel ?? settings.orchestratorThinkingLevel;
  const url = `${GEMINI_BASE_URL}/models/${encodeURIComponent(model)}:generateContent`;

  const prunedContents = pruneHistoryForRequest(
    contents,
    settings.pruneKeepRecentTurns
  );

  const buildBody = (includeThinking: boolean): Record<string, unknown> => {
    const generationConfig: Record<string, unknown> = {
      temperature: settings.temperature,
    };
    if (includeThinking) {
      const thinkingConfig = buildThinkingConfig(model, thinkingLevel);
      if (thinkingConfig) {
        generationConfig.thinkingConfig = thinkingConfig;
      }
    }

    return {
      systemInstruction: {
        parts: [{ text: systemInstruction }],
      },
      contents: prunedContents,
      tools: [{ functionDeclarations: tools }],
      generationConfig,
    };
  };

  const sendRequest = async (body: Record<string, unknown>) => {
    return requestUrl({
      url,
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": settings.apiKey.trim(),
      },
      body: JSON.stringify(body),
      throw: false,
    });
  };

  let res = await sendRequest(buildBody(true));

  // Fallback: if a custom/older model rejects thinkingConfig, retry cleanly without it
  if (res.status === 400) {
    const textLower = (res.text || "").toLowerCase();
    if (textLower.includes("thinking") || textLower.includes("thinkingconfig")) {
      res = await sendRequest(buildBody(false));
    }
  }

  let data: GeminiGenerateResponse = {};
  try {
    data = res.json as GeminiGenerateResponse;
  } catch {
    throw new Error(`Gemini API 응답 파싱 실패 (HTTP ${res.status}): ${res.text}`);
  }

  if (res.status < 200 || res.status >= 300 || data.error) {
    const errMsg = data.error?.message || res.text || `HTTP ${res.status}`;
    throw new Error(`Gemini API 오류 (${res.status}): ${errMsg}`);
  }

  return data;
}

/**
 * Fetches all available models supporting `generateContent` from Gemini API (with pagination)
 * and merges them with built-in recommended models so newer/preview IDs are never lost.
 */
export async function fetchAvailableGeminiModels(
  apiKey: string,
  builtinModels: string[] = [],
  language: UiLanguage = "ko"
): Promise<{ fetched: string[]; merged: string[] }> {
  if (!apiKey.trim()) {
    throw new Error(getTranslations(language).apiKeyMissingError);
  }

  const collected: string[] = [];
  let pageToken: string | undefined = undefined;

  for (let page = 0; page < 6; page++) {
    const query = pageToken
      ? `pageSize=100&pageToken=${encodeURIComponent(pageToken)}`
      : "pageSize=100";

    const res = await requestUrl({
      url: `${GEMINI_BASE_URL}/models?${query}`,
      method: "GET",
      headers: {
        "x-goog-api-key": apiKey.trim(),
      },
      throw: false,
    });

    if (res.status < 200 || res.status >= 300) {
      const msg =
        (res.json as { error?: { message?: string } })?.error?.message ||
        res.text ||
        `HTTP ${res.status}`;
      throw new Error(`모델 목록 조회 실패 (${res.status}): ${msg}`);
    }

    const payload = res.json as {
      models?: Array<{
        name?: string;
        supportedGenerationMethods?: string[];
      }>;
      nextPageToken?: string;
    };

    const pageModels = (payload.models ?? [])
      .filter(
        (m) =>
          m.name &&
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes("generateContent")
      )
      .map((m) => (m.name as string).replace(/^models\//, ""))
      .filter((id) => id.includes("gemini"));

    collected.push(...pageModels);

    if (!payload.nextPageToken) break;
    pageToken = payload.nextPageToken;
  }

  const fetched = Array.from(new Set(collected));
  const merged = Array.from(new Set([...builtinModels, ...fetched]));
  return { fetched, merged };
}
