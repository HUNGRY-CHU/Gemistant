import {
  App,
  FuzzySuggestModal,
  ItemView,
  MarkdownRenderer,
  Notice,
  Platform,
  TFile,
  WorkspaceLeaf,
  setIcon,
} from "obsidian";
import { AgentCancelToken, runAgentTurn } from "./agent";
import type GeminiVaultPlugin from "./main";
import {
  ChatMessage,
  EditProposal,
  GeminiContent,
  TokenUsage,
  ToolTrace,
  createEmptyTokenUsage,
} from "./types";
import { applyProposal } from "./vaultTools";

export const VIEW_TYPE_GEMINI_ASSISTANT = "gemini-vault-assistant-view";

class NotePickerModal extends FuzzySuggestModal<TFile> {
  private onPick: (file: TFile) => void;

  constructor(app: App, onPick: (file: TFile) => void) {
    super(app);
    this.onPick = onPick;
    this.setPlaceholder("첨부할 노트 검색...");
  }

  getItems(): TFile[] {
    return this.app.vault
      .getMarkdownFiles()
      .sort((a, b) => b.stat.mtime - a.stat.mtime);
  }

  getItemText(file: TFile): string {
    return file.path;
  }

  onChooseItem(file: TFile): void {
    this.onPick(file);
  }
}

function formatTraceActor(t: ToolTrace): string {
  if (t.actor === "execution") {
    return t.subagentRole === "research" ? "[실행:연구]" : "[실행:편집]";
  }
  return "[오케]";
}

export class GeminiAssistantView extends ItemView {
  plugin: GeminiVaultPlugin;

  private messages: ChatMessage[] = [];
  private geminiHistory: GeminiContent[] = [];
  private proposals = new Map<string, EditProposal>();
  private attachedPaths: string[] = [];
  private sessionUsage: TokenUsage = createEmptyTokenUsage();

  private isRunning = false;
  private cancelToken: AgentCancelToken | null = null;
  private liveStatusText = "";
  private liveTraces: ToolTrace[] = [];

  private usageBadgeEl!: HTMLElement;
  private messagesEl!: HTMLElement;
  private attachmentsEl!: HTMLElement;
  private inputEl!: HTMLTextAreaElement;
  private sendBtnEl!: HTMLButtonElement;

  constructor(leaf: WorkspaceLeaf, plugin: GeminiVaultPlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  getViewType(): string {
    return VIEW_TYPE_GEMINI_ASSISTANT;
  }

  getDisplayText(): string {
    return "Gemini 어시스턴트";
  }

  getIcon(): string {
    return "sparkles";
  }

  async onOpen(): Promise<void> {
    this.buildLayout();
    this.renderMessages();
    this.renderAttachments();
    this.updateHeaderUsage();
  }

  async onClose(): Promise<void> {
    if (this.cancelToken) {
      this.cancelToken.cancelled = true;
    }
  }

  attachNotePath(path: string): void {
    if (!this.attachedPaths.includes(path)) {
      this.attachedPaths.push(path);
      this.renderAttachments();
    }
    this.inputEl?.focus();
  }

  private buildLayout(): void {
    const container = this.contentEl;
    container.empty();
    container.addClass("gva-view-container");

    // Header
    const header = container.createDiv({ cls: "gva-header" });
    const titleGroup = header.createDiv({ cls: "gva-header-left" });
    titleGroup.createSpan({ cls: "gva-title", text: "Gemini 어시스턴트" });
    this.usageBadgeEl = titleGroup.createSpan({ cls: "gva-usage-badge" });

    const actions = header.createDiv({ cls: "gva-header-actions" });

    const newChatBtn = actions.createEl("button", {
      cls: "gva-icon-btn",
      attr: { "aria-label": "새 대화", title: "새 대화" },
    });
    setIcon(newChatBtn, "message-square-plus");
    newChatBtn.addEventListener("click", () => this.resetConversation());

    const settingsBtn = actions.createEl("button", {
      cls: "gva-icon-btn",
      attr: { "aria-label": "설정 열기", title: "설정 열기" },
    });
    setIcon(settingsBtn, "settings");
    settingsBtn.addEventListener("click", () => {
      const settingManager = (
        this.app as unknown as {
          setting?: { open: () => void; openTabById: (id: string) => void };
        }
      ).setting;
      if (settingManager) {
        settingManager.open();
        settingManager.openTabById(this.plugin.manifest.id);
      }
    });

    // Scrollable messages area
    this.messagesEl = container.createDiv({ cls: "gva-messages" });

    // Composer footer
    const composer = container.createDiv({ cls: "gva-composer" });

    const toolbar = composer.createDiv({ cls: "gva-composer-toolbar" });
    const attachBtn = toolbar.createEl("button", {
      cls: "gva-chip-btn",
      text: "+ 노트 첨부",
    });
    attachBtn.addEventListener("click", () => {
      new NotePickerModal(this.app, (file) => {
        this.attachNotePath(file.path);
      }).open();
    });

    const activeBtn = toolbar.createEl("button", {
      cls: "gva-chip-btn",
      text: "+ 현재 노트",
    });
    activeBtn.addEventListener("click", () => {
      const active = this.app.workspace.getActiveFile();
      if (!active) {
        new Notice("현재 열려 있는 노트가 없습니다.");
        return;
      }
      this.attachNotePath(active.path);
    });

    const modeChip = toolbar.createEl("button", {
      cls: "gva-chip-btn gva-mode-chip",
      text: this.plugin.settings.dualModelMode ? "듀얼 모델 ON" : "단일 모델",
      attr: { title: "클릭하여 오케스트레이션/실행 모델 분리 모드 전환" },
    });
    modeChip.addEventListener("click", async () => {
      this.plugin.settings.dualModelMode = !this.plugin.settings.dualModelMode;
      await this.plugin.saveSettings();
      modeChip.setText(
        this.plugin.settings.dualModelMode ? "듀얼 모델 ON" : "단일 모델"
      );
      this.updateHeaderUsage();
    });

    this.attachmentsEl = composer.createDiv({ cls: "gva-attachments" });

    const inputRow = composer.createDiv({ cls: "gva-input-row" });
    this.inputEl = inputRow.createEl("textarea", {
      cls: "gva-textarea",
      attr: {
        placeholder: Platform.isMobile
          ? "노트에 대해 질문하거나 수정을 요청하세요..."
          : "질문 또는 수정 요청 (Enter 전송, Shift+Enter 줄바꿈)",
        rows: "2",
      },
    });

    this.inputEl.addEventListener("input", () => this.autoResizeTextarea());
    this.inputEl.addEventListener("keydown", (e: KeyboardEvent) => {
      if (e.isComposing || Platform.isMobile) return;
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        void this.handleSendOrStop();
      }
    });

    this.sendBtnEl = inputRow.createEl("button", {
      cls: "gva-send-btn mod-cta",
      text: "전송",
    });
    this.sendBtnEl.addEventListener("click", () => {
      void this.handleSendOrStop();
    });
  }

  private autoResizeTextarea(): void {
    this.inputEl.style.height = "auto";
    const nextHeight = Math.min(this.inputEl.scrollHeight, 160);
    this.inputEl.style.height = `${Math.max(nextHeight, 44)}px`;
  }

  private resetConversation(): void {
    if (this.isRunning && this.cancelToken) {
      this.cancelToken.cancelled = true;
    }
    this.messages = [];
    this.geminiHistory = [];
    this.proposals.clear();
    this.attachedPaths = [];
    this.liveStatusText = "";
    this.liveTraces = [];
    this.sessionUsage = createEmptyTokenUsage();
    this.renderMessages();
    this.renderAttachments();
    this.updateHeaderUsage();
  }

  private updateHeaderUsage(): void {
    const { orchestrator, execution } = this.sessionUsage;
    const totalIn = orchestrator.promptTokens + execution.promptTokens;
    const totalOut = orchestrator.outputTokens + execution.outputTokens;

    const modelSummary = this.plugin.settings.dualModelMode
      ? `O:${this.plugin.settings.orchestratorModel} · E:${this.plugin.settings.executionModel}`
      : this.plugin.settings.orchestratorModel;

    if (totalIn === 0 && totalOut === 0) {
      this.usageBadgeEl.setText(modelSummary);
      return;
    }
    this.usageBadgeEl.setText(
      `${modelSummary} | In ${totalIn.toLocaleString()} / Out ${totalOut.toLocaleString()}`
    );
  }

  private renderAttachments(): void {
    this.attachmentsEl.empty();
    if (this.attachedPaths.length === 0) {
      this.attachmentsEl.style.display = "none";
      return;
    }
    this.attachmentsEl.style.display = "flex";

    for (const path of this.attachedPaths) {
      const chip = this.attachmentsEl.createDiv({ cls: "gva-attachment-chip" });
      chip.createSpan({ text: path });
      const removeBtn = chip.createSpan({
        cls: "gva-attachment-remove",
        text: "×",
      });
      removeBtn.addEventListener("click", () => {
        this.attachedPaths = this.attachedPaths.filter((p) => p !== path);
        this.renderAttachments();
      });
    }
  }

  private renderMessages(): void {
    const el = this.messagesEl;
    el.empty();

    if (this.messages.length === 0 && !this.isRunning) {
      const empty = el.createDiv({ cls: "gva-empty-state" });
      empty.createEl("div", {
        cls: "gva-empty-title",
        text: "보관함 AI 어시스턴트",
      });
      empty.createEl("div", {
        cls: "gva-empty-desc",
        text: "오케스트레이션 모델이 계획을 세우고, 실행 모델이 노트를 읽고 Diff 수정안을 만듭니다. 모든 수정은 승인 후에만 반영됩니다.",
      });

      const starters = [
        "현재 열린 노트의 핵심 내용을 요약해줘",
        "현재 노트의 오탈자와 문장 흐름을 개선할 수정안을 제안해줘",
        "최근 작성한 노트들에서 관련된 주제와 연결할 링크를 찾아줘",
      ];
      const starterList = empty.createDiv({ cls: "gva-starter-list" });
      for (const prompt of starters) {
        const btn = starterList.createEl("button", {
          cls: "gva-starter-btn",
          text: prompt,
        });
        btn.addEventListener("click", () => {
          this.inputEl.value = prompt;
          this.autoResizeTextarea();
          void this.handleSendOrStop();
        });
      }
      return;
    }

    for (const msg of this.messages) {
      const row = el.createDiv({
        cls: `gva-msg gva-msg-${msg.role}`,
      });

      if (msg.attachedNotePaths && msg.attachedNotePaths.length > 0) {
        const refs = row.createDiv({ cls: "gva-msg-refs" });
        for (const path of msg.attachedNotePaths) {
          const link = refs.createEl("a", {
            cls: "gva-ref-link",
            text: `[[${path}]]`,
          });
          link.addEventListener("click", (e) => {
            e.preventDefault();
            void this.openNote(path);
          });
        }
      }

      if (msg.toolTraces && msg.toolTraces.length > 0) {
        const details = row.createEl("details", { cls: "gva-traces" });
        details.createEl("summary", {
          text: `작업/도구 실행 기록 (${msg.toolTraces.length}건)`,
        });
        const list = details.createEl("ul", { cls: "gva-trace-list" });
        for (const t of msg.toolTraces) {
          const li = list.createEl("li", {
            cls: t.ok ? "gva-trace-ok" : "gva-trace-err",
          });
          li.createSpan({
            cls: `gva-actor-tag gva-actor-${t.actor}`,
            text: formatTraceActor(t),
          });
          li.appendText(` ${t.summary}`);
        }
      }

      if (msg.error) {
        row.createDiv({ cls: "gva-error-box", text: msg.error });
      } else if (msg.role === "user") {
        row.createDiv({ cls: "gva-msg-text", text: msg.text });
      } else {
        const mdContainer = row.createDiv({ cls: "gva-msg-markdown" });
        void MarkdownRenderer.render(this.app, msg.text, mdContainer, "", this);
      }

      if (msg.proposalIds && msg.proposalIds.length > 0) {
        this.renderProposalList(row, msg.proposalIds);
      }

      if (msg.usage) {
        const { orchestrator, execution } = msg.usage;
        const orchTotal = orchestrator.promptTokens + orchestrator.outputTokens;
        const execTotal = execution.promptTokens + execution.outputTokens;
        if (orchTotal > 0 || execTotal > 0) {
          const parts: string[] = [];
          if (orchTotal > 0) {
            parts.push(
              `오케 ${orchestrator.promptTokens.toLocaleString()}/${orchestrator.outputTokens.toLocaleString()}`
            );
          }
          if (execTotal > 0) {
            parts.push(
              `실행 ${execution.promptTokens.toLocaleString()}/${execution.outputTokens.toLocaleString()}`
            );
          }
          row.createDiv({
            cls: "gva-msg-usage",
            text: `토큰(In/Out): ${parts.join(" · ")}`,
          });
        }
      }
    }

    if (this.isRunning) {
      const statusBox = el.createDiv({ cls: "gva-live-status" });
      statusBox.createDiv({
        cls: "gva-live-label",
        text: this.liveStatusText || "처리 중...",
      });
      if (this.liveTraces.length > 0) {
        const traceList = statusBox.createDiv({ cls: "gva-live-traces" });
        for (const t of this.liveTraces.slice(-5)) {
          const item = traceList.createDiv({
            cls: t.ok ? "gva-trace-ok" : "gva-trace-err",
          });
          item.createSpan({
            cls: `gva-actor-tag gva-actor-${t.actor}`,
            text: formatTraceActor(t),
          });
          item.appendText(` ${t.summary}`);
        }
      }
    }

    el.scrollTop = el.scrollHeight;
  }

  private renderProposalList(parent: HTMLElement, proposalIds: string[]): void {
    const proposals = proposalIds
      .map((id) => this.proposals.get(id))
      .filter((p): p is EditProposal => Boolean(p));

    if (proposals.length === 0) return;

    const wrap = parent.createDiv({ cls: "gva-proposals-wrap" });

    const pendingOnes = proposals.filter((p) => p.status === "pending");
    if (pendingOnes.length > 1) {
      const batchBar = wrap.createDiv({ cls: "gva-batch-bar" });
      const applyAllBtn = batchBar.createEl("button", {
        cls: "gva-btn mod-cta",
        text: `모든 수정안 적용 (${pendingOnes.length}건)`,
      });
      applyAllBtn.addEventListener("click", async () => {
        for (const p of pendingOnes) {
          await this.handleApplyProposal(p);
        }
      });
    }

    for (const proposal of proposals) {
      const card = wrap.createDiv({
        cls: `gva-proposal-card gva-status-${proposal.status}`,
      });

      const head = card.createDiv({ cls: "gva-proposal-head" });
      head.createSpan({
        cls: `gva-badge gva-badge-${proposal.type}`,
        text: proposal.type === "create" ? "새 노트" : "수정",
      });

      const fileLink = head.createEl("a", {
        cls: "gva-proposal-path",
        text: proposal.path,
      });
      fileLink.addEventListener("click", (e) => {
        e.preventDefault();
        void this.openNote(proposal.path);
      });

      head.createSpan({
        cls: "gva-diff-stats",
        text: `+${proposal.addedLines} / -${proposal.removedLines}`,
      });

      const statusLabelMap: Record<EditProposal["status"], string> = {
        pending: "확인 대기",
        applied: "적용됨",
        rejected: "거절됨",
        conflict: "충돌",
      };
      head.createSpan({
        cls: `gva-status-pill gva-pill-${proposal.status}`,
        text: statusLabelMap[proposal.status],
      });

      if (proposal.reason) {
        card.createDiv({ cls: "gva-proposal-reason", text: proposal.reason });
      }

      const diffBox = card.createDiv({ cls: "gva-diff-box" });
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

      if (proposal.errorMessage) {
        card.createDiv({ cls: "gva-error-box", text: proposal.errorMessage });
      }

      if (proposal.status === "pending") {
        const btnRow = card.createDiv({ cls: "gva-proposal-actions" });
        const applyBtn = btnRow.createEl("button", {
          cls: "gva-btn mod-cta",
          text: "적용",
        });
        applyBtn.addEventListener("click", () => {
          void this.handleApplyProposal(proposal);
        });

        const rejectBtn = btnRow.createEl("button", {
          cls: "gva-btn",
          text: "거절",
        });
        rejectBtn.addEventListener("click", () => {
          proposal.status = "rejected";
          this.renderMessages();
        });
      }
    }
  }

  private async handleApplyProposal(proposal: EditProposal): Promise<void> {
    const res = await applyProposal(this.app, proposal);
    if (res.ok) {
      new Notice(`적용 완료: ${proposal.path}`);
    } else {
      new Notice(`적용 실패: ${res.error}`, 6000);
    }
    this.renderMessages();
  }

  private async openNote(path: string): Promise<void> {
    const file = this.app.vault.getAbstractFileByPath(path);
    if (file instanceof TFile) {
      const leaf = this.app.workspace.getLeaf(false);
      await leaf.openFile(file);
    } else {
      new Notice(`파일을 찾을 수 없습니다: ${path}`);
    }
  }

  private async handleSendOrStop(): Promise<void> {
    if (this.isRunning) {
      if (this.cancelToken) {
        this.cancelToken.cancelled = true;
      }
      this.sendBtnEl.setText("중단 중...");
      this.sendBtnEl.disabled = true;
      return;
    }

    const rawText = this.inputEl.value.trim();
    if (!rawText) return;

    if (!this.plugin.settings.apiKey.trim()) {
      new Notice("먼저 설정에서 Gemini API 키를 입력해 주세요.", 5000);
      return;
    }

    const attached = [...this.attachedPaths];
    this.inputEl.value = "";
    this.autoResizeTextarea();
    this.attachedPaths = [];
    this.renderAttachments();

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      text: rawText,
      attachedNotePaths: attached,
      createdAt: Date.now(),
    };
    this.messages.push(userMsg);

    this.isRunning = true;
    this.liveStatusText = "Gemini 연결 중...";
    this.liveTraces = [];
    this.cancelToken = { cancelled: false };
    this.sendBtnEl.setText("중단");
    this.sendBtnEl.removeClass("mod-cta");
    this.renderMessages();

    const createdProposalIds: string[] = [];

    try {
      const result = await runAgentTurn({
        app: this.app,
        settings: this.plugin.settings,
        history: this.geminiHistory,
        userText: rawText,
        attachedNotePaths: attached,
        cancelToken: this.cancelToken,
        callbacks: {
          onStatus: (statusText) => {
            this.liveStatusText = statusText;
            this.renderMessages();
          },
          onToolTrace: (trace) => {
            this.liveTraces.push(trace);
            this.renderMessages();
          },
          onProposalCreated: (proposal) => {
            this.proposals.set(proposal.id, proposal);
            createdProposalIds.push(proposal.id);
          },
        },
      });

      this.geminiHistory = result.history;
      this.sessionUsage.orchestrator.promptTokens +=
        result.usage.orchestrator.promptTokens;
      this.sessionUsage.orchestrator.outputTokens +=
        result.usage.orchestrator.outputTokens;
      this.sessionUsage.orchestrator.thinkingTokens +=
        result.usage.orchestrator.thinkingTokens;
      this.sessionUsage.orchestrator.cachedTokens +=
        result.usage.orchestrator.cachedTokens;
      this.sessionUsage.execution.promptTokens +=
        result.usage.execution.promptTokens;
      this.sessionUsage.execution.outputTokens +=
        result.usage.execution.outputTokens;
      this.sessionUsage.execution.thinkingTokens +=
        result.usage.execution.thinkingTokens;
      this.sessionUsage.execution.cachedTokens +=
        result.usage.execution.cachedTokens;
      this.updateHeaderUsage();

      this.messages.push({
        id: `a_${Date.now()}`,
        role: "assistant",
        text: result.replyText,
        toolTraces: [...this.liveTraces],
        proposalIds: createdProposalIds,
        usage: result.usage,
        createdAt: Date.now(),
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      this.messages.push({
        id: `a_${Date.now()}`,
        role: "assistant",
        text: "",
        toolTraces: [...this.liveTraces],
        proposalIds: createdProposalIds,
        error: errMsg,
        createdAt: Date.now(),
      });
    } finally {
      this.isRunning = false;
      this.cancelToken = null;
      this.liveStatusText = "";
      this.sendBtnEl.disabled = false;
      this.sendBtnEl.setText("전송");
      this.sendBtnEl.addClass("mod-cta");
      this.renderMessages();
    }
  }
}
