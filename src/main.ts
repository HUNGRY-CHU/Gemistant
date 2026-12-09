import { Plugin, TFile, WorkspaceLeaf } from "obsidian";
import { GeminiAssistantSettingTab } from "./settings";
import { BUILTIN_GEMINI_MODELS, DEFAULT_SETTINGS, PluginSettings } from "./types";
import { GeminiAssistantView, VIEW_TYPE_GEMINI_ASSISTANT } from "./view";

export default class GeminiVaultPlugin extends Plugin {
  settings: PluginSettings = DEFAULT_SETTINGS;

  async onload(): Promise<void> {
    await this.loadSettings();

    this.registerView(
      VIEW_TYPE_GEMINI_ASSISTANT,
      (leaf) => new GeminiAssistantView(leaf, this)
    );

    this.addRibbonIcon("sparkles", "Gemini 어시스턴트 열기", () => {
      void this.activateView();
    });

    this.addCommand({
      id: "open-gemini-assistant",
      name: "Gemini 어시스턴트 사이드 뷰 열기",
      callback: () => {
        void this.activateView();
      },
    });

    this.addCommand({
      id: "ask-gemini-about-current-note",
      name: "현재 노트를 Gemini 어시스턴트에 첨부해 열기",
      checkCallback: (checking: boolean) => {
        const activeFile = this.app.workspace.getActiveFile();
        if (!activeFile) return false;
        if (!checking) {
          void this.activateView(activeFile);
        }
        return true;
      },
    });

    this.addSettingTab(new GeminiAssistantSettingTab(this.app, this));
  }

  onunload(): void {
    // Leaves are automatically cleaned up by Obsidian on unload
  }

  async activateView(attachFile?: TFile): Promise<void> {
    const { workspace } = this.app;

    let leaf: WorkspaceLeaf | null = null;
    const existing = workspace.getLeavesOfType(VIEW_TYPE_GEMINI_ASSISTANT);

    if (existing.length > 0) {
      leaf = existing[0];
    } else {
      leaf = workspace.getRightLeaf(false);
      if (leaf) {
        await leaf.setViewState({
          type: VIEW_TYPE_GEMINI_ASSISTANT,
          active: true,
        });
      }
    }

    if (leaf) {
      await workspace.revealLeaf(leaf);
      if (attachFile && leaf.view instanceof GeminiAssistantView) {
        leaf.view.attachNotePath(attachFile.path);
      }
    }
  }

  async loadSettings(): Promise<void> {
    const raw = (await this.loadData()) as Record<string, unknown> | null;
    this.settings = Object.assign({}, DEFAULT_SETTINGS, raw ?? {});
    if (raw && typeof raw.model === "string" && !raw.orchestratorModel) {
      this.settings.orchestratorModel = raw.model;
    }
    this.settings.availableModels = Array.from(
      new Set([
        ...BUILTIN_GEMINI_MODELS,
        ...(Array.isArray(this.settings.availableModels)
          ? this.settings.availableModels
          : []),
        this.settings.orchestratorModel,
        this.settings.executionModel,
      ].filter(Boolean))
    );
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }
}
