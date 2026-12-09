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

  // Settings (clean names, zero inline clutter)
  languageSettingName: string;
  languageSwitchBtn: string;
  apiKeyName: string;
  showBtn: string;
  hideBtn: string;
  syncModelsName: string;
  fetchModelsBtn: string;
  fetchingBtn: string;
  restoreDefaultsBtn: string;
  sectionModelRoles: string;
  dualModelName: string;
  orchModelNameDual: string;
  orchModelNameSingle: string;
  orchCustomName: string;
  execModelName: string;
  execCustomName: string;
  applyCustomBtn: string;
  orchThinkingName: string;
  execThinkingName: string;
  thinkingOff: string;
  thinkingLow: string;
  thinkingMedium: string;
  thinkingHigh: string;
  subStepsName: (val: number) => string;
  sectionTokenControl: string;
  pruneTurnsName: (val: number) => string;
  readLinesName: (val: number) => string;
  maxToolStepsName: (val: number) => string;
  autoOpenDiffName: string;
  includeActiveMetaName: string;
  temperatureName: (val: number) => string;
  customPromptName: string;
  customPromptPlaceholder: string;
  sectionHistoryStore: string;
  historyFolderName: string;
  chooseFolderBtn: string;
  folderPickerPlaceholder: string;
  helpBtn: string;
  helpTooltip: (title: string) => string;
  helpModalRoleHeading: string;
  helpModalUpHeading: string;
  helpModalDownHeading: string;
  helpModalRecLabel: string;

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
  dualModeToggleTooltip: "오케스트레이션/실행 모델 분리 모드 전환",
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
    `API 모델 ${fetched}개를 불러와 기본 모델과 병합했습니다 (총 ${total}개).`,
  defaultModelsRestoredNotice: "기본 모델 목록을 복원했습니다.",
  orchModelSetNotice: (model) =>
    `오케스트레이션 모델이 ${model}(으)로 설정되었습니다.`,
  execModelSetNotice: (model) =>
    `실행 모델이 ${model}(으)로 설정되었습니다.`,

  languageSettingName: "인터페이스 언어 (한국어)",
  languageSwitchBtn: "Switch to English",
  apiKeyName: "Gemini API 키",
  showBtn: "보기",
  hideBtn: "숨기기",
  syncModelsName: "사용 가능 모델 목록 동기화",
  fetchModelsBtn: "목록 불러오기",
  fetchingBtn: "조회 중...",
  restoreDefaultsBtn: "기본 목록 복원",
  sectionModelRoles: "모델 역할 분리",
  dualModelName: "듀얼 모델 모드",
  orchModelNameDual: "오케스트레이션 모델",
  orchModelNameSingle: "기본 모델",
  orchCustomName: "오케스트레이션 모델 ID 직접 입력",
  execModelName: "실행 모델",
  execCustomName: "실행 모델 ID 직접 입력",
  applyCustomBtn: "적용",
  orchThinkingName: "오케스트레이션 추론 깊이",
  execThinkingName: "실행 모델 추론 깊이",
  thinkingOff: "off",
  thinkingLow: "low",
  thinkingMedium: "medium",
  thinkingHigh: "high",
  subStepsName: (val) => `실행 서브에이전트 최대 단계 수 (${val}단계)`,
  sectionTokenControl: "토큰 절감 및 에이전트 제어",
  pruneTurnsName: (val) => `최근 대화 원문 유지 턴 수 (${val}턴)`,
  readLinesName: (val) => `1회 read_note 최대 줄 수 (${val}줄)`,
  maxToolStepsName: (val) => `오케스트레이터 최대 호출 단계 (${val}단계)`,
  autoOpenDiffName: "수정 제안 시 메인 Diff 탭 자동 열기",
  includeActiveMetaName: "현재 열린 노트 경로 자동 전달",
  temperatureName: (val) => `Temperature (${val})`,
  customPromptName: "사용자 추가 지침",
  customPromptPlaceholder:
    "예: 새 노트를 만들 때는 항상 created 날짜와 tags 프론트매터를 포함해줘.",
  sectionHistoryStore: "대화 기록 저장소",
  historyFolderName: "대화 기록 저장 폴더",
  chooseFolderBtn: "폴더 선택",
  folderPickerPlaceholder: "대화 기록을 저장할 폴더 선택...",
  helpBtn: "설명",
  helpTooltip: (title) => `${title} 자세히 보기`,
  helpModalRoleHeading: "무슨 역할을 하나요?",
  helpModalUpHeading: "값을 올리면 / 켜면 (↑)",
  helpModalDownHeading: "값을 낮추면 / 끄면 (↓)",
  helpModalRecLabel: "추천: ",

  optionHelp: {
    language: {
      title: "인터페이스 언어",
      role: "플러그인 UI(사이드 뷰, Diff 비교 탭)와 모든 설정·설명 문구의 언어를 한국어와 영어 사이에서 전환합니다.",
      increaseEffect: ["한국어 ↔ English 버튼 클릭 시 열려 있는 뷰가 즉시 전환됩니다."],
      decreaseEffect: ["설정은 로컬에 저장되어 다음 실행 시에도 유지됩니다."],
      recommended: "사용 환경에 맞춰 선택 (초기값은 옵시디언 언어 자동 감지)",
    },
    apiKey: {
      title: "Gemini API 키",
      role: "Google AI Studio에서 발급받은 API 키를 입력합니다. 키는 기기 내 플러그인 data.json에만 저장되며 Google Gemini API로 직접 요청을 보냅니다.",
      increaseEffect: ["[보기] 버튼으로 입력된 키 문자열을 확인할 수 있습니다."],
      decreaseEffect: ["API 키가 비어 있으면 대화 요청을 보낼 수 없습니다."],
      recommended: "Google AI Studio에서 발급한 유효한 API 키 입력",
    },
    syncModels: {
      title: "사용 가능 모델 목록 동기화",
      role: "입력한 API 키로 현재 호출 가능한 Gemini 모델 목록을 조회해 기본 목록(gemini-4-carbon, gemini-4-neon, gemini-4-hydrogen 등)과 병합합니다.",
      increaseEffect: [
        "[목록 불러오기]: 계정에서 사용 가능한 신규/미리보기 모델을 자동으로 드롭다운에 추가합니다.",
      ],
      decreaseEffect: [
        "[기본 목록 복원]: 드롭다운 목록을 기본 모델 목록으로 초기화합니다.",
      ],
      recommended: "신규 모델이 출시되었거나 목록을 새로고침하고 싶을 때 사용",
    },
    dualModel: {
      title: "듀얼 모델 모드 (오케스트레이션 / 실행 분리)",
      role: "작업을 두 역할로 나눕니다. 오케스트레이션 모델이 계획을 세우고 대화를 종합하며, 대량 노트 읽기·요약·Diff 패치 생성은 실행 모델(서브에이전트)에 위임합니다.",
      increaseEffect: [
        "ON: 긴 노트 본문이 오케스트레이터 대화 기록에 쌓이지 않아 멀티턴 토큰 비용을 크게 줄일 수 있습니다.",
        "ON: 상위 추론 모델(Carbon/Neon)을 오케스트레이터로 두고 실행은 경량 모델(Hydrogen/Flash)로 분리할 수 있습니다.",
      ],
      decreaseEffect: [
        "OFF: 단일 모델이 탐색·읽기·수정 제안을 모두 직접 수행합니다. 아주 단순한 1회성 질문에는 호출 단계가 줄어 더 빠를 수 있습니다.",
      ],
      recommended: "ON (노트 여러 개를 읽거나 편집하는 일반 작업에 권장)",
    },
    models: {
      title: "오케스트레이션 모델 vs 실행 모델",
      role: "오케스트레이션 모델은 사용자 대화, 작업 분배, 최종 판단을 담당하고, 실행 모델은 서브에이전트로서 실제 노트를 읽고 수정 패치를 작성합니다.",
      increaseEffect: [
        "더 높은 성능 모델(예: gemini-4-carbon, gemini-4-neon)을 오케스트레이션에 두면 복합 지시 이해력, 노트 간 연결 분석, 위임 판단력이 올라갑니다.",
        "실행 모델도 높은 모델을 쓰면 복잡한 편집 정확도가 올라가지만 토큰 단가가 높아집니다.",
      ],
      decreaseEffect: [
        "더 가벼운 모델(예: gemini-4-hydrogen, gemini-3.8-flash)을 실행 모델에 두면 대량 노트 읽기·패치 생성 속도가 빠르고 API 비용이 크게 낮아집니다.",
      ],
      recommended:
        "오케스트레이션: gemini-4-carbon (또는 gemini-4-neon) / 실행: gemini-4-hydrogen (또는 gemini-3.8-flash)",
    },
    customModelId: {
      title: "모델 ID 직접 입력",
      role: "드롭다운에 아직 없는 특정 모델 ID나 최신 미리보기 ID를 직접 입력해 선택하고 드롭다운 목록에도 추가합니다.",
      increaseEffect: ["입력 후 [적용] 버튼을 누르면 즉시 해당 모델이 선택되고 목록에 저장됩니다."],
      decreaseEffect: ["잘못된 모델 ID를 입력하면 API 호출 시 404 오류가 발생할 수 있습니다."],
      recommended: "드롭다운에 없는 특정 버전을 지정할 때만 사용",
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
        "값을 올리면(10~15): 긴 노트를 여러 구간으로 나눠 끝까지 읽거나, 편집 패치 매칭 오류를 스스로 여러 번 재시도해 성공률이 높아집니다.",
        "단점: 실행 모델이 길을 헤맬 경우 API 호출 수와 토큰 소모가 늘어납니다.",
      ],
      decreaseEffect: [
        "값을 낮추면(2~4): 실행 모델의 작업 시간과 비용 상한을 타이트하게 제한합니다.",
        "단점: 노트가 길거나 수정할 곳이 많으면 작업을 끝내기 전에 중단될 수 있습니다.",
      ],
      recommended: "6 ~ 8단계 (긴 노트 위주면 10~12단계)",
    },
    pruneKeepRecentTurns: {
      title: "최근 대화 원문 유지 턴 수",
      role: "대화가 길어질 때, 지정한 최근 N턴보다 오래된 read_note / search_notes 결과 원문을 다음 API 요청에서 짧은 요약 표시로 자동 치환합니다. (화면의 대화 내용은 그대로 남습니다.)",
      increaseEffect: [
        "값을 올리면(4~6): 이전 턴에 읽었던 노트 본문을 오래 기억하므로 같은 노트를 다시 읽는 횟수가 줄어듭니다.",
        "단점: 대화가 이어질수록 매 턴 전송되는 입력 토큰이 크게 불어납니다.",
      ],
      decreaseEffect: [
        "값을 낮추면(1~2): 과거에 읽은 노트 본문을 즉시 덜어내어 멀티턴 대화의 입력 토큰 비용을 대폭 절감합니다.",
        "단점: 아주 예전 턴에서 읽었던 세부 문장이 다시 필요해지면 AI가 read_note를 한 번 더 호출할 수 있습니다.",
      ],
      recommended: "2턴 (비용 절약 최우선 시 1턴)",
    },
    maxReadLines: {
      title: "1회 read_note 최대 줄 수",
      role: "AI가 read_note 도구로 노트를 읽을 때 한 번의 호출로 가져올 수 있는 최대 줄 수 상한입니다.",
      increaseEffect: [
        "값을 올리면(350~500): 긴 노트를 한두 번 만에 통째로 읽을 수 있어 도구 호출 왕복 횟수와 대기 시간이 줄어듭니다.",
        "단점: 필요 없는 부분까지 함께 읽어 불필요한 입력 토큰이 늘어날 수 있습니다.",
      ],
      decreaseEffect: [
        "값을 낮추면(50~150): get_note_outline으로 헤딩을 확인한 뒤 필요한 구간만 정밀하게 읽도록 강제해 토큰을 절약합니다.",
        "단점: 노트 전체를 훑어야 할 때 여러 번 나눠 읽어야 하므로 단계 수가 늘어납니다.",
      ],
      recommended: "200줄 (긴 문서 요약 위주면 300~400줄)",
    },
    maxToolSteps: {
      title: "오케스트레이터 최대 호출 단계",
      role: "사용자 질문 1회당 오케스트레이션 모델이 도구 호출/위임을 반복할 수 있는 최대 횟수(안전장치)입니다.",
      increaseEffect: [
        "값을 올리면(15~20): 여러 노트를 차례대로 검색·조사하고 여러 노트에 걸친 수정안을 만드는 복합 작업을 끝까지 마칠 수 있습니다.",
        "단점: 작업이 길어질 때 API 비용 상한이 커집니다.",
      ],
      decreaseEffect: [
        "값을 낮추면(3~6): 예상치 못한 반복 호출이나 과도한 비용 발생을 빠르게 차단합니다.",
        "단점: 복합 작업 도중 최대 단계 제한에 걸려 멈출 수 있습니다.",
      ],
      recommended: "10단계 (복합 리팩토링 작업이 많다면 12~15단계)",
    },
    autoOpenDiff: {
      title: "수정 제안 시 메인 Diff 탭 자동 열기",
      role: "AI가 노트 수정안(Diff)을 생성했을 때, 사이드 뷰 카드에 표시하는 동시에 메인 편집 영역의 넓은 Diff 비교 탭을 자동으로 열지 결정합니다.",
      increaseEffect: [
        "ON: 수정 제안이 생기면 즉시 넓은 메인 탭이 열려 데스크톱/모바일에서 바로 크게 검토할 수 있습니다.",
      ],
      decreaseEffect: [
        "OFF: 현재 보던 노트를 가리지 않고 사이드 뷰에만 카드를 띄웁니다. 필요할 때 카드의 [메인 탭에서 크게 보기] 버튼으로 열 수 있습니다.",
      ],
      recommended: "OFF (필요할 때 버튼으로 열기), 편집 위주 작업 시 ON",
    },
    includeActiveMeta: {
      title: "현재 열린 노트 경로 자동 전달",
      role: "질문을 보낼 때 현재 편집기에 열려 있는 노트의 파일 경로만 시스템 프롬프트에 가볍게 포함합니다. (노트 본문 전체를 무조건 보내지는 않습니다.)",
      increaseEffect: [
        "ON: '이 노트 요약해줘'처럼 경로를 말하지 않아도 AI가 현재 노트를 바로 찾아 읽을 수 있습니다.",
      ],
      decreaseEffect: [
        "OFF: 매번 명시적으로 첨부하거나 검색한 노트만 참조하도록 완전히 격리합니다.",
      ],
      recommended: "ON",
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
      role: "AI와 나눈 대화 내역과 세션 상태를 보관함(Vault) 내 마크다운(.md) 파일로 자동 저장할 폴더입니다. 사이드 뷰의 [대화 목록]에서 이전 대화를 다시 불러오거나 이어서 대화할 수 있습니다.",
      increaseEffect: [
        "보관함 내 폴더에 저장되므로 옵시디언 Sync, Drive, Syncthing 등으로 데스크톱과 안드로이드 간 대화 내역을 그대로 동기화할 수 있습니다.",
        "이 폴더의 대화 파일은 일반 search_notes / list_files 검색 대상에서 자동 제외되어 AI가 대화 기록을 일반 노트로 착각하지 않습니다.",
      ],
      decreaseEffect: [
        "경로를 바꾸면 이후 새 대화부터 변경된 폴더에 저장됩니다. 기존 대화 파일을 새 폴더로 옮기면 대화 목록에 다시 나타납니다.",
      ],
      recommended: "Gemini Chats (또는 _AI/Chats 처럼 별도 관리 폴더)",
    },
    customPrompt: {
      title: "사용자 추가 지침 (System Prompt)",
      role: "어시스턴트가 모든 대화와 노트 편집에서 항상 따라야 할 개인 규칙(작성 스타일, 태그 규칙, 프론트매터 형식 등)을 지정합니다.",
      increaseEffect: [
        "구체적인 규칙을 적어두면 매번 프롬프트에 반복 입력하지 않아도 일관된 형식으로 노트를 작성·수정합니다.",
      ],
      decreaseEffect: [
        "지침이 너무 길면 매 요청마다 시스템 프롬프트 입력 토큰이 그만큼 늘어납니다. 핵심 규칙만 간결하게 적는 것이 좋습니다.",
      ],
      recommended: "꼭 필요한 스타일/프론트매터 규칙만 2~4줄 이내로 작성",
    },
  },
};

const EN: TranslationSet = {
  assistantTitle: "Assistant",
  diffTabTitle: "Diff review",
  openAssistantCmd: "Open assistant side view",
  askCurrentNoteCmd: "Ask assistant about current note",
  openDiffTabCmd: "Open diff review tab",

  headerUsage: (inTokens, outTokens) =>
    `In ${inTokens.toLocaleString()} · Out ${outTokens.toLocaleString()}`,
  historyBtnLabel: "Conversations",
  newChatBtnLabel: "New chat",
  settingsBtnLabel: "Settings",
  attachNoteBtn: "+ Attach note",
  attachActiveBtn: "+ Active note",
  dualModeOn: "Dual model ON",
  singleModeLabel: "Single model",
  dualModeToggleTooltip: "Toggle orchestrator / execution model separation",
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

  emptyTitle: "Vault AI assistant",
  emptyDesc:
    "Type @ to reference specific notes or folders. Proposed edits appear as reviewable diffs and are only saved after you approve them.",
  starterPrompts: [
    "Summarize the key points of the active note",
    "Suggest typo and clarity improvements for the active note",
    "Find related recent notes and suggest links to connect them",
  ],

  toolTracesSummary: (count) => `Tool activity (${count})`,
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

  badgeCreate: "New note",
  badgeEdit: "Edit",
  statusPending: "Pending",
  statusApplied: "Applied",
  statusRejected: "Rejected",
  statusConflict: "Conflict",
  applyAllBtn: (count) => `Apply all (${count})`,
  applyAllPendingBtn: (count) => `Apply all pending (${count})`,
  openInMainTabBtn: "Open in main tab",
  openNoteBtn: "Open note",
  applyBtn: "Apply",
  rejectBtn: "Reject",
  diffTabHeading: "Note edit diff review",
  diffTabEmptyCount: "No pending edit proposals.",
  diffTabCount: (total, pending) => `${total} total · ${pending} pending`,
  diffTabEmptyDesc:
    "When the side-view assistant proposes edits, you can review and apply them here in a wider view.",

  historyTitle: "Saved conversations",
  historyFolderLabel: (folder) => `Folder: ${folder}`,
  historySearchPlaceholder: "Search conversations...",
  historyNewChatBtn: "+ New chat",
  historyLoading: "Loading conversations...",
  historyNoMatch: "No conversations match your search.",
  historyEmpty: (folder) =>
    `No saved conversations yet. Chats are automatically saved in '${folder}'.`,
  historyCurrentBadge: "Current",
  historyDeleteTitle: "Delete",
  historyMeta: (time, count) => `${time} · ${count} messages`,
  historyDefaultTitle: "New chat",
  historyBusyNotice:
    "Please wait for the current response to finish before switching chats.",
  historyLoadError: "Failed to load conversation file.",
  historyDeletedNotice: "Conversation moved to trash.",

  noActiveNoteNotice: "No note is currently open.",
  enterApiKeyNotice: "Please enter your Gemini API key in settings first.",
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
    `Fetched ${fetched} models from the API and merged with presets (${total} total).`,
  defaultModelsRestoredNotice: "Restored default model list.",
  orchModelSetNotice: (model) => `Orchestrator model set to ${model}.`,
  execModelSetNotice: (model) => `Execution model set to ${model}.`,

  languageSettingName: "Interface language (English)",
  languageSwitchBtn: "한국어로 전환",
  apiKeyName: "Gemini API key",
  showBtn: "Show",
  hideBtn: "Hide",
  syncModelsName: "Sync available models",
  fetchModelsBtn: "Fetch models",
  fetchingBtn: "Fetching...",
  restoreDefaultsBtn: "Restore defaults",
  sectionModelRoles: "Model roles",
  dualModelName: "Dual-model mode",
  orchModelNameDual: "Orchestrator model",
  orchModelNameSingle: "Primary model",
  orchCustomName: "Custom orchestrator model ID",
  execModelName: "Execution model",
  execCustomName: "Custom execution model ID",
  applyCustomBtn: "Apply",
  orchThinkingName: "Orchestrator thinking level",
  execThinkingName: "Execution thinking level",
  thinkingOff: "off",
  thinkingLow: "low",
  thinkingMedium: "medium",
  thinkingHigh: "high",
  subStepsName: (val) => `Max execution subagent steps (${val})`,
  sectionTokenControl: "Token savings and agent controls",
  pruneTurnsName: (val) => `Keep recent turns unpruned (${val})`,
  readLinesName: (val) => `Max lines per read_note (${val})`,
  maxToolStepsName: (val) => `Max orchestrator steps (${val})`,
  autoOpenDiffName: "Auto-open main diff tab on proposals",
  includeActiveMetaName: "Include active note path automatically",
  temperatureName: (val) => `Temperature (${val})`,
  customPromptName: "Custom instructions",
  customPromptPlaceholder:
    "e.g., Always include created date and tags frontmatter when creating new notes.",
  sectionHistoryStore: "Conversation storage",
  historyFolderName: "Conversation history folder",
  chooseFolderBtn: "Choose folder",
  folderPickerPlaceholder: "Select a folder for saved conversations...",
  helpBtn: "Explain",
  helpTooltip: (title) => `Learn more about ${title}`,
  helpModalRoleHeading: "What does this do?",
  helpModalUpHeading: "When raised / enabled (↑)",
  helpModalDownHeading: "When lowered / disabled (↓)",
  helpModalRecLabel: "Recommended: ",

  optionHelp: {
    language: {
      title: "Interface language",
      role: "Switches the plugin UI (side view, diff review tab) and all option labels and help explanations between English and Korean.",
      increaseEffect: ["Clicking the switch button updates all open plugin views immediately."],
      decreaseEffect: ["Your choice is saved locally across restarts."],
      recommended: "Choose your preferred language (auto-detected on first launch)",
    },
    apiKey: {
      title: "Gemini API key",
      role: "Your Google AI Studio API key. It is stored locally in data.json only and sent directly to Google's Gemini API.",
      increaseEffect: ["Use the Show button to inspect the entered key."],
      decreaseEffect: ["Requests cannot be sent while the key is empty."],
      recommended: "Enter a valid Google AI Studio API key",
    },
    syncModels: {
      title: "Sync available models",
      role: "Queries the Gemini API for models enabled on your key and merges them with built-in presets (gemini-4-carbon, gemini-4-neon, gemini-4-hydrogen, etc.).",
      increaseEffect: [
        "Fetch models: Adds newly released or preview models available to your key into the dropdowns.",
      ],
      decreaseEffect: [
        "Restore defaults: Resets the dropdown list back to the built-in presets.",
      ],
      recommended: "Use when new models launch or to refresh available models",
    },
    dualModel: {
      title: "Dual-model mode (orchestrator / execution split)",
      role: "Splits work across two roles: a high-reasoning Orchestrator plans tasks and synthesizes answers, while a faster, lower-cost Execution subagent reads bulky notes and drafts surgical diff patches.",
      increaseEffect: [
        "ON: Raw note contents stay inside short-lived subagent runs instead of piling up in the main conversation history, cutting multi-turn token costs.",
        "ON: Lets you pair a flagship model (Carbon/Neon) for planning with an efficient model (Hydrogen/Flash) for heavy lifting.",
      ],
      decreaseEffect: [
        "OFF: A single model handles search, reading, and editing directly. Can be slightly faster for simple one-shot questions.",
      ],
      recommended: "ON (best for multi-note research and editing workflows)",
    },
    models: {
      title: "Orchestrator vs execution model",
      role: "The Orchestrator coordinates tasks and communicates with you; the Execution model runs as a subagent that reads notes and drafts edit patches.",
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
    customModelId: {
      title: "Custom model ID",
      role: "Lets you enter any specific or preview model ID not yet shown in the dropdown and adds it to the saved list.",
      increaseEffect: ["Click Apply to select the entered model ID and add it to the dropdown."],
      decreaseEffect: ["An invalid or unprovisioned model ID will return a 404 error from the API."],
      recommended: "Use when targeting a specific version not in the preset list",
    },
    thinkingLevel: {
      title: "Thinking level",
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
      title: "Max execution subagent steps",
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
      title: "Keep recent turns unpruned",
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
      title: "Max lines per read_note",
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
      title: "Max orchestrator steps",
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
    autoOpenDiff: {
      title: "Auto-open main diff tab on proposals",
      role: "Controls whether the wider Diff review tab opens automatically in the main workspace whenever the AI proposes edits.",
      increaseEffect: [
        "ON: Immediately opens the full-width diff tab so you can inspect changes on a larger canvas.",
      ],
      decreaseEffect: [
        "OFF: Keeps proposals in the side view without interrupting your active note. You can click Open in main tab anytime.",
      ],
      recommended: "OFF (open manually when needed), or ON for heavy editing sessions",
    },
    includeActiveMeta: {
      title: "Include active note path automatically",
      role: "Includes only the file path of the currently open note (not its body text) in the system prompt.",
      increaseEffect: [
        "ON: Lets the assistant recognize what note you mean when you say 'summarize this note'.",
      ],
      decreaseEffect: [
        "OFF: Restricts the assistant strictly to explicitly attached or searched notes.",
      ],
      recommended: "ON",
    },
    temperature: {
      title: "Temperature",
      role: "Controls randomness (0.0 to 1.0) in the model's token selection.",
      increaseEffect: [
        "Higher (0.6–1.0): More varied phrasing and creative ideas for brainstorming and drafting.",
        "Trade-off: Can reduce exact-quote reliability needed for old_text diff patches.",
      ],
      decreaseEffect: [
        "Lower (0.0–0.3): Consistent instruction following and reliable exact-text matching for edits.",
        "Trade-off: Creative prose may feel slightly more structured.",
      ],
      recommended: "0.2 for accurate note editing; 0.5–0.7 for creative writing",
    },
    chatHistoryFolder: {
      title: "Conversation history folder",
      role: "Vault folder where chat sessions are automatically saved as Markdown (.md) files so you can browse, search, and resume them in Conversations.",
      increaseEffect: [
        "Storing inside the vault lets Obsidian Sync, Drive, or Syncthing sync your chat history between desktop and Android.",
        "Files in this folder are automatically excluded from general search_notes / list_files calls so past chats don't pollute vault searches.",
      ],
      decreaseEffect: [
        "Changing this path applies to new conversations going forward; move existing .md chat files into the new folder to keep seeing them in the list.",
      ],
      recommended: "Gemini Chats (or a dedicated folder like _AI/Chats)",
    },
    customPrompt: {
      title: "Custom instructions",
      role: "Persistent rules added to the system prompt (writing style, frontmatter format, tag conventions, etc.) that the assistant follows across all chats.",
      increaseEffect: [
        "Saves you from repeating formatting preferences in every message.",
      ],
      decreaseEffect: [
        "Very long instructions consume extra input tokens on every request; keep rules concise.",
      ],
      recommended: "2–4 concise lines of your most important note conventions",
    },
  },
};

export function getTranslations(lang: UiLanguage | undefined): TranslationSet {
  return lang === "en" ? EN : KO;
}
