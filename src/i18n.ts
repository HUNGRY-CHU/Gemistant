import { UiLanguage } from "./types";

export interface OptionHelpInfo {
  title: string;
  role: string;
  increaseEffect: string[];
  decreaseEffect: string[];
  recommended: string;
}

export interface TranslationSet {
  // General
  assistantTitle: string;
  diffTabTitle: string;
  openAssistantCmd: string;
  askCurrentNoteCmd: string;
  openDiffTabCmd: string;

  // Header & Toolbar
  headerUsage: (inTokens: number, outTokens: number) => string;
  historyBtnLabel: string;
  newChatBtnLabel: string;
  settingsBtnLabel: string;
  attachNoteBtn: string;
  attachActiveBtn: string;
  dualModeOn: string;
  singleModeLabel: string;
  dualModeToggleTooltip: string;
  notePickerPlaceholder: string;

  // Composer & @ Mention
  composerPlaceholder: string;
  sendBtn: string;
  stopBtn: string;
  stoppingBtn: string;
  mentionHeader: string;
  mentionFolderBadge: string;
  mentionFileBadge: string;
  refFolderBadge: string;
  refFileBadge: string;

  // Empty State & Starters
  emptyTitle: string;
  emptyDesc: string;
  starterPrompts: string[];

  // Messages & Traces
  toolTracesSummary: (count: number) => string;
  actorOrch: string;
  actorExecResearch: string;
  actorExecEditor: string;
  emptyReplyText: string;
  cancelledReply: string;
  cancelledToolReply: string;
  maxStepsReached: (maxSteps: number) => string;
  tokenLine: (orchPart: string, execPart: string) => string;
  orchTokenLabel: string;
  execTokenLabel: string;
  processingText: string;
  connectingGemini: string;
  orchPlanning: (model: string) => string;
  assistantThinking: (model: string) => string;
  orchSynthesizing: (step: number, max: number) => string;
  subagentWorking: (roleLabel: string, model: string, step: number, max: number) => string;
  subagentToolRun: (roleLabel: string, toolName: string) => string;
  orchToolRun: (prefix: string, toolName: string) => string;
  roleResearchLabel: string;
  roleEditorLabel: string;

  // Proposals & Diff View
  badgeCreate: string;
  badgeEdit: string;
  statusPending: string;
  statusApplied: string;
  statusRejected: string;
  statusConflict: string;
  applyAllBtn: (count: number) => string;
  applyAllPendingBtn: (count: number) => string;
  openInMainTabBtn: string;
  openNoteBtn: string;
  applyBtn: string;
  rejectBtn: string;
  diffTabHeading: string;
  diffTabEmptyCount: string;
  diffTabCount: (total: number, pending: number) => string;
  diffTabEmptyDesc: string;

  // History Panel
  historyTitle: string;
  historyFolderLabel: (folder: string) => string;
  historySearchPlaceholder: string;
  historyNewChatBtn: string;
  historyLoading: string;
  historyNoMatch: string;
  historyEmpty: (folder: string) => string;
  historyCurrentBadge: string;
  historyDeleteTitle: string;
  historyMeta: (time: string, count: number) => string;
  historyDefaultTitle: string;
  historyBusyNotice: string;
  historyLoadError: string;
  historyDeletedNotice: string;

  // Notices & Errors
  noActiveNoteNotice: string;
  enterApiKeyNotice: string;
  appliedNotice: (path: string) => string;
  applyFailedNotice: (error: string) => string;
  fileNotFoundNotice: (path: string) => string;
  alreadyProcessedError: string;
  alreadyExistsError: string;
  sourceNotFoundError: string;
  conflictEditedError: string;
  apiKeyMissingError: string;
  modelsFetchEmptyNotice: string;
  modelsMergedNotice: (fetched: number, total: number) => string;
  defaultModelsRestoredNotice: string;
  orchModelSetNotice: (model: string) => string;
  execModelSetNotice: (model: string) => string;

  // Settings
  settingsHeading: string;
  languageSettingName: string;
  languageSettingDesc: string;
  languageSwitchBtn: string;
  apiKeyName: string;
  apiKeyDesc: string;
  showBtn: string;
  hideBtn: string;
  syncModelsName: string;
  syncModelsDesc: string;
  fetchModelsBtn: string;
  fetchingBtn: string;
  restoreDefaultsBtn: string;
  sectionModelRoles: string;
  dualModelName: string;
  dualModelDesc: string;
  orchModelNameDual: string;
  orchModelNameSingle: string;
  orchModelDesc: string;
  orchCustomName: string;
  orchCustomDesc: string;
  execModelName: string;
  execModelDesc: string;
  execCustomName: string;
  execCustomDesc: string;
  applyCustomBtn: string;
  orchThinkingName: string;
  orchThinkingDesc: string;
  execThinkingName: string;
  execThinkingDesc: string;
  thinkingOffOrch: string;
  thinkingOffExec: string;
  thinkingLow: string;
  thinkingLowRec: string;
  thinkingMedRec: string;
  thinkingMed: string;
  thinkingHighOrch: string;
  thinkingHigh: string;
  subStepsName: string;
  subStepsDesc: (val: number) => string;
  sectionTokenControl: string;
  pruneTurnsName: string;
  pruneTurnsDesc: (val: number) => string;
  readLinesName: string;
  readLinesDesc: (val: number) => string;
  maxToolStepsName: string;
  maxToolStepsDesc: (val: number) => string;
  autoOpenDiffName: string;
  autoOpenDiffDesc: string;
  includeActiveMetaName: string;
  includeActiveMetaDesc: string;
  temperatureName: string;
  temperatureDesc: (val: number) => string;
  customPromptName: string;
  customPromptDesc: string;
  customPromptPlaceholder: string;
  sectionHistoryStore: string;
  historyFolderName: string;
  historyFolderDesc: string;
  chooseFolderBtn: string;
  folderPickerPlaceholder: string;
  helpBtn: string;
  helpTooltip: (title: string) => string;
  helpModalRoleHeading: string;
  helpModalUpHeading: string;
  helpModalDownHeading: string;
  helpModalRecLabel: string;

  modelDescriptions: Record<string, string>;
  optionHelp: Record<string, OptionHelpInfo>;
}

const KO: TranslationSet = {
  assistantTitle: "어시스턴트",
  diffTabTitle: "수정안 Diff 비교",
  openAssistantCmd: "어시스턴트 사이드 뷰 열기",
  askCurrentNoteCmd: "현재 노트를 어시스턴트에 첨부해 열기",
  openDiffTabCmd: "수정안 Diff 비교 탭 열기",

  headerUsage: (inTokens, outTokens) =>
    `입력 ${inTokens.toLocaleString()} · 출력 ${outTokens.toLocaleString()}`,
  historyBtnLabel: "대화 목록",
  newChatBtnLabel: "새 대화",
  settingsBtnLabel: "설정 열기",
  attachNoteBtn: "+ 노트 첨부",
  attachActiveBtn: "+ 현재 노트",
  dualModeOn: "듀얼 모델 ON",
  singleModeLabel: "단일 모델",
  dualModeToggleTooltip: "클릭하여 오케스트레이션/실행 모델 분리 모드 전환",
  notePickerPlaceholder: "첨부할 노트 검색...",

  composerPlaceholder:
    "질문 또는 수정 요청 (@로 파일·폴더 호출, Enter 전송, Shift+Enter 줄바꿈)",
  sendBtn: "전송",
  stopBtn: "중단",
  stoppingBtn: "중단 중...",
  mentionHeader: "파일 또는 폴더 선택 (↑↓ 이동, Enter/탭 선택)",
  mentionFolderBadge: "폴더",
  mentionFileBadge: "노트",
  refFolderBadge: "폴더",
  refFileBadge: "노트",

  emptyTitle: "보관함 AI 어시스턴트",
  emptyDesc:
    "입력창에 @ 를 입력해 파일이나 폴더를 바로 지정할 수 있습니다. 모든 수정은 Diff 확인 후 승인해야 반영됩니다.",
  starterPrompts: [
    "현재 열린 노트의 핵심 내용을 요약해줘",
    "현재 노트의 오탈자와 문장 흐름을 개선할 수정안을 제안해줘",
    "최근 작성한 노트들에서 관련된 주제와 연결할 링크를 찾아줘",
  ],

  toolTracesSummary: (count) => `작업/도구 실행 기록 (${count}건)`,
  actorOrch: "[오케]",
  actorExecResearch: "[실행:연구]",
  actorExecEditor: "[실행:편집]",
  emptyReplyText: "(응답 텍스트가 없습니다.)",
  cancelledReply: "요청이 사용자에 의해 중단되었습니다.",
  cancelledToolReply: "도구 실행 중 요청이 중단되었습니다.",
  maxStepsReached: (maxSteps) =>
    `최대 도구 호출 횟수(${maxSteps}단계)에 도달했습니다. 지금까지의 결과를 확인하거나 추가 지시를 입력해 주세요.`,
  tokenLine: (orchPart, execPart) => {
    const parts = [orchPart, execPart].filter(Boolean);
    return `토큰(In/Out): ${parts.join(" · ")}`;
  },
  orchTokenLabel: "오케",
  execTokenLabel: "실행",
  processingText: "처리 중...",
  connectingGemini: "Gemini 연결 중...",
  orchPlanning: (model) => `${model} 계획 수립 중...`,
  assistantThinking: (model) => `${model} 생각 중...`,
  orchSynthesizing: (step, max) => `다음 단계 종합 중... (${step}/${max})`,
  subagentWorking: (roleLabel, model, step, max) =>
    `[실행:${roleLabel}] ${model} 작업 중... (${step}/${max})`,
  subagentToolRun: (roleLabel, toolName) =>
    `[실행:${roleLabel}] 도구 실행: ${toolName}`,
  orchToolRun: (prefix, toolName) => `${prefix} 도구 실행: ${toolName}`,
  roleResearchLabel: "연구",
  roleEditorLabel: "편집",

  badgeCreate: "새 노트",
  badgeEdit: "수정",
  statusPending: "확인 대기",
  statusApplied: "적용됨",
  statusRejected: "거절됨",
  statusConflict: "충돌",
  applyAllBtn: (count) => `모든 수정안 적용 (${count}건)`,
  applyAllPendingBtn: (count) => `대기 수정안 모두 적용 (${count}건)`,
  openInMainTabBtn: "메인 탭에서 크게 보기",
  openNoteBtn: "원본 노트 열기",
  applyBtn: "적용",
  rejectBtn: "거절",
  diffTabHeading: "노트 수정안 Diff 비교",
  diffTabEmptyCount: "대기 중인 수정 제안이 없습니다.",
  diffTabCount: (total, pending) => `전체 ${total}건 · 확인 대기 ${pending}건`,
  diffTabEmptyDesc:
    "사이드 뷰 어시스턴트가 수정안을 제안하면 이곳에서 넓은 화면으로 비교하고 적용할 수 있습니다.",

  historyTitle: "저장된 대화 목록",
  historyFolderLabel: (folder) => `저장 폴더: ${folder}`,
  historySearchPlaceholder: "대화 제목 또는 내용 검색...",
  historyNewChatBtn: "+ 새 대화",
  historyLoading: "대화 목록을 불러오는 중...",
  historyNoMatch: "검색 조건에 맞는 대화가 없습니다.",
  historyEmpty: (folder) =>
    `아직 저장된 대화가 없습니다. 대화를 시작하면 '${folder}' 폴더에 자동 저장됩니다.`,
  historyCurrentBadge: "현재 대화",
  historyDeleteTitle: "삭제",
  historyMeta: (time, count) => `${time} · 메시지 ${count}개`,
  historyDefaultTitle: "새 대화",
  historyBusyNotice: "현재 응답 생성이 끝난 뒤 대화를 전환해 주세요.",
  historyLoadError: "대화 파일을 불러오지 못했습니다.",
  historyDeletedNotice: "대화가 휴지통으로 이동되었습니다.",

  noActiveNoteNotice: "현재 열려 있는 노트가 없습니다.",
  enterApiKeyNotice: "먼저 설정에서 Gemini API 키를 입력해 주세요.",
  appliedNotice: (path) => `적용 완료: ${path}`,
  applyFailedNotice: (error) => `적용 실패: ${error}`,
  fileNotFoundNotice: (path) => `파일을 찾을 수 없습니다: ${path}`,
  alreadyProcessedError: "이미 처리된 제안입니다.",
  alreadyExistsError: "동일한 경로의 파일이 이미 존재합니다.",
  sourceNotFoundError: "원본 노트를 찾을 수 없습니다(이동 또는 삭제됨).",
  conflictEditedError:
    "제안 생성 이후 노트가 수동으로 수정되었습니다. 충돌을 막기 위해 적용을 중단했습니다.",
  apiKeyMissingError:
    "Gemini API 키가 설정되지 않았습니다. 플러그인 설정에서 입력해 주세요.",
  modelsFetchEmptyNotice: "사용 가능한 Gemini 모델을 찾지 못했습니다.",
  modelsMergedNotice: (fetched, total) =>
    `API 모델 ${fetched}개를 불러와 기본 추천 모델과 병합했습니다 (총 ${total}개).`,
  defaultModelsRestoredNotice:
    "기본 추천 모델 목록(Carbon, Neon, Hydrogen 등)을 복원했습니다.",
  orchModelSetNotice: (model) =>
    `오케스트레이션 모델이 ${model}(으)로 설정되었습니다.`,
  execModelSetNotice: (model) =>
    `실행 모델이 ${model}(으)로 설정되었습니다.`,

  settingsHeading: "Gemistant (Gemini Vault Assistant) 설정",
  languageSettingName: "인터페이스 언어 (Language)",
  languageSettingDesc:
    "플러그인 UI와 모든 옵션 설명을 한국어 또는 영어로 전환합니다. (현재: 한국어)",
  languageSwitchBtn: "Switch to English",
  apiKeyName: "Gemini API 키",
  apiKeyDesc:
    "Google AI Studio에서 발급받은 API 키입니다. 로컬 data.json에만 저장됩니다.",
  showBtn: "보기",
  hideBtn: "숨기기",
  syncModelsName: "사용 가능 모델 목록 동기화",
  syncModelsDesc:
    "API 키로 조회 가능한 모델 목록을 가져와 기본 추천 모델(Carbon, Neon, Hydrogen 등)과 병합합니다.",
  fetchModelsBtn: "목록 불러오기",
  fetchingBtn: "조회 중...",
  restoreDefaultsBtn: "기본 목록 복원",
  sectionModelRoles: "모델 역할 분리 (오케스트레이션 vs 실행)",
  dualModelName: "듀얼 모델 모드 (오케스트레이션 / 실행 분리)",
  dualModelDesc:
    "켜면 오케스트레이터가 계획을 세우고, 대량 노트 읽기·요약·Diff 패치 작성은 실행 모델(서브에이전트)에 위임합니다.",
  orchModelNameDual: "오케스트레이션 모델 (계획·판단·종합)",
  orchModelNameSingle: "기본 모델 (단일 모드)",
  orchModelDesc:
    "사용자 대화, 작업 분배, 최종 답변 작성을 담당합니다. Carbon 또는 Neon 같은 상위 모델을 권장합니다.",
  orchCustomName: "오케스트레이션 모델 ID 직접 입력",
  orchCustomDesc:
    "목록에 없는 모델 ID를 입력한 뒤 [적용]을 누르면 목록에도 추가됩니다.",
  execModelName: "실행 모델 (노트 탐색·요약·편집 제안)",
  execModelDesc:
    "긴 노트 원문을 읽고 핵심을 추출하거나 Diff 수정안을 생성하는 워커 모델입니다.",
  execCustomName: "실행 모델 ID 직접 입력",
  execCustomDesc:
    "목록에 없는 모델 ID를 입력한 뒤 [적용]을 누르면 목록에도 추가됩니다.",
  applyCustomBtn: "적용",
  orchThinkingName: "오케스트레이션 추론 깊이 (Thinking Level)",
  orchThinkingDesc: "계획 및 종합 단계의 내부 추론 깊이를 설정합니다.",
  execThinkingName: "실행 모델 추론 깊이 (Thinking Level)",
  execThinkingDesc:
    "실행 워커는 off 또는 low가 속도와 비용 면에서 가장 효율적입니다.",
  thinkingOffOrch: "off (최소 비용)",
  thinkingOffExec: "off (최고 속도·최저 비용)",
  thinkingLow: "low",
  thinkingLowRec: "low (권장: 균형)",
  thinkingMedRec: "medium (권장)",
  thinkingMed: "medium",
  thinkingHighOrch: "high (복잡한 설계)",
  thinkingHigh: "high",
  subStepsName: "실행 서브에이전트 최대 단계 수",
  subStepsDesc: (val) =>
    `현재값: ${val}단계 (위임 1회당 실행 모델의 최대 도구 호출 횟수)`,
  sectionTokenControl: "토큰 절감 및 에이전트 제어",
  pruneTurnsName: "최근 대화 원문 유지 턴 수",
  pruneTurnsDesc: (val) =>
    `현재값: ${val}턴 (오래된 노트 읽기 결과를 자동 축약해 입력 토큰 절감)`,
  readLinesName: "1회 read_note 최대 줄 수",
  readLinesDesc: (val) => `현재값: ${val}줄 (노트 1회 읽기 상한)`,
  maxToolStepsName: "오케스트레이터 최대 호출 단계",
  maxToolStepsDesc: (val) =>
    `현재값: ${val}단계 (질문 1회당 최대 반복 한도)`,
  autoOpenDiffName: "수정 제안 시 메인 Diff 탭 자동 열기",
  autoOpenDiffDesc:
    "켜면 AI가 수정안을 제안할 때 메인 편집 영역의 넓은 Diff 비교 탭을 자동으로 엽니다. (꺼도 카드의 버튼으로 언제든 열 수 있습니다.)",
  includeActiveMetaName: "현재 열린 노트 경로 자동 전달",
  includeActiveMetaDesc:
    "활성 노트의 본문이 아닌 경로 정보만 시스템 프롬프트에 가볍게 포함합니다.",
  temperatureName: "Temperature",
  temperatureDesc: (val) =>
    `현재값: ${val} (낮을수록 정확·일관, 높을수록 창의적)`,
  customPromptName: "사용자 추가 지침 (System Prompt)",
  customPromptDesc:
    "노트 작성 스타일, 태그 규칙 등 어시스턴트가 항상 따를 규칙을 입력하세요.",
  customPromptPlaceholder:
    "예: 새 노트를 만들 때는 항상 created 날짜와 tags 프론트매터를 포함해줘.",
  sectionHistoryStore: "대화 기록 저장소",
  historyFolderName: "대화 기록 저장 폴더",
  historyFolderDesc:
    "대화 목록을 볼트 내에 .md 파일로 자동 저장할 폴더 경로입니다 (예: Gemini Chats).",
  chooseFolderBtn: "폴더 선택",
  folderPickerPlaceholder: "대화 기록을 저장할 폴더 선택...",
  helpBtn: "설명",
  helpTooltip: (title) => `${title} 자세히 보기`,
  helpModalRoleHeading: "무슨 역할을 하나요?",
  helpModalUpHeading: "값을 올리면 (↑)",
  helpModalDownHeading: "값을 낮추면 (↓)",
  helpModalRecLabel: "추천 설정: ",

  modelDescriptions: {
    "gemini-4-carbon": "최고 추론 성능 (오케스트레이션 추천)",
    "gemini-4-neon": "고지능 · 고속 작업 (고급 오케스트레이션/실행)",
    "gemini-4-hydrogen": "고효율 · 저비용 (실행 모델 추천)",
    "gemini-3.8-flash": "범용 빠른 에이전트",
    "gemini-3.1-pro": "고성능 추론 (이전 세대)",
    "gemini-2.5-pro": "안정형 추론 (레거시)",
    "gemini-2.5-flash": "경량 빠른 모델 (레거시)",
  },
  optionHelp: {
    dualModel: {
      title: "듀얼 모델 모드 (오케스트레이션 / 실행 분리)",
      role: "작업을 두 역할로 나눕니다. 오케스트레이션 모델(고지능)이 계획을 세우고 대화를 종합하며, 대량 노트 읽기·요약·Diff 패치 생성은 실행 모델(고속·저비용)에 위임합니다.",
      increaseEffect: [
        "ON: 긴 노트 본문이 오케스트레이터 대화 기록에 쌓이지 않아 멀티턴 비용을 크게 줄일 수 있습니다.",
        "ON: 상위 추론 모델(Carbon/Neon)을 오케스트레이터로 두고 실행은 경량 모델(Hydrogen/Flash)로 분리할 수 있습니다.",
      ],
      decreaseEffect: [
        "OFF: 단일 모델이 탐색·읽기·수정 제안을 모두 직접 수행합니다. 아주 단순한 1회성 질문에는 호출 단계가 줄어 더 빠를 수 있습니다.",
      ],
      recommended: "ON (노트 여러 개를 읽거나 편집하는 일반 작업에 권장)",
    },
    models: {
      title: "오케스트레이션 모델 vs 실행 모델 선택",
      role: "오케스트레이션 모델은 작업 분배와 최종 판단을 담당하고, 실행 모델은 서브에이전트로서 실제 노트를 읽고 수정 패치를 만듭니다.",
      increaseEffect: [
        "더 높은 성능 모델(예: gemini-4-carbon, gemini-4-neon)을 오케스트레이션에 두면 복합 지시 이해력, 노트 간 연결 분석, 정확한 위임 판단력이 올라갑니다.",
        "실행 모델도 높은 모델을 쓰면 복잡한 편집 정확도가 올라가지만 토큰 단가가 높아집니다.",
      ],
      decreaseEffect: [
        "더 가벼운 모델(예: gemini-4-hydrogen, gemini-3.8-flash)을 실행 모델에 두면 대량 노트 읽기·패치 생성 속도가 빠르고 API 비용이 크게 낮아집니다.",
      ],
      recommended:
        "오케스트레이션: gemini-4-carbon (또는 gemini-4-neon) / 실행: gemini-4-hydrogen (또는 gemini-3.8-flash)",
    },
    thinkingLevel: {
      title: "추론 깊이 (Thinking Level)",
      role: "모델이 답변이나 도구 호출을 결정하기 전에 내부적으로 사고(추론 토큰 생성)하는 깊이를 조절합니다.",
      increaseEffect: [
        "medium / high: 복잡한 노트 구조 정리, 여러 노트의 모순 비교, 까다로운 조건부 편집에서 정확도가 높아집니다.",
        "단점: 추론 토큰 과금과 응답 대기 시간이 늘어납니다.",
      ],
      decreaseEffect: [
        "off / low: 응답 속도가 가장 빠르고 토큰 비용이 최소화됩니다.",
        "단점: 복잡한 다단계 작업에서는 실수가 늘 수 있습니다.",
      ],
      recommended: "오케스트레이션: medium / 실행 모델: low 또는 off",
    },
    maxSubagentSteps: {
      title: "실행 서브에이전트 최대 단계 수",
      role: "오케스트레이터가 연구(delegate_research)나 편집(delegate_edit)을 한 번 위임했을 때, 실행 모델이 도구를 연속 호출할 수 있는 최대 횟수입니다.",
      increaseEffect: [
        "값을 올리면(예: 10~15): 긴 노트를 여러 구간으로 나눠 끝까지 읽거나, 편집 패치 매칭 오류를 스스로 여러 번 재시도해 성공률이 높아집니다.",
        "단점: 실행 모델이 길을 헤맬 경우 API 호출 수와 토큰 소모가 늘어납니다.",
      ],
      decreaseEffect: [
        "값을 낮추면(예: 2~4): 실행 모델의 작업 시간과 비용 상한을 타이트하게 제한합니다.",
        "단점: 노트가 길거나 수정할 곳이 많으면 작업을 끝내기 전에 중단될 수 있습니다.",
      ],
      recommended: "6 ~ 8단계 (긴 노트 위주면 10~12단계)",
    },
    pruneKeepRecentTurns: {
      title: "최근 대화 원문 유지 턴 수",
      role: "대화가 길어질 때, 지정한 최근 N턴보다 오래된 read_note / search_notes 결과 원문을 다음 API 요청에서 짧은 요약 표시로 자동 치환합니다. (UI 화면의 대화 내용은 그대로 남습니다.)",
      increaseEffect: [
        "값을 올리면(예: 4~6): 이전 턴에 읽었던 노트 본문을 오래 기억하므로 같은 노트를 다시 읽는 횟수가 줄어듭니다.",
        "단점: 대화가 이어질수록 매 턴 전송되는 입력 토큰이 크게 불어납니다.",
      ],
      decreaseEffect: [
        "값을 낮추면(예: 1~2): 과거에 읽은 노트 본문을 즉시 덜어내어 멀티턴 대화의 입력 토큰 비용을 대폭 절감합니다.",
        "단점: 아주 예전 턴에서 읽었던 세부 문장이 다시 필요해지면 AI가 read_note를 한 번 더 호출할 수 있습니다.",
      ],
      recommended: "2턴 (비용 절약 최우선 시 1턴)",
    },
    maxReadLines: {
      title: "1회 read_note 최대 줄 수",
      role: "AI가 read_note 도구로 노트를 읽을 때 한 번의 호출로 가져올 수 있는 최대 줄 수 상한입니다.",
      increaseEffect: [
        "값을 올리면(예: 350~500): 긴 노트를 한두 번 만에 통째로 읽을 수 있어 도구 호출 왕복 횟수와 대기 시간이 줄어듭니다.",
        "단점: 필요 없는 부분까지 함께 읽어 불필요한 입력 토큰이 늘어날 수 있습니다.",
      ],
      decreaseEffect: [
        "값을 낮추면(예: 50~150): get_note_outline으로 헤딩을 확인한 뒤 필요한 구간만 정밀하게 읽도록 강제해 토큰을 절약합니다.",
        "단점: 노트 전체를 훑어야 할 때 여러 번 나눠 읽어야 하므로 단계 수가 늘어납니다.",
      ],
      recommended: "200줄 (긴 문서 요약 위주면 300~400줄)",
    },
    maxToolSteps: {
      title: "오케스트레이터 최대 호출 단계",
      role: "사용자 질문 1회당 오케스트레이션 모델이 도구 호출/위임을 반복할 수 있는 최대 횟수(안전장치)입니다.",
      increaseEffect: [
        "값을 올리면(예: 15~20): 여러 노트를 차례대로 검색·조사하고 여러 노트에 걸친 수정안을 만드는 복합 작업을 끝까지 마칠 수 있습니다.",
        "단점: 작업이 길어질 때 API 비용 상한이 커집니다.",
      ],
      decreaseEffect: [
        "값을 낮추면(예: 3~6): 예상치 못한 반복 호출이나 과도한 비용 발생을 빠르게 차단합니다.",
        "단점: 복합 작업 도중 '최대 도구 호출 횟수에 도달했습니다' 메시지와 함께 멈출 수 있습니다.",
      ],
      recommended: "10단계 (복합 리팩토링 작업이 많다면 12~15단계)",
    },
    temperature: {
      title: "Temperature (창의성 / 무작위성)",
      role: "모델이 다음 토큰을 선택할 때의 무작위성 정도(0.0 ~ 1.0)를 조절합니다.",
      increaseEffect: [
        "값을 올리면(0.6 ~ 1.0): 브레인스토밍, 글쓰기 아이디어, 다양한 표현 생성에서 더 창의적이고 다채로운 문장이 나옵니다.",
        "단점: 노트 원문의 old_text를 글자 하나 틀리지 않고 그대로 인용해야 하는 Diff 패치 정확도가 떨어질 수 있습니다.",
      ],
      decreaseEffect: [
        "값을 낮추면(0.0 ~ 0.3): 지시사항을 일관되게 따르고 노트 원문을 정확히 인용해 수정 제안 성공률이 매우 높아집니다.",
        "단점: 자유로운 창작 글쓰기에서는 문체가 다소 정형화될 수 있습니다.",
      ],
      recommended: "0.2 (노트 편집·정확도 위주), 창작 글쓰기 위주라면 0.5~0.7",
    },
    chatHistoryFolder: {
      title: "대화 기록 저장 폴더",
      role: "AI와 나눈 대화 내역과 세션 상태를 보관함(Vault) 내 마크다운(.md) 파일로 자동 저장할 폴더입니다. 이 폴더를 지정해 두면 사이드 뷰의 [대화 목록]에서 이전 대화를 다시 불러오거나 이어서 대화할 수 있습니다.",
      increaseEffect: [
        "보관함 내 폴더에 저장되므로 옵시디언 Sync, Google Drive, Syncthing 등으로 데스크톱과 안드로이드 간 대화 내역을 그대로 동기화할 수 있습니다.",
        "이 폴더에 저장된 대화 로그는 일반 search_notes / list_files 검색 대상에서 자동 제외되어 AI가 대화 기록을 일반 노트로 착각하지 않습니다.",
      ],
      decreaseEffect: [
        "폴더 경로를 바꾸면 이후 새 대화부터 변경된 폴더에 저장됩니다. 기존 대화 파일을 새 폴더로 옮기면 대화 목록에 바로 다시 나타납니다.",
      ],
      recommended: "Gemini Chats (또는 _AI/Chats 처럼 별도 관리 폴더)",
    },
  },
};

const EN: TranslationSet = {
  assistantTitle: "Assistant",
  diffTabTitle: "Diff Review",
  openAssistantCmd: "Open Assistant side view",
  askCurrentNoteCmd: "Ask Assistant about current note",
  openDiffTabCmd: "Open Diff Review tab",

  headerUsage: (inTokens, outTokens) =>
    `In ${inTokens.toLocaleString()} · Out ${outTokens.toLocaleString()}`,
  historyBtnLabel: "Conversations",
  newChatBtnLabel: "New Chat",
  settingsBtnLabel: "Settings",
  attachNoteBtn: "+ Attach Note",
  attachActiveBtn: "+ Active Note",
  dualModeOn: "Dual Model ON",
  singleModeLabel: "Single Model",
  dualModeToggleTooltip: "Toggle Orchestrator / Execution model separation",
  notePickerPlaceholder: "Search notes to attach...",

  composerPlaceholder:
    "Ask or request edits (@ for files/folders, Enter to send, Shift+Enter for newline)",
  sendBtn: "Send",
  stopBtn: "Stop",
  stoppingBtn: "Stopping...",
  mentionHeader: "Select file or folder (↑↓ navigate, Enter/Tab select)",
  mentionFolderBadge: "Folder",
  mentionFileBadge: "Note",
  refFolderBadge: "Folder",
  refFileBadge: "Note",

  emptyTitle: "Vault AI Assistant",
  emptyDesc:
    "Type @ to reference specific notes or folders. Proposed edits are shown as reviewable Diffs and only saved after you approve them.",
  starterPrompts: [
    "Summarize the key points of the active note",
    "Suggest typo and clarity improvements for the active note",
    "Find related recent notes and suggest links to connect them",
  ],

  toolTracesSummary: (count) => `Tool Activity (${count})`,
  actorOrch: "[Orch]",
  actorExecResearch: "[Exec:Research]",
  actorExecEditor: "[Exec:Editor]",
  emptyReplyText: "(No response text returned.)",
  cancelledReply: "Request cancelled by user.",
  cancelledToolReply: "Request cancelled during tool execution.",
  maxStepsReached: (maxSteps) =>
    `Reached maximum orchestrator steps (${maxSteps}). Review the progress above or send a follow-up instruction.`,
  tokenLine: (orchPart, execPart) => {
    const parts = [orchPart, execPart].filter(Boolean);
    return `Tokens (In/Out): ${parts.join(" · ")}`;
  },
  orchTokenLabel: "Orch",
  execTokenLabel: "Exec",
  processingText: "Working...",
  connectingGemini: "Connecting to Gemini...",
  orchPlanning: (model) => `Planning with ${model}...`,
  assistantThinking: (model) => `Thinking (${model})...`,
  orchSynthesizing: (step, max) => `Synthesizing next step... (${step}/${max})`,
  subagentWorking: (roleLabel, model, step, max) =>
    `[Exec:${roleLabel}] ${model} working... (${step}/${max})`,
  subagentToolRun: (roleLabel, toolName) =>
    `[Exec:${roleLabel}] Running ${toolName}`,
  orchToolRun: (prefix, toolName) => `${prefix} Running ${toolName}`,
  roleResearchLabel: "Research",
  roleEditorLabel: "Editor",

  badgeCreate: "New Note",
  badgeEdit: "Edit",
  statusPending: "Pending",
  statusApplied: "Applied",
  statusRejected: "Rejected",
  statusConflict: "Conflict",
  applyAllBtn: (count) => `Apply All (${count})`,
  applyAllPendingBtn: (count) => `Apply All Pending (${count})`,
  openInMainTabBtn: "Open in Main Tab",
  openNoteBtn: "Open Note",
  applyBtn: "Apply",
  rejectBtn: "Reject",
  diffTabHeading: "Note Edit Diff Review",
  diffTabEmptyCount: "No pending edit proposals.",
  diffTabCount: (total, pending) => `${total} total · ${pending} pending`,
  diffTabEmptyDesc:
    "When the side-view assistant proposes edits, you can review and apply them here in a wider view.",

  historyTitle: "Saved Conversations",
  historyFolderLabel: (folder) => `Folder: ${folder}`,
  historySearchPlaceholder: "Search conversations...",
  historyNewChatBtn: "+ New Chat",
  historyLoading: "Loading conversations...",
  historyNoMatch: "No conversations match your search.",
  historyEmpty: (folder) =>
    `No saved conversations yet. Chats are automatically saved in '${folder}'.`,
  historyCurrentBadge: "Current",
  historyDeleteTitle: "Delete",
  historyMeta: (time, count) => `${time} · ${count} messages`,
  historyDefaultTitle: "New Chat",
  historyBusyNotice: "Please wait for the current response to finish before switching chats.",
  historyLoadError: "Failed to load conversation file.",
  historyDeletedNotice: "Conversation moved to Trash.",

  noActiveNoteNotice: "No note is currently open.",
  enterApiKeyNotice: "Please enter your Gemini API key in Settings first.",
  appliedNotice: (path) => `Applied changes to ${path}`,
  applyFailedNotice: (error) => `Failed to apply: ${error}`,
  fileNotFoundNotice: (path) => `File not found: ${path}`,
  alreadyProcessedError: "This proposal has already been processed.",
  alreadyExistsError: "A file already exists at that path.",
  sourceNotFoundError: "Original note not found (moved or deleted).",
  conflictEditedError:
    "The note was modified manually after this proposal was created. Aborted to prevent overwriting your changes.",
  apiKeyMissingError:
    "Gemini API key is not configured. Please add it in plugin settings.",
  modelsFetchEmptyNotice: "No available Gemini models were found.",
  modelsMergedNotice: (fetched, total) =>
    `Fetched ${fetched} models from the API and merged with built-in presets (${total} total).`,
  defaultModelsRestoredNotice:
    "Restored built-in recommended models (Carbon, Neon, Hydrogen, etc.).",
  orchModelSetNotice: (model) => `Orchestrator model set to ${model}.`,
  execModelSetNotice: (model) => `Execution model set to ${model}.`,

  settingsHeading: "Gemistant (Gemini Vault Assistant) Settings",
  languageSettingName: "Interface Language",
  languageSettingDesc:
    "Switch the plugin UI and all option descriptions between English and Korean. (Current: English)",
  languageSwitchBtn: "한국어로 전환",
  apiKeyName: "Gemini API Key",
  apiKeyDesc:
    "Your Google AI Studio API key. Stored locally in data.json only.",
  showBtn: "Show",
  hideBtn: "Hide",
  syncModelsName: "Sync Available Models",
  syncModelsDesc:
    "Fetch models enabled for your API key and merge them with built-in presets (Carbon, Neon, Hydrogen, etc.).",
  fetchModelsBtn: "Fetch Models",
  fetchingBtn: "Fetching...",
  restoreDefaultsBtn: "Restore Defaults",
  sectionModelRoles: "Model Role Separation (Orchestration vs Execution)",
  dualModelName: "Dual-Model Mode (Orchestrator / Execution Split)",
  dualModelDesc:
    "When enabled, the Orchestrator plans and synthesizes answers while delegating bulky note reading and Diff patch drafting to a faster Execution subagent.",
  orchModelNameDual: "Orchestrator Model (Planning & Synthesis)",
  orchModelNameSingle: "Primary Model (Single-Model Mode)",
  orchModelDesc:
    "Handles conversation, task delegation, and final answers. Higher-reasoning models like Carbon or Neon are recommended.",
  orchCustomName: "Custom Orchestrator Model ID",
  orchCustomDesc:
    "Enter any model ID not listed above and click Apply to select and add it to the dropdown.",
  execModelName: "Execution Model (Reading, Summarizing & Patching)",
  execModelDesc:
    "Worker model used by subagents to read long notes and draft surgical Diff edits.",
  execCustomName: "Custom Execution Model ID",
  execCustomDesc:
    "Enter any model ID not listed above and click Apply to select and add it to the dropdown.",
  applyCustomBtn: "Apply",
  orchThinkingName: "Orchestrator Thinking Level",
  orchThinkingDesc: "Controls reasoning depth during planning and synthesis.",
  execThinkingName: "Execution Thinking Level",
  execThinkingDesc:
    "Using off or low for execution workers keeps latency and cost low.",
  thinkingOffOrch: "off (Lowest cost)",
  thinkingOffExec: "off (Fastest & lowest cost)",
  thinkingLow: "low",
  thinkingLowRec: "low (Recommended balance)",
  thinkingMedRec: "medium (Recommended)",
  thinkingMed: "medium",
  thinkingHighOrch: "high (Complex planning)",
  thinkingHigh: "high",
  subStepsName: "Max Execution Subagent Steps",
  subStepsDesc: (val) =>
    `Current: ${val} steps (max tool calls per delegated subagent task)`,
  sectionTokenControl: "Token Savings & Agent Controls",
  pruneTurnsName: "Keep Recent Turns Unpruned",
  pruneTurnsDesc: (val) =>
    `Current: ${val} turns (older read_note/search_notes payloads are summarized before sending to API)`,
  readLinesName: "Max Lines per read_note Call",
  readLinesDesc: (val) =>
    `Current: ${val} lines (upper limit per single read_note call)`,
  maxToolStepsName: "Max Orchestrator Steps",
  maxToolStepsDesc: (val) =>
    `Current: ${val} steps (safety limit per user message)`,
  autoOpenDiffName: "Auto-Open Main Diff Tab on Proposals",
  autoOpenDiffDesc:
    "Automatically opens the wider Diff Review tab in the main workspace whenever the AI proposes edits. (You can always open it manually from any proposal card.)",
  includeActiveMetaName: "Include Active Note Path Automatically",
  includeActiveMetaDesc:
    "Sends only the active note's file path (not its body) in the system prompt.",
  temperatureName: "Temperature",
  temperatureDesc: (val) =>
    `Current: ${val} (lower = more accurate & deterministic, higher = more creative)`,
  customPromptName: "Custom Instructions (System Prompt)",
  customPromptDesc:
    "Add persistent rules for note formatting, frontmatter conventions, or writing style.",
  customPromptPlaceholder:
    "e.g., Always include created date and tags frontmatter when creating new notes.",
  sectionHistoryStore: "Conversation History Storage",
  historyFolderName: "Conversation History Folder",
  historyFolderDesc:
    "Vault folder where conversations are saved as .md files (e.g., Gemini Chats).",
  chooseFolderBtn: "Choose Folder",
  folderPickerPlaceholder: "Select a folder for saved conversations...",
  helpBtn: "Explain",
  helpTooltip: (title) => `Learn more about ${title}`,
  helpModalRoleHeading: "What does this do?",
  helpModalUpHeading: "When raised (↑)",
  helpModalDownHeading: "When lowered (↓)",
  helpModalRecLabel: "Recommended: ",

  modelDescriptions: {
    "gemini-4-carbon": "Flagship reasoning (Best for Orchestrator)",
    "gemini-4-neon": "High-intelligence fast agent",
    "gemini-4-hydrogen": "Fast & cost-efficient (Best for Execution)",
    "gemini-3.8-flash": "General fast agent",
    "gemini-3.1-pro": "High reasoning (Prev gen)",
    "gemini-2.5-pro": "Stable reasoning (Legacy)",
    "gemini-2.5-flash": "Lightweight fast model (Legacy)",
  },
  optionHelp: {
    dualModel: {
      title: "Dual-Model Mode (Orchestrator / Execution Split)",
      role: "Splits work across two models: a high-reasoning Orchestrator plans tasks and synthesizes answers, while a faster, lower-cost Execution subagent handles bulky note reading and surgical Diff drafting.",
      increaseEffect: [
        "ON: Raw note contents stay inside short-lived subagent runs instead of piling up in the main conversation history, cutting multi-turn token costs.",
        "ON: Lets you pair a flagship model (Carbon/Neon) for planning with an efficient model (Hydrogen/Flash) for heavy lifting.",
      ],
      decreaseEffect: [
        "OFF: A single model handles search, reading, and editing directly. Can be slightly faster for simple one-shot questions.",
      ],
      recommended: "ON (Best for multi-note research and editing workflows)",
    },
    models: {
      title: "Orchestrator vs Execution Model Selection",
      role: "The Orchestrator coordinates tasks and communicates with you; the Execution model acts as a worker subagent that reads notes and generates edit patches.",
      increaseEffect: [
        "Using a stronger Orchestrator (e.g., gemini-4-carbon or gemini-4-neon) improves complex instruction following, cross-note synthesis, and delegation accuracy.",
        "Using a stronger Execution model improves tricky edit accuracy at a higher token rate.",
      ],
      decreaseEffect: [
        "Using a lighter Execution model (e.g., gemini-4-hydrogen or gemini-3.8-flash) lowers API costs and speeds up bulk reading and patching.",
      ],
      recommended:
        "Orchestrator: gemini-4-carbon (or gemini-4-neon) / Execution: gemini-4-hydrogen (or gemini-3.8-flash)",
    },
    thinkingLevel: {
      title: "Thinking Level",
      role: "Controls how deeply the model reasons internally before producing an answer or calling tools.",
      increaseEffect: [
        "medium / high: Improves accuracy on complex restructuring, cross-note comparisons, and multi-condition edits.",
        "Trade-off: Consumes more thinking tokens and increases response latency.",
      ],
      decreaseEffect: [
        "off / low: Fastest responses and lowest token cost.",
        "Trade-off: May miss subtler nuances in complex multi-step tasks.",
      ],
      recommended: "Orchestrator: medium / Execution: low or off",
    },
    maxSubagentSteps: {
      title: "Max Execution Subagent Steps",
      role: "Maximum number of tool calls an Execution subagent can make within a single delegated research or edit task.",
      increaseEffect: [
        "Higher (10–15): Allows reading long notes in multiple chunks and retrying patch matching if an initial edit fails.",
        "Trade-off: Increases upper bound on API calls if a subagent gets stuck.",
      ],
      decreaseEffect: [
        "Lower (2–4): Tightly caps subagent runtime and token spend.",
        "Trade-off: Long notes or multi-section edits may stop early before finishing.",
      ],
      recommended: "6–8 steps (10–12 for very long notes)",
    },
    pruneKeepRecentTurns: {
      title: "Keep Recent Turns Unpruned",
      role: "When conversations grow long, older read_note and search_notes tool payloads beyond the last N turns are replaced with brief placeholders in API requests (your chat UI remains unchanged).",
      increaseEffect: [
        "Higher (4–6): Model retains verbatim note text across more turns without re-reading.",
        "Trade-off: Input token usage grows rapidly over long chats.",
      ],
      decreaseEffect: [
        "Lower (1–2): Aggressively strips stale note text from older turns, saving substantial input tokens.",
        "Trade-off: The model may re-call read_note if it needs an exact quote from much earlier in the chat.",
      ],
      recommended: "2 turns (1 turn for maximum token savings)",
    },
    maxReadLines: {
      title: "Max Lines per read_note Call",
      role: "Caps how many lines the AI can fetch in a single read_note call.",
      increaseEffect: [
        "Higher (350–500): Reads long notes in fewer round-trips, reducing latency.",
        "Trade-off: May load irrelevant sections and increase input tokens.",
      ],
      decreaseEffect: [
        "Lower (50–150): Encourages checking headings with get_note_outline first and reading only targeted line ranges.",
        "Trade-off: Requires more tool steps when scanning an entire long note.",
      ],
      recommended: "200 lines (300–400 for frequent full-note summaries)",
    },
    maxToolSteps: {
      title: "Max Orchestrator Steps",
      role: "Safety cap on how many tool/delegation rounds the Orchestrator can run per user message.",
      increaseEffect: [
        "Higher (15–20): Supports large multi-note research and multi-file editing workflows end-to-end.",
        "Trade-off: Higher maximum token ceiling per request.",
      ],
      decreaseEffect: [
        "Lower (3–6): Quickly stops runaway loops or unexpectedly large tasks.",
        "Trade-off: Complex workflows may hit the step limit before completion.",
      ],
      recommended: "10 steps (12–15 for multi-note refactoring)",
    },
    temperature: {
      title: "Temperature",
      role: "Controls randomness (0.0 to 1.0) in the model's token selection.",
      increaseEffect: [
        "Higher (0.6–1.0): More varied phrasing and creative ideas for brainstorming and drafting.",
        "Trade-off: Can reduce exact-quote reliability needed for old_text Diff patches.",
      ],
      decreaseEffect: [
        "Lower (0.0–0.3): Consistent instruction following and reliable exact-text matching for edits.",
        "Trade-off: Creative prose may feel slightly more structured.",
      ],
      recommended: "0.2 for accurate note editing; 0.5–0.7 for creative writing",
    },
    chatHistoryFolder: {
      title: "Conversation History Folder",
      role: "Vault folder where chat sessions are automatically saved as Markdown (.md) files so you can browse, search, and resume them in the Conversations panel.",
      increaseEffect: [
        "Storing inside the vault lets Obsidian Sync, Drive, or Syncthing sync your chat history between desktop and Android.",
        "Files in this folder are automatically excluded from general search_notes / list_files calls so past chats don't pollute vault searches.",
      ],
      decreaseEffect: [
        "Changing this path applies to new conversations going forward; move existing .md chat files into the new folder to keep seeing them in the list.",
      ],
      recommended: "Gemini Chats (or a dedicated folder like _AI/Chats)",
    },
  },
};

export function getTranslations(lang: UiLanguage | undefined): TranslationSet {
  return lang === "en" ? EN : KO;
}
