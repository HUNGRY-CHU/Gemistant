import { Notice, Plugin, TFile, WorkspaceLeaf } from "obsidian";
import { GeminiDiffReviewView, VIEW_TYPE_DIFF_REVIEW } from "./diffView";
import { GeminiAssistantSettingTab } from "./settings";
import {
  BUILTIN_GEMINI_MODELS,
  DEFAULT_SETTINGS,
  EditProposal,
  PluginSettings,
} from "./types";
import { applyProposal } from "./vaultTools";
import { GeminiAssistantView, VIEW_TYPE_GEMINI_ASSISTANT } from "./view";

export default class GeminiVaultPlugin extends Plugin {
  settings: PluginSettings = DEFAULT_SETTINGS;
  private sharedProposals = new Map<string, EditProposal>();

  async onload(): Promise<void> {
    await this.loadSettings();

    this.registerView(
      VIEW_TYPE_GEMINI_ASSISTANT,
      (leaf) => new GeminiAssistantView(leaf, this)
    );

    this.registerView(
      VIEW_TYPE_DIFF_REVIEW,
      (leaf) => new GeminiDiffReviewView(leaf, this)
    );

    this.addRibbonIcon("sparkles", "어시스턴트 열기", () => {
      void this.activateView();
    });

    this.addCommand({
      id: "open-gemini-assistant",
      name: "어시스턴트 사이드 뷰 열기",
      callback: () => {
        void this.activateView();
      },
    });

    this.addCommand({
      id: "ask-gemini-about-current-note",
      name: "현재 노트를 어시스턴트에 첨부해 열기",
      checkCallback: (checking: boolean) => {
        const activeFile = this.app.workspace.getActiveFile();
        if (!activeFile) return false;
        if (!checking) {
          void this.activateView(activeFile);
        }
        return true;
      },
    });

    this.addCommand({
      id: "open-diff-review-tab",
      name: "수정안 Diff 비교 탭 열기",
      callback: () => {
        void this.openDiffReviewTab();
      },
    });

    this.addSettingTab(new GeminiAssistantSettingTab(this.app, this));
  }

  onunload(): void {
    // Leaves are automatically cleaned up by Obsidian on unload
  }

  setSessionProposals(proposals: EditProposal[]): void {
    this.sharedProposals.clear();
    for (const p of proposals) {
      this.sharedProposals.set(p.id, p);
    }
    this.refreshDiffReviewViews();
  }

  registerProposal(proposal: EditProposal): void {
    this.sharedProposals.set(proposal.id, proposal);
    this.refreshDiffReviewViews();
  }

  getAllProposals(): EditProposal[] {
    return Array.from(this.sharedProposals.values()).reverse();
  }

  async openDiffReviewTab(proposalId?: string): Promise<void> {
    const { workspace } = this.app;
    let leaf: WorkspaceLeaf | null = null;
    const existing = workspace.getLeavesOfType(VIEW_TYPE_DIFF_REVIEW);

    if (existing.length > 0) {
      leaf = existing[0];
    } else {
      leaf = workspace.getLeaf("tab");
      await leaf.setViewState({
        type: VIEW_TYPE_DIFF_REVIEW,
        active: true,
      });
    }

    if (leaf) {
      await workspace.revealLeaf(leaf);
      if (leaf.view instanceof GeminiDiffReviewView) {
        if (proposalId) {
          leaf.view.setFocusedProposal(proposalId);
        } else {
          leaf.view.render();
        }
      }
    }
  }

  async applyProposalFromAnyView(proposal: EditProposal): Promise<void> {
    const res = await applyProposal(this.app, proposal);
    if (res.ok) {
      new Notice(`적용 완료: ${proposal.path}`);
    } else {
      new Notice(`적용 실패: ${res.error}`, 6000);
    }
    await this.syncAfterProposalMutation();
  }

  async rejectProposalFromAnyView(proposal: EditProposal): Promise<void> {
    proposal.status = "rejected";
    await this.syncAfterProposalMutation();
  }

  private async syncAfterProposalMutation(): Promise<void> {
    this.refreshDiffReviewViews();
    const assistantLeaves = this.app.workspace.getLeavesOfType(
      VIEW_TYPE_GEMINI_ASSISTANT
    );
    for (const leaf of assistantLeaves) {
      if (leaf.view instanceof GeminiAssistantView) {
        await leaf.view.onProposalStateUpdated();
      }
    }
  }

  private refreshDiffReviewViews(): void {
    const diffLeaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_DIFF_REVIEW);
    for (const leaf of diffLeaves) {
      if (leaf.view instanceof GeminiDiffReviewView) {
        leaf.view.render();
      }
    }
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
