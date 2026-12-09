import {
  App,
  FuzzySuggestModal,
  Modal,
  Notice,
  PluginSettingTab,
  Setting,
  TFolder,
  normalizePath,
} from "obsidian";
import { normalizeHistoryFolder } from "./chatStore";
import { fetchAvailableGeminiModels } from "./geminiClient";
import type GeminiVaultPlugin from "./main";
import {
  BUILTIN_GEMINI_MODELS,
  MODEL_DESCRIPTIONS,
  ThinkingLevel,
} from "./types";

interface OptionHelpInfo {
  title: string;
  role: string;
  increaseEffect: string[];
  decreaseEffect: string[];
  recommended: string;
}

const OPTION_HELP: Record<string, OptionHelpInfo> = {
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
};

class FolderPickerModal extends FuzzySuggestModal<TFolder> {
  private onPick: (folderPath: string) => void;

  constructor(app: App, onPick: (folderPath: string) => void) {
    super(app);
    this.onPick = onPick;
    this.setPlaceholder("대화 기록을 저장할 폴더 선택...");
  }

  getItems(): TFolder[] {
    return this.app.vault
      .getAllLoadedFiles()
      .filter((f): f is TFolder => f instanceof TFolder && f.path !== "/")
      .sort((a, b) => a.path.localeCompare(b.path));
  }

  getItemText(folder: TFolder): string {
    return folder.path;
  }

  onChooseItem(folder: TFolder): void {
    this.onPick(folder.path);
  }
}

class OptionHelpModal extends Modal {
  private info: OptionHelpInfo;

  constructor(app: App, info: OptionHelpInfo) {
    super(app);
    this.info = info;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("gva-help-modal");

    contentEl.createEl("h3", { text: this.info.title });

    const roleSec = contentEl.createDiv({ cls: "gva-help-section" });
    roleSec.createEl("h4", { text: "무슨 역할을 하나요?" });
    roleSec.createEl("p", { text: this.info.role });

    const upSec = contentEl.createDiv({ cls: "gva-help-section" });
    upSec.createEl("h4", { text: "값을 올리면 (↑)" });
    const upList = upSec.createEl("ul");
    for (const item of this.info.increaseEffect) {
      upList.createEl("li", { text: item });
    }

    const downSec = contentEl.createDiv({ cls: "gva-help-section" });
    downSec.createEl("h4", { text: "값을 낮추면 (↓)" });
    const downList = downSec.createEl("ul");
    for (const item of this.info.decreaseEffect) {
      downList.createEl("li", { text: item });
    }

    const recSec = contentEl.createDiv({ cls: "gva-help-rec" });
    recSec.createEl("strong", { text: "추천 설정: " });
    recSec.createSpan({ text: this.info.recommended });
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

export class GeminiAssistantSettingTab extends PluginSettingTab {
  plugin: GeminiVaultPlugin;

  constructor(app: App, plugin: GeminiVaultPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  private getMergedModels(): string[] {
    return Array.from(
      new Set([
        ...BUILTIN_GEMINI_MODELS,
        ...(this.plugin.settings.availableModels ?? []),
        this.plugin.settings.orchestratorModel,
        this.plugin.settings.executionModel,
      ].filter(Boolean))
    );
  }

  private formatModelOption(modelId: string): string {
    const desc = MODEL_DESCRIPTIONS[modelId];
    return desc ? `${modelId} — ${desc}` : modelId;
  }

  private addHelpButton(setting: Setting, helpKey: string): Setting {
    const info = OPTION_HELP[helpKey];
    if (!info) return setting;
    return setting.addButton((btn) =>
      btn
        .setButtonText("설명")
        .setTooltip(`${info.title} 자세히 보기`)
        .onClick(() => {
          new OptionHelpModal(this.app, info).open();
        })
    );
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl("h2", { text: "Gemini Vault Assistant 설정" });

    // API Key
    let showKey = false;
    let keyInputEl: HTMLInputElement | null = null;
    new Setting(containerEl)
      .setName("Gemini API 키")
      .setDesc("Google AI Studio에서 발급받은 API 키입니다. 로컬 data.json에만 저장됩니다.")
      .addText((text) => {
        keyInputEl = text.inputEl;
        text.inputEl.type = "password";
        text
          .setPlaceholder("AIza...")
          .setValue(this.plugin.settings.apiKey)
          .onChange(async (value) => {
            this.plugin.settings.apiKey = value.trim();
            await this.plugin.saveSettings();
          });
      })
      .addButton((btn) => {
        btn.setButtonText("보기").onClick(() => {
          showKey = !showKey;
          if (keyInputEl) {
            keyInputEl.type = showKey ? "text" : "password";
          }
          btn.setButtonText(showKey ? "숨기기" : "보기");
        });
      });

    new Setting(containerEl)
      .setName("사용 가능 모델 목록 동기화")
      .setDesc(
        "API 키로 조회 가능한 모델 목록을 가져와 기본 추천 모델(Carbon, Neon, Hydrogen 등)과 병합합니다."
      )
      .addButton((btn) => {
        btn.setButtonText("목록 불러오기").onClick(async () => {
          btn.setDisabled(true);
          btn.setButtonText("조회 중...");
          try {
            const { fetched, merged } = await fetchAvailableGeminiModels(
              this.plugin.settings.apiKey,
              BUILTIN_GEMINI_MODELS
            );
            this.plugin.settings.availableModels = merged;
            await this.plugin.saveSettings();
            new Notice(
              `API 모델 ${fetched.length}개를 불러와 기본 추천 모델과 병합했습니다 (총 ${merged.length}개).`
            );
            this.display();
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            new Notice(msg, 6000);
          } finally {
            btn.setDisabled(false);
            btn.setButtonText("목록 불러오기");
          }
        });
      })
      .addButton((btn) => {
        btn.setButtonText("기본 목록 복원").onClick(async () => {
          this.plugin.settings.availableModels = Array.from(
            new Set([
              ...BUILTIN_GEMINI_MODELS,
              this.plugin.settings.orchestratorModel,
              this.plugin.settings.executionModel,
            ].filter(Boolean))
          );
          await this.plugin.saveSettings();
          new Notice("기본 추천 모델 목록(Carbon, Neon, Hydrogen 등)을 복원했습니다.");
          this.display();
        });
      });

    containerEl.createEl("h3", { text: "모델 역할 분리 (오케스트레이션 vs 실행)" });

    const dualSetting = new Setting(containerEl)
      .setName("듀얼 모델 모드 (오케스트레이션 / 실행 분리)")
      .setDesc(
        "켜면 오케스트레이터가 계획을 세우고, 대량 노트 읽기·요약·Diff 패치 작성은 실행 모델(서브에이전트)에 위임합니다."
      )
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.dualModelMode)
          .onChange(async (value) => {
            this.plugin.settings.dualModelMode = value;
            await this.plugin.saveSettings();
            this.display();
          })
      );
    this.addHelpButton(dualSetting, "dualModel");

    const allModels = this.getMergedModels();

    // Orchestrator model
    const orchModelSetting = new Setting(containerEl)
      .setName(
        this.plugin.settings.dualModelMode
          ? "오케스트레이션 모델 (계획·판단·종합)"
          : "기본 모델 (단일 모드)"
      )
      .setDesc("사용자 대화, 작업 분배, 최종 답변 작성을 담당합니다. Carbon 또는 Neon 같은 상위 모델을 권장합니다.")
      .addDropdown((dropdown) => {
        for (const m of allModels) {
          dropdown.addOption(m, this.formatModelOption(m));
        }
        dropdown.setValue(this.plugin.settings.orchestratorModel);
        dropdown.onChange(async (value) => {
          this.plugin.settings.orchestratorModel = value;
          await this.plugin.saveSettings();
          this.display();
        });
      });
    this.addHelpButton(orchModelSetting, "models");

    let customOrchDraft = this.plugin.settings.orchestratorModel;
    new Setting(containerEl)
      .setName("오케스트레이션 모델 ID 직접 입력")
      .setDesc("목록에 없는 모델 ID를 입력한 뒤 [적용]을 누르면 목록에도 추가됩니다.")
      .addText((text) =>
        text
          .setPlaceholder("gemini-4-carbon")
          .setValue(this.plugin.settings.orchestratorModel)
          .onChange((value) => {
            customOrchDraft = value.trim();
          })
      )
      .addButton((btn) =>
        btn.setButtonText("적용").onClick(async () => {
          if (!customOrchDraft) return;
          this.plugin.settings.orchestratorModel = customOrchDraft;
          this.plugin.settings.availableModels = Array.from(
            new Set([...this.getMergedModels(), customOrchDraft])
          );
          await this.plugin.saveSettings();
          new Notice(`오케스트레이션 모델이 ${customOrchDraft}(으)로 설정되었습니다.`);
          this.display();
        })
      );

    const orchThinkingSetting = new Setting(containerEl)
      .setName("오케스트레이션 추론 깊이 (Thinking Level)")
      .setDesc("계획 및 종합 단계의 내부 추론 깊이를 설정합니다.")
      .addDropdown((dropdown) =>
        dropdown
          .addOption("off", "off (최소 비용)")
          .addOption("low", "low")
          .addOption("medium", "medium (권장)")
          .addOption("high", "high (복잡한 설계)")
          .setValue(this.plugin.settings.orchestratorThinkingLevel)
          .onChange(async (value) => {
            this.plugin.settings.orchestratorThinkingLevel = value as ThinkingLevel;
            await this.plugin.saveSettings();
          })
      );
    this.addHelpButton(orchThinkingSetting, "thinkingLevel");

    if (this.plugin.settings.dualModelMode) {
      const execModelSetting = new Setting(containerEl)
        .setName("실행 모델 (노트 탐색·요약·편집 제안)")
        .setDesc(
          "긴 노트 원문을 읽고 핵심을 추출하거나 Diff 수정안을 생성하는 워커 모델입니다."
        )
        .addDropdown((dropdown) => {
          for (const m of allModels) {
            dropdown.addOption(m, this.formatModelOption(m));
          }
          dropdown.setValue(this.plugin.settings.executionModel);
          dropdown.onChange(async (value) => {
            this.plugin.settings.executionModel = value;
            await this.plugin.saveSettings();
            this.display();
          });
        });
      this.addHelpButton(execModelSetting, "models");

      let customExecDraft = this.plugin.settings.executionModel;
      new Setting(containerEl)
        .setName("실행 모델 ID 직접 입력")
        .setDesc("목록에 없는 모델 ID를 입력한 뒤 [적용]을 누르면 목록에도 추가됩니다.")
        .addText((text) =>
          text
            .setPlaceholder("gemini-4-hydrogen")
            .setValue(this.plugin.settings.executionModel)
            .onChange((value) => {
              customExecDraft = value.trim();
            })
        )
        .addButton((btn) =>
          btn.setButtonText("적용").onClick(async () => {
            if (!customExecDraft) return;
            this.plugin.settings.executionModel = customExecDraft;
            this.plugin.settings.availableModels = Array.from(
              new Set([...this.getMergedModels(), customExecDraft])
            );
            await this.plugin.saveSettings();
            new Notice(`실행 모델이 ${customExecDraft}(으)로 설정되었습니다.`);
            this.display();
          })
        );

      const execThinkingSetting = new Setting(containerEl)
        .setName("실행 모델 추론 깊이 (Thinking Level)")
        .setDesc("실행 워커는 off 또는 low가 속도와 비용 면에서 가장 효율적입니다.")
        .addDropdown((dropdown) =>
          dropdown
            .addOption("off", "off (최고 속도·최저 비용)")
            .addOption("low", "low (권장: 균형)")
            .addOption("medium", "medium")
            .addOption("high", "high")
            .setValue(this.plugin.settings.executionThinkingLevel)
            .onChange(async (value) => {
              this.plugin.settings.executionThinkingLevel = value as ThinkingLevel;
              await this.plugin.saveSettings();
            })
        );
      this.addHelpButton(execThinkingSetting, "thinkingLevel");

      const subStepsSetting = new Setting(containerEl)
        .setName("실행 서브에이전트 최대 단계 수")
        .setDesc(`현재값: ${this.plugin.settings.maxSubagentSteps}단계 (위임 1회당 실행 모델의 최대 도구 호출 횟수)`)
        .addSlider((slider) =>
          slider
            .setLimits(2, 15, 1)
            .setValue(this.plugin.settings.maxSubagentSteps)
            .setDynamicTooltip()
            .onChange(async (value) => {
              this.plugin.settings.maxSubagentSteps = value;
              subStepsSetting.setDesc(
                `현재값: ${value}단계 (위임 1회당 실행 모델의 최대 도구 호출 횟수)`
              );
              await this.plugin.saveSettings();
            })
        );
      this.addHelpButton(subStepsSetting, "maxSubagentSteps");
    }

    containerEl.createEl("h3", { text: "토큰 절감 및 에이전트 제어" });

    const pruneSetting = new Setting(containerEl)
      .setName("최근 대화 원문 유지 턴 수")
      .setDesc(`현재값: ${this.plugin.settings.pruneKeepRecentTurns}턴 (오래된 노트 읽기 결과를 자동 축약해 입력 토큰 절감)`)
      .addSlider((slider) =>
        slider
          .setLimits(1, 6, 1)
          .setValue(this.plugin.settings.pruneKeepRecentTurns)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.pruneKeepRecentTurns = value;
            pruneSetting.setDesc(
              `현재값: ${value}턴 (오래된 노트 읽기 결과를 자동 축약해 입력 토큰 절감)`
            );
            await this.plugin.saveSettings();
          })
      );
    this.addHelpButton(pruneSetting, "pruneKeepRecentTurns");

    const readLinesSetting = new Setting(containerEl)
      .setName("1회 read_note 최대 줄 수")
      .setDesc(`현재값: ${this.plugin.settings.maxReadLines}줄 (노트 1회 읽기 상한)`)
      .addSlider((slider) =>
        slider
          .setLimits(50, 500, 50)
          .setValue(this.plugin.settings.maxReadLines)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.maxReadLines = value;
            readLinesSetting.setDesc(
              `현재값: ${value}줄 (노트 1회 읽기 상한)`
            );
            await this.plugin.saveSettings();
          })
      );
    this.addHelpButton(readLinesSetting, "maxReadLines");

    const maxToolSetting = new Setting(containerEl)
      .setName("오케스트레이터 최대 호출 단계")
      .setDesc(`현재값: ${this.plugin.settings.maxToolSteps}단계 (질문 1회당 최대 반복 한도)`)
      .addSlider((slider) =>
        slider
          .setLimits(3, 20, 1)
          .setValue(this.plugin.settings.maxToolSteps)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.maxToolSteps = value;
            maxToolSetting.setDesc(
              `현재값: ${value}단계 (질문 1회당 최대 반복 한도)`
            );
            await this.plugin.saveSettings();
          })
      );
    this.addHelpButton(maxToolSetting, "maxToolSteps");

    new Setting(containerEl)
      .setName("수정 제안 시 메인 Diff 탭 자동 열기")
      .setDesc(
        "켜면 AI가 수정안을 제안할 때 메인 편집 영역의 넓은 Diff 비교 탭을 자동으로 엽니다. (꺼도 카드의 [크게 보기] 버튼으로 언제든 열 수 있습니다.)"
      )
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.autoOpenDiffInMainTab)
          .onChange(async (value) => {
            this.plugin.settings.autoOpenDiffInMainTab = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("현재 열린 노트 경로 자동 전달")
      .setDesc("활성 노트의 본문이 아닌 경로 정보만 시스템 프롬프트에 가볍게 포함합니다.")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.includeActiveNoteMeta)
          .onChange(async (value) => {
            this.plugin.settings.includeActiveNoteMeta = value;
            await this.plugin.saveSettings();
          })
      );

    const tempSetting = new Setting(containerEl)
      .setName("Temperature")
      .setDesc(`현재값: ${this.plugin.settings.temperature} (낮을수록 정확·일관, 높을수록 창의적)`)
      .addSlider((slider) =>
        slider
          .setLimits(0, 1, 0.1)
          .setValue(this.plugin.settings.temperature)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.temperature = value;
            tempSetting.setDesc(
              `현재값: ${value} (낮을수록 정확·일관, 높을수록 창의적)`
            );
            await this.plugin.saveSettings();
          })
      );
    this.addHelpButton(tempSetting, "temperature");

    containerEl.createEl("h3", { text: "대화 기록 저장소" });

    const historyFolderSetting = new Setting(containerEl)
      .setName("대화 기록 저장 폴더")
      .setDesc(
        "대화 목록을 볼트 내에 .md 파일로 자동 저장할 폴더 경로입니다 (예: Gemini Chats)."
      )
      .addText((text) =>
        text
          .setPlaceholder("Gemini Chats")
          .setValue(this.plugin.settings.chatHistoryFolder)
          .onChange(async (value) => {
            this.plugin.settings.chatHistoryFolder = normalizeHistoryFolder(
              normalizePath(value)
            );
            await this.plugin.saveSettings();
          })
      )
      .addButton((btn) =>
        btn.setButtonText("폴더 선택").onClick(() => {
          new FolderPickerModal(this.app, async (folderPath) => {
            this.plugin.settings.chatHistoryFolder = folderPath;
            await this.plugin.saveSettings();
            this.display();
          }).open();
        })
      );
    this.addHelpButton(historyFolderSetting, "chatHistoryFolder");

    new Setting(containerEl)
      .setName("사용자 추가 지침 (System Prompt)")
      .setDesc("노트 작성 스타일, 태그 규칙 등 어시스턴트가 항상 따를 규칙을 입력하세요.")
      .addTextArea((area) => {
        area
          .setPlaceholder("예: 새 노트를 만들 때는 항상 created 날짜와 tags 프론트매터를 포함해줘.")
          .setValue(this.plugin.settings.customSystemPrompt)
          .onChange(async (value) => {
            this.plugin.settings.customSystemPrompt = value;
            await this.plugin.saveSettings();
          });
        area.inputEl.rows = 4;
        area.inputEl.style.width = "100%";
      });
  }
}
