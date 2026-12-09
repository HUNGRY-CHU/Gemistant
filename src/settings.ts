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
import { OptionHelpInfo, TranslationSet, getTranslations } from "./i18n";
import type GeminiVaultPlugin from "./main";
import { BUILTIN_GEMINI_MODELS, ThinkingLevel } from "./types";

class FolderPickerModal extends FuzzySuggestModal<TFolder> {
  private onPick: (folderPath: string) => void;

  constructor(app: App, placeholder: string, onPick: (folderPath: string) => void) {
    super(app);
    this.onPick = onPick;
    this.setPlaceholder(placeholder);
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
  private t: TranslationSet;

  constructor(app: App, info: OptionHelpInfo, t: TranslationSet) {
    super(app);
    this.info = info;
    this.t = t;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("gva-help-modal");

    contentEl.createEl("h3", { text: this.info.title });

    const roleSec = contentEl.createDiv({ cls: "gva-help-section" });
    roleSec.createEl("h4", { text: this.t.helpModalRoleHeading });
    roleSec.createEl("p", { text: this.info.role });

    const upSec = contentEl.createDiv({ cls: "gva-help-section" });
    upSec.createEl("h4", { text: this.t.helpModalUpHeading });
    const upList = upSec.createEl("ul");
    for (const item of this.info.increaseEffect) {
      upList.createEl("li", { text: item });
    }

    const downSec = contentEl.createDiv({ cls: "gva-help-section" });
    downSec.createEl("h4", { text: this.t.helpModalDownHeading });
    const downList = downSec.createEl("ul");
    for (const item of this.info.decreaseEffect) {
      downList.createEl("li", { text: item });
    }

    const recSec = contentEl.createDiv({ cls: "gva-help-rec" });
    recSec.createEl("strong", { text: this.t.helpModalRecLabel });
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

  private addHelpButton(
    setting: Setting,
    helpKey: string,
    t: TranslationSet
  ): Setting {
    const info = t.optionHelp[helpKey];
    if (!info) return setting;
    return setting.addButton((btn) =>
      btn
        .setButtonText(t.helpBtn)
        .setTooltip(t.helpTooltip(info.title))
        .onClick(() => {
          new OptionHelpModal(this.app, info, t).open();
        })
    );
  }

  display(): void {
    const t = getTranslations(this.plugin.settings.language);
    const { containerEl } = this;
    containerEl.empty();

    // General top settings (no top-level heading per Obsidian guidelines)
    const langSetting = new Setting(containerEl)
      .setName(t.languageSettingName)
      .addButton((btn) =>
        btn
          .setButtonText(t.languageSwitchBtn)
          .setCta()
          .onClick(async () => {
            this.plugin.settings.language =
              this.plugin.settings.language === "en" ? "ko" : "en";
            await this.plugin.saveSettings();
            this.display();
            this.plugin.refreshAllViews();
          })
      );
    this.addHelpButton(langSetting, "language", t);

    let showKey = false;
    let keyInputEl: HTMLInputElement | null = null;
    const apiKeySetting = new Setting(containerEl)
      .setName(t.apiKeyName)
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
        btn.setButtonText(t.showBtn).onClick(() => {
          showKey = !showKey;
          if (keyInputEl) {
            keyInputEl.type = showKey ? "text" : "password";
          }
          btn.setButtonText(showKey ? t.hideBtn : t.showBtn);
        });
      });
    this.addHelpButton(apiKeySetting, "apiKey", t);

    const syncSetting = new Setting(containerEl)
      .setName(t.syncModelsName)
      .addButton((btn) => {
        btn.setButtonText(t.fetchModelsBtn).onClick(async () => {
          btn.setDisabled(true);
          btn.setButtonText(t.fetchingBtn);
          try {
            const { fetched, merged } = await fetchAvailableGeminiModels(
              this.plugin.settings.apiKey,
              BUILTIN_GEMINI_MODELS,
              this.plugin.settings.language
            );
            this.plugin.settings.availableModels = merged;
            await this.plugin.saveSettings();
            new Notice(t.modelsMergedNotice(fetched.length, merged.length));
            this.display();
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            new Notice(msg, 6000);
          } finally {
            btn.setDisabled(false);
            btn.setButtonText(t.fetchModelsBtn);
          }
        });
      })
      .addButton((btn) => {
        btn.setButtonText(t.restoreDefaultsBtn).onClick(async () => {
          this.plugin.settings.availableModels = Array.from(
            new Set([
              ...BUILTIN_GEMINI_MODELS,
              this.plugin.settings.orchestratorModel,
              this.plugin.settings.executionModel,
            ].filter(Boolean))
          );
          await this.plugin.saveSettings();
          new Notice(t.defaultModelsRestoredNotice);
          this.display();
        });
      });
    this.addHelpButton(syncSetting, "syncModels", t);

    // Model roles section
    new Setting(containerEl).setName(t.sectionModelRoles).setHeading();

    const dualSetting = new Setting(containerEl)
      .setName(t.dualModelName)
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.dualModelMode)
          .onChange(async (value) => {
            this.plugin.settings.dualModelMode = value;
            await this.plugin.saveSettings();
            this.display();
          })
      );
    this.addHelpButton(dualSetting, "dualModel", t);

    const allModels = this.getMergedModels();

    const orchModelSetting = new Setting(containerEl)
      .setName(
        this.plugin.settings.dualModelMode
          ? t.orchModelNameDual
          : t.orchModelNameSingle
      )
      .addDropdown((dropdown) => {
        for (const m of allModels) {
          dropdown.addOption(m, m);
        }
        dropdown.setValue(this.plugin.settings.orchestratorModel);
        dropdown.onChange(async (value) => {
          this.plugin.settings.orchestratorModel = value;
          await this.plugin.saveSettings();
          this.display();
        });
      });
    this.addHelpButton(orchModelSetting, "models", t);

    let customOrchDraft = this.plugin.settings.orchestratorModel;
    const customOrchSetting = new Setting(containerEl)
      .setName(t.orchCustomName)
      .addText((text) =>
        text
          .setPlaceholder("gemini-4-carbon")
          .setValue(this.plugin.settings.orchestratorModel)
          .onChange((value) => {
            customOrchDraft = value.trim();
          })
      )
      .addButton((btn) =>
        btn.setButtonText(t.applyCustomBtn).onClick(async () => {
          if (!customOrchDraft) return;
          this.plugin.settings.orchestratorModel = customOrchDraft;
          this.plugin.settings.availableModels = Array.from(
            new Set([...this.getMergedModels(), customOrchDraft])
          );
          await this.plugin.saveSettings();
          new Notice(t.orchModelSetNotice(customOrchDraft));
          this.display();
        })
      );
    this.addHelpButton(customOrchSetting, "customModelId", t);

    const orchThinkingSetting = new Setting(containerEl)
      .setName(t.orchThinkingName)
      .addDropdown((dropdown) =>
        dropdown
          .addOption("off", t.thinkingOff)
          .addOption("low", t.thinkingLow)
          .addOption("medium", t.thinkingMedium)
          .addOption("high", t.thinkingHigh)
          .setValue(this.plugin.settings.orchestratorThinkingLevel)
          .onChange(async (value) => {
            this.plugin.settings.orchestratorThinkingLevel = value as ThinkingLevel;
            await this.plugin.saveSettings();
          })
      );
    this.addHelpButton(orchThinkingSetting, "thinkingLevel", t);

    if (this.plugin.settings.dualModelMode) {
      const execModelSetting = new Setting(containerEl)
        .setName(t.execModelName)
        .addDropdown((dropdown) => {
          for (const m of allModels) {
            dropdown.addOption(m, m);
          }
          dropdown.setValue(this.plugin.settings.executionModel);
          dropdown.onChange(async (value) => {
            this.plugin.settings.executionModel = value;
            await this.plugin.saveSettings();
            this.display();
          });
        });
      this.addHelpButton(execModelSetting, "models", t);

      let customExecDraft = this.plugin.settings.executionModel;
      const customExecSetting = new Setting(containerEl)
        .setName(t.execCustomName)
        .addText((text) =>
          text
            .setPlaceholder("gemini-4-hydrogen")
            .setValue(this.plugin.settings.executionModel)
            .onChange((value) => {
              customExecDraft = value.trim();
            })
        )
        .addButton((btn) =>
          btn.setButtonText(t.applyCustomBtn).onClick(async () => {
            if (!customExecDraft) return;
            this.plugin.settings.executionModel = customExecDraft;
            this.plugin.settings.availableModels = Array.from(
              new Set([...this.getMergedModels(), customExecDraft])
            );
            await this.plugin.saveSettings();
            new Notice(t.execModelSetNotice(customExecDraft));
            this.display();
          })
        );
      this.addHelpButton(customExecSetting, "customModelId", t);

      const execThinkingSetting = new Setting(containerEl)
        .setName(t.execThinkingName)
        .addDropdown((dropdown) =>
          dropdown
            .addOption("off", t.thinkingOff)
            .addOption("low", t.thinkingLow)
            .addOption("medium", t.thinkingMedium)
            .addOption("high", t.thinkingHigh)
            .setValue(this.plugin.settings.executionThinkingLevel)
            .onChange(async (value) => {
              this.plugin.settings.executionThinkingLevel = value as ThinkingLevel;
              await this.plugin.saveSettings();
            })
        );
      this.addHelpButton(execThinkingSetting, "thinkingLevel", t);

      const subStepsSetting = new Setting(containerEl)
        .setName(t.subStepsName(this.plugin.settings.maxSubagentSteps))
        .addSlider((slider) =>
          slider
            .setLimits(2, 15, 1)
            .setValue(this.plugin.settings.maxSubagentSteps)
            .setDynamicTooltip()
            .onChange(async (value) => {
              this.plugin.settings.maxSubagentSteps = value;
              subStepsSetting.setName(t.subStepsName(value));
              await this.plugin.saveSettings();
            })
        );
      this.addHelpButton(subStepsSetting, "maxSubagentSteps", t);
    }

    // Token savings & agent controls section
    new Setting(containerEl).setName(t.sectionTokenControl).setHeading();

    const pruneSetting = new Setting(containerEl)
      .setName(t.pruneTurnsName(this.plugin.settings.pruneKeepRecentTurns))
      .addSlider((slider) =>
        slider
          .setLimits(1, 6, 1)
          .setValue(this.plugin.settings.pruneKeepRecentTurns)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.pruneKeepRecentTurns = value;
            pruneSetting.setName(t.pruneTurnsName(value));
            await this.plugin.saveSettings();
          })
      );
    this.addHelpButton(pruneSetting, "pruneKeepRecentTurns", t);

    const readLinesSetting = new Setting(containerEl)
      .setName(t.readLinesName(this.plugin.settings.maxReadLines))
      .addSlider((slider) =>
        slider
          .setLimits(50, 500, 50)
          .setValue(this.plugin.settings.maxReadLines)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.maxReadLines = value;
            readLinesSetting.setName(t.readLinesName(value));
            await this.plugin.saveSettings();
          })
      );
    this.addHelpButton(readLinesSetting, "maxReadLines", t);

    const maxToolSetting = new Setting(containerEl)
      .setName(t.maxToolStepsName(this.plugin.settings.maxToolSteps))
      .addSlider((slider) =>
        slider
          .setLimits(3, 20, 1)
          .setValue(this.plugin.settings.maxToolSteps)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.maxToolSteps = value;
            maxToolSetting.setName(t.maxToolStepsName(value));
            await this.plugin.saveSettings();
          })
      );
    this.addHelpButton(maxToolSetting, "maxToolSteps", t);

    const autoDiffSetting = new Setting(containerEl)
      .setName(t.autoOpenDiffName)
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.autoOpenDiffInMainTab)
          .onChange(async (value) => {
            this.plugin.settings.autoOpenDiffInMainTab = value;
            await this.plugin.saveSettings();
          })
      );
    this.addHelpButton(autoDiffSetting, "autoOpenDiff", t);

    const activeMetaSetting = new Setting(containerEl)
      .setName(t.includeActiveMetaName)
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.includeActiveNoteMeta)
          .onChange(async (value) => {
            this.plugin.settings.includeActiveNoteMeta = value;
            await this.plugin.saveSettings();
          })
      );
    this.addHelpButton(activeMetaSetting, "includeActiveMeta", t);

    const tempSetting = new Setting(containerEl)
      .setName(t.temperatureName(this.plugin.settings.temperature))
      .addSlider((slider) =>
        slider
          .setLimits(0, 1, 0.1)
          .setValue(this.plugin.settings.temperature)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.temperature = value;
            tempSetting.setName(t.temperatureName(value));
            await this.plugin.saveSettings();
          })
      );
    this.addHelpButton(tempSetting, "temperature", t);

    // Conversation storage section
    new Setting(containerEl).setName(t.sectionHistoryStore).setHeading();

    const historyFolderSetting = new Setting(containerEl)
      .setName(t.historyFolderName)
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
        btn.setButtonText(t.chooseFolderBtn).onClick(() => {
          new FolderPickerModal(
            this.app,
            t.folderPickerPlaceholder,
            async (folderPath) => {
              this.plugin.settings.chatHistoryFolder = folderPath;
              await this.plugin.saveSettings();
              this.display();
            }
          ).open();
        })
      );
    this.addHelpButton(historyFolderSetting, "chatHistoryFolder", t);

    const promptSetting = new Setting(containerEl)
      .setName(t.customPromptName)
      .addTextArea((area) => {
        area
          .setPlaceholder(t.customPromptPlaceholder)
          .setValue(this.plugin.settings.customSystemPrompt)
          .onChange(async (value) => {
            this.plugin.settings.customSystemPrompt = value;
            await this.plugin.saveSettings();
          });
        area.inputEl.rows = 4;
        area.inputEl.style.width = "100%";
      });
    this.addHelpButton(promptSetting, "customPrompt", t);
  }
}
