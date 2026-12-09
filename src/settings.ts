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

  private formatModelOption(modelId: string, t: TranslationSet): string {
    const desc = t.modelDescriptions[modelId];
    return desc ? `${modelId} — ${desc}` : modelId;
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

    containerEl.createEl("h2", { text: t.settingsHeading });

    // Language switcher button at the top
    new Setting(containerEl)
      .setName(t.languageSettingName)
      .setDesc(t.languageSettingDesc)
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

    // API Key
    let showKey = false;
    let keyInputEl: HTMLInputElement | null = null;
    new Setting(containerEl)
      .setName(t.apiKeyName)
      .setDesc(t.apiKeyDesc)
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

    new Setting(containerEl)
      .setName(t.syncModelsName)
      .setDesc(t.syncModelsDesc)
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

    containerEl.createEl("h3", { text: t.sectionModelRoles });

    const dualSetting = new Setting(containerEl)
      .setName(t.dualModelName)
      .setDesc(t.dualModelDesc)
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
      .setDesc(t.orchModelDesc)
      .addDropdown((dropdown) => {
        for (const m of allModels) {
          dropdown.addOption(m, this.formatModelOption(m, t));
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
    new Setting(containerEl)
      .setName(t.orchCustomName)
      .setDesc(t.orchCustomDesc)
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

    const orchThinkingSetting = new Setting(containerEl)
      .setName(t.orchThinkingName)
      .setDesc(t.orchThinkingDesc)
      .addDropdown((dropdown) =>
        dropdown
          .addOption("off", t.thinkingOffOrch)
          .addOption("low", t.thinkingLow)
          .addOption("medium", t.thinkingMedRec)
          .addOption("high", t.thinkingHighOrch)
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
        .setDesc(t.execModelDesc)
        .addDropdown((dropdown) => {
          for (const m of allModels) {
            dropdown.addOption(m, this.formatModelOption(m, t));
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
      new Setting(containerEl)
        .setName(t.execCustomName)
        .setDesc(t.execCustomDesc)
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

      const execThinkingSetting = new Setting(containerEl)
        .setName(t.execThinkingName)
        .setDesc(t.execThinkingDesc)
        .addDropdown((dropdown) =>
          dropdown
            .addOption("off", t.thinkingOffExec)
            .addOption("low", t.thinkingLowRec)
            .addOption("medium", t.thinkingMed)
            .addOption("high", t.thinkingHigh)
            .setValue(this.plugin.settings.executionThinkingLevel)
            .onChange(async (value) => {
              this.plugin.settings.executionThinkingLevel = value as ThinkingLevel;
              await this.plugin.saveSettings();
            })
        );
      this.addHelpButton(execThinkingSetting, "thinkingLevel", t);

      const subStepsSetting = new Setting(containerEl)
        .setName(t.subStepsName)
        .setDesc(t.subStepsDesc(this.plugin.settings.maxSubagentSteps))
        .addSlider((slider) =>
          slider
            .setLimits(2, 15, 1)
            .setValue(this.plugin.settings.maxSubagentSteps)
            .setDynamicTooltip()
            .onChange(async (value) => {
              this.plugin.settings.maxSubagentSteps = value;
              subStepsSetting.setDesc(t.subStepsDesc(value));
              await this.plugin.saveSettings();
            })
        );
      this.addHelpButton(subStepsSetting, "maxSubagentSteps", t);
    }

    containerEl.createEl("h3", { text: t.sectionTokenControl });

    const pruneSetting = new Setting(containerEl)
      .setName(t.pruneTurnsName)
      .setDesc(t.pruneTurnsDesc(this.plugin.settings.pruneKeepRecentTurns))
      .addSlider((slider) =>
        slider
          .setLimits(1, 6, 1)
          .setValue(this.plugin.settings.pruneKeepRecentTurns)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.pruneKeepRecentTurns = value;
            pruneSetting.setDesc(t.pruneTurnsDesc(value));
            await this.plugin.saveSettings();
          })
      );
    this.addHelpButton(pruneSetting, "pruneKeepRecentTurns", t);

    const readLinesSetting = new Setting(containerEl)
      .setName(t.readLinesName)
      .setDesc(t.readLinesDesc(this.plugin.settings.maxReadLines))
      .addSlider((slider) =>
        slider
          .setLimits(50, 500, 50)
          .setValue(this.plugin.settings.maxReadLines)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.maxReadLines = value;
            readLinesSetting.setDesc(t.readLinesDesc(value));
            await this.plugin.saveSettings();
          })
      );
    this.addHelpButton(readLinesSetting, "maxReadLines", t);

    const maxToolSetting = new Setting(containerEl)
      .setName(t.maxToolStepsName)
      .setDesc(t.maxToolStepsDesc(this.plugin.settings.maxToolSteps))
      .addSlider((slider) =>
        slider
          .setLimits(3, 20, 1)
          .setValue(this.plugin.settings.maxToolSteps)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.maxToolSteps = value;
            maxToolSetting.setDesc(t.maxToolStepsDesc(value));
            await this.plugin.saveSettings();
          })
      );
    this.addHelpButton(maxToolSetting, "maxToolSteps", t);

    new Setting(containerEl)
      .setName(t.autoOpenDiffName)
      .setDesc(t.autoOpenDiffDesc)
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.autoOpenDiffInMainTab)
          .onChange(async (value) => {
            this.plugin.settings.autoOpenDiffInMainTab = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName(t.includeActiveMetaName)
      .setDesc(t.includeActiveMetaDesc)
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.includeActiveNoteMeta)
          .onChange(async (value) => {
            this.plugin.settings.includeActiveNoteMeta = value;
            await this.plugin.saveSettings();
          })
      );

    const tempSetting = new Setting(containerEl)
      .setName(t.temperatureName)
      .setDesc(t.temperatureDesc(this.plugin.settings.temperature))
      .addSlider((slider) =>
        slider
          .setLimits(0, 1, 0.1)
          .setValue(this.plugin.settings.temperature)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.temperature = value;
            tempSetting.setDesc(t.temperatureDesc(value));
            await this.plugin.saveSettings();
          })
      );
    this.addHelpButton(tempSetting, "temperature", t);

    containerEl.createEl("h3", { text: t.sectionHistoryStore });

    const historyFolderSetting = new Setting(containerEl)
      .setName(t.historyFolderName)
      .setDesc(t.historyFolderDesc)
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

    new Setting(containerEl)
      .setName(t.customPromptName)
      .setDesc(t.customPromptDesc)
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
  }
}
