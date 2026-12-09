import { App, Notice, PluginSettingTab, Setting } from "obsidian";
import { fetchAvailableGeminiModels } from "./geminiClient";
import type GeminiVaultPlugin from "./main";
import { ThinkingLevel } from "./types";

export class GeminiAssistantSettingTab extends PluginSettingTab {
  plugin: GeminiVaultPlugin;

  constructor(app: App, plugin: GeminiVaultPlugin) {
    super(app, plugin);
    this.plugin = plugin;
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
      .setDesc("현재 API 키로 호출 가능한 Gemini 모델 목록을 불러옵니다.")
      .addButton((btn) => {
        btn.setButtonText("목록 불러오기").onClick(async () => {
          btn.setDisabled(true);
          btn.setButtonText("조회 중...");
          try {
            const models = await fetchAvailableGeminiModels(
              this.plugin.settings.apiKey
            );
            if (models.length === 0) {
              new Notice("사용 가능한 Gemini 모델을 찾지 못했습니다.");
            } else {
              this.plugin.settings.availableModels = models;
              await this.plugin.saveSettings();
              new Notice(`모델 ${models.length}개를 불러왔습니다.`);
              this.display();
            }
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            new Notice(msg, 6000);
          } finally {
            btn.setDisabled(false);
            btn.setButtonText("목록 불러오기");
          }
        });
      });

    containerEl.createEl("h3", { text: "모델 역할 분리 (오케스트레이션 vs 실행)" });

    new Setting(containerEl)
      .setName("듀얼 모델 모드 (오케스트레이션 / 실행 분리)")
      .setDesc(
        "켜면 오케스트레이터가 계획을 세우고, 대량 노트 읽기·요약·Diff 패치 작성은 더 빠르고 저렴한 실행 모델(서브에이전트)에 위임합니다."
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

    // Orchestrator model
    new Setting(containerEl)
      .setName(
        this.plugin.settings.dualModelMode
          ? "오케스트레이션 모델 (계획·판단·종합)"
          : "기본 모델 (단일 모드)"
      )
      .setDesc("사용자와의 대화, 작업 분배, 최종 응답 작성을 담당합니다.")
      .addDropdown((dropdown) => {
        const models = Array.from(
          new Set([
            this.plugin.settings.orchestratorModel,
            ...this.plugin.settings.availableModels,
          ])
        ).filter(Boolean);
        for (const m of models) {
          dropdown.addOption(m, m);
        }
        dropdown.setValue(this.plugin.settings.orchestratorModel);
        dropdown.onChange(async (value) => {
          this.plugin.settings.orchestratorModel = value;
          await this.plugin.saveSettings();
          this.display();
        });
      });

    new Setting(containerEl)
      .setName("오케스트레이션 모델 ID 직접 입력")
      .addText((text) =>
        text
          .setPlaceholder("gemini-4-hydrogen")
          .setValue(this.plugin.settings.orchestratorModel)
          .onChange(async (value) => {
            const trimmed = value.trim();
            if (trimmed) {
              this.plugin.settings.orchestratorModel = trimmed;
              await this.plugin.saveSettings();
            }
          })
      );

    new Setting(containerEl)
      .setName("오케스트레이션 추론 깊이 (Thinking Level)")
      .setDesc("계획 및 종합 단계의 추론 깊이를 설정합니다.")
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

    if (this.plugin.settings.dualModelMode) {
      new Setting(containerEl)
        .setName("실행 모델 (노트 탐색·요약·편집 제안)")
        .setDesc(
          "긴 노트 원문을 읽고 핵심을 추출하거나 Diff 수정안을 생성하는 워커 모델입니다. 빠르고 저렴한 모델을 권장합니다."
        )
        .addDropdown((dropdown) => {
          const models = Array.from(
            new Set([
              this.plugin.settings.executionModel,
              ...this.plugin.settings.availableModels,
            ])
          ).filter(Boolean);
          for (const m of models) {
            dropdown.addOption(m, m);
          }
          dropdown.setValue(this.plugin.settings.executionModel);
          dropdown.onChange(async (value) => {
            this.plugin.settings.executionModel = value;
            await this.plugin.saveSettings();
            this.display();
          });
        });

      new Setting(containerEl)
        .setName("실행 모델 ID 직접 입력")
        .addText((text) =>
          text
            .setPlaceholder("gemini-4-neon")
            .setValue(this.plugin.settings.executionModel)
            .onChange(async (value) => {
              const trimmed = value.trim();
              if (trimmed) {
                this.plugin.settings.executionModel = trimmed;
                await this.plugin.saveSettings();
              }
            })
        );

      new Setting(containerEl)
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

      new Setting(containerEl)
        .setName("실행 서브에이전트 최대 단계 수")
        .setDesc("한 번의 위임 작업에서 실행 모델이 수행할 수 있는 최대 도구 호출 횟수입니다.")
        .addSlider((slider) =>
          slider
            .setLimits(2, 15, 1)
            .setValue(this.plugin.settings.maxSubagentSteps)
            .setDynamicTooltip()
            .onChange(async (value) => {
              this.plugin.settings.maxSubagentSteps = value;
              await this.plugin.saveSettings();
            })
        );
    }

    containerEl.createEl("h3", { text: "토큰 절감 및 에이전트 제어" });

    new Setting(containerEl)
      .setName("최근 대화 원문 유지 턴 수")
      .setDesc("지정된 최근 턴보다 오래된 read_note/search_notes 결과는 API 전송 시 자동 요약(pruning)하여 입력 토큰을 절감합니다.")
      .addSlider((slider) =>
        slider
          .setLimits(1, 6, 1)
          .setValue(this.plugin.settings.pruneKeepRecentTurns)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.pruneKeepRecentTurns = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("1회 read_note 최대 줄 수")
      .setDesc("긴 노트를 한 번에 모두 읽지 않고 구간별로 읽도록 제한합니다 (기본 200줄).")
      .addSlider((slider) =>
        slider
          .setLimits(50, 500, 50)
          .setValue(this.plugin.settings.maxReadLines)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.maxReadLines = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("오케스트레이터 최대 호출 단계")
      .setDesc("무한 루프와 과도한 토큰 소모를 막기 위한 최대 스텝 수입니다.")
      .addSlider((slider) =>
        slider
          .setLimits(3, 20, 1)
          .setValue(this.plugin.settings.maxToolSteps)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.maxToolSteps = value;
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

    new Setting(containerEl)
      .setName("Temperature")
      .setDesc("노트 편집 정확도를 위해 낮은 값(0.1 ~ 0.3)을 권장합니다.")
      .addSlider((slider) =>
        slider
          .setLimits(0, 1, 0.1)
          .setValue(this.plugin.settings.temperature)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.temperature = value;
            await this.plugin.saveSettings();
          })
      );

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
