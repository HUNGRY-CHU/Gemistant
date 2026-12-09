import { ItemView, Notice, TFile, WorkspaceLeaf } from "obsidian";
import { getTranslations } from "./i18n";
import type GeminiVaultPlugin from "./main";
import { EditProposal } from "./types";

export const VIEW_TYPE_DIFF_REVIEW = "gemini-vault-diff-review-view";

export class GeminiDiffReviewView extends ItemView {
  plugin: GeminiVaultPlugin;
  private selectedProposalId: string | null = null;

  constructor(leaf: WorkspaceLeaf, plugin: GeminiVaultPlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  getViewType(): string {
    return VIEW_TYPE_DIFF_REVIEW;
  }

  getDisplayText(): string {
    return getTranslations(this.plugin.settings.language).diffTabTitle;
  }

  getIcon(): string {
    return "file-diff";
  }

  setFocusedProposal(proposalId: string): void {
    this.selectedProposalId = proposalId;
    this.render();
  }

  async onOpen(): Promise<void> {
    this.render();
  }

  render(): void {
    const t = getTranslations(this.plugin.settings.language);
    const container = this.contentEl;
    container.empty();
    container.addClass("gva-diff-tab-container");

    const proposals = this.plugin.getAllProposals();

    const header = container.createDiv({ cls: "gva-diff-tab-header" });
    const titleWrap = header.createDiv({ cls: "gva-diff-tab-title-wrap" });
    titleWrap.createEl("h3", {
      cls: "gva-diff-tab-title",
      text: t.diffTabHeading,
    });

    const pendingCount = proposals.filter((p) => p.status === "pending").length;
    titleWrap.createSpan({
      cls: "gva-diff-tab-subtitle",
      text:
        proposals.length === 0
          ? t.diffTabEmptyCount
          : t.diffTabCount(proposals.length, pendingCount),
    });

    if (pendingCount > 1) {
      const applyAllBtn = header.createEl("button", {
        cls: "gva-btn mod-cta",
        text: t.applyAllPendingBtn(pendingCount),
      });
      applyAllBtn.addEventListener("click", () => {
        void (async () => {
          for (const p of proposals) {
            if (p.status === "pending") {
              await this.plugin.applyProposalFromAnyView(p);
            }
          }
        })();
      });
    }

    if (proposals.length === 0) {
      const empty = container.createDiv({ cls: "gva-diff-tab-empty" });
      empty.setText(t.diffTabEmptyDesc);
      return;
    }

    const activeProposal =
      proposals.find((p) => p.id === this.selectedProposalId) ??
      proposals.find((p) => p.status === "pending") ??
      proposals[0];
    this.selectedProposalId = activeProposal.id;

    if (proposals.length > 1) {
      const selector = container.createDiv({ cls: "gva-diff-tab-selector" });
      for (const p of proposals) {
        const pill = selector.createEl("button", {
          cls: `gva-diff-tab-pill ${
            p.id === activeProposal.id ? "is-selected" : ""
          }`,
        });
        const statusDot =
          p.status === "applied"
            ? "✓ "
            : p.status === "rejected"
            ? "✕ "
            : p.status === "conflict"
            ? "! "
            : "● ";
        pill.setText(`${statusDot}${p.path} (+${p.addedLines}/-${p.removedLines})`);
        pill.addEventListener("click", () => {
          this.selectedProposalId = p.id;
          this.render();
        });
      }
    }

    this.renderProposalDetail(container, activeProposal);
  }

  private renderProposalDetail(
    parent: HTMLElement,
    proposal: EditProposal
  ): void {
    const t = getTranslations(this.plugin.settings.language);
    const card = parent.createDiv({
      cls: `gva-diff-tab-card gva-status-${proposal.status}`,
    });

    const metaRow = card.createDiv({ cls: "gva-proposal-head" });
    metaRow.createSpan({
      cls: `gva-badge gva-badge-${proposal.type}`,
      text: proposal.type === "create" ? t.badgeCreate : t.badgeEdit,
    });

    const fileLink = metaRow.createEl("a", {
      cls: "gva-proposal-path",
      text: proposal.path,
    });
    fileLink.addEventListener("click", (e) => {
      e.preventDefault();
      void this.openTargetNote(proposal.path);
    });

    metaRow.createSpan({
      cls: "gva-diff-stats",
      text: `+${proposal.addedLines} / -${proposal.removedLines}`,
    });

    const statusLabelMap: Record<EditProposal["status"], string> = {
      pending: t.statusPending,
      applied: t.statusApplied,
      rejected: t.statusRejected,
      conflict: t.statusConflict,
    };
    metaRow.createSpan({
      cls: `gva-status-pill gva-pill-${proposal.status}`,
      text: statusLabelMap[proposal.status],
    });

    if (proposal.reason) {
      card.createDiv({
        cls: "gva-diff-tab-reason",
        text: proposal.reason,
      });
    }

    if (proposal.status === "pending") {
      const topActions = card.createDiv({ cls: "gva-proposal-actions" });
      const openNoteBtn = topActions.createEl("button", {
        cls: "gva-btn",
        text: t.openNoteBtn,
      });
      openNoteBtn.addEventListener("click", () => {
        void this.openTargetNote(proposal.path);
      });

      const applyBtn = topActions.createEl("button", {
        cls: "gva-btn mod-cta",
        text: t.applyBtn,
      });
      applyBtn.addEventListener("click", () => {
        void this.plugin.applyProposalFromAnyView(proposal);
      });

      const rejectBtn = topActions.createEl("button", {
        cls: "gva-btn",
        text: t.rejectBtn,
      });
      rejectBtn.addEventListener("click", () => {
        void this.plugin.rejectProposalFromAnyView(proposal);
      });
    }

    if (proposal.errorMessage) {
      card.createDiv({ cls: "gva-error-box", text: proposal.errorMessage });
    }

    const diffBox = card.createDiv({ cls: "gva-diff-box gva-diff-box-large" });
    for (const hunk of proposal.hunks) {
      diffBox.createDiv({ cls: "gva-diff-hunk-header", text: hunk.header });
      for (const line of hunk.lines) {
        const lineEl = diffBox.createDiv({
          cls: `gva-diff-line gva-diff-${line.type}`,
        });
        const oldNo = line.oldLineNo !== undefined ? String(line.oldLineNo) : "";
        const newNo = line.newLineNo !== undefined ? String(line.newLineNo) : "";
        lineEl.createSpan({ cls: "gva-diff-ln", text: oldNo });
        lineEl.createSpan({ cls: "gva-diff-ln", text: newNo });
        const prefix =
          line.type === "add" ? "+" : line.type === "del" ? "-" : " ";
        lineEl.createSpan({ cls: "gva-diff-sign", text: prefix });
        lineEl.createSpan({ cls: "gva-diff-code", text: line.text || " " });
      }
    }
  }

  private async openTargetNote(path: string): Promise<void> {
    const t = getTranslations(this.plugin.settings.language);
    const file = this.app.vault.getAbstractFileByPath(path);
    if (file instanceof TFile) {
      const leaf = this.app.workspace.getLeaf("tab");
      await leaf.openFile(file);
    } else {
      new Notice(t.fileNotFoundNotice(path));
    }
  }
}
