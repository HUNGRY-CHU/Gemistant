import {
  App,
  FuzzySuggestModal,
  ItemView,
  MarkdownRenderer,
  Notice,
  TFile,
  TFolder,
  WorkspaceLeaf,
  setIcon,
} from "obsidian";
import { AgentCancelToken, runAgentTurn } from "./agent";
import {
  deleteConversationFile,
  deriveConversationTitle,
  listSavedConversations,
  loadConversationFromFile,
  normalizeHistoryFolder,
  saveConversationToVault,
} from "./chatStore";
import { TranslationSet, getTranslations } from "./i18n";
import type GeminiVaultPlugin from "./main";
import {
  AttachedRef,
  ChatMessage,
  ConversationSummary,
  EditProposal,
  GeminiContent,
  SavedConversation,
  TokenUsage,
  ToolTrace,
  createEmptyTokenUsage,
} from "./types";

export const VIEW_TYPE_GEMINI_ASSISTANT = "gemini-vault-assistant-view";

class NotePickerModal extends FuzzySuggestModal<TFile> {
  private onPick: (file: TFile) => void;

  constructor(app: App, placeholder: string, onPick: (file: TFile) => void) {
    super(app);
    this.onPick = onPick;
    this.setPlaceholder(placeholder);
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

interface MentionMatch {
  type: "file" | "folder";
  path: string;
  display: string;
}

interface ActiveMentionQuery {
  startIndex: number;
  endIndex: number;
  query: string;
}

function formatTraceActor(trace: ToolTrace, t: TranslationSet): string {
  if (trace.actor === "execution") {
    return trace.subagentRole === "research"
      ? t.actorExecResearch
      : t.actorExecEditor;
  }
  return t.actorOrch;
}

function generateSessionId(): string {
  return `chat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function formatTimestamp(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}`;
}

export class GeminiAssistantView extends ItemView {
  plugin: GeminiVaultPlugin;

  private sessionId = generateSessionId();
  private sessionTitle = "";
  private sessionCreatedAt = Date.now();
  private sessionUpdatedAt = Date.now();
  private sessionFilePath = "";

  private messages: ChatMessage[] = [];
  private geminiHistory: GeminiContent[] = [];
  private proposals = new Map<string, EditProposal>();
  private attachedRefs: AttachedRef[] = [];
  private sessionUsage: TokenUsage = createEmptyTokenUsage();

  private isRunning = false;
  private cancelToken: AgentCancelToken | null = null;
  private liveStatusText = "";
  private liveTraces: ToolTrace[] = [];

  private showHistoryPanel = false;
  private historySearchQuery = "";
  private historyItems: ConversationSummary[] = [];
  private isLoadingHistory = false;

  private mentionMatches: MentionMatch[] = [];
  private mentionActiveIdx = 0;
  private activeMentionRange: ActiveMentionQuery | null = null;

  private usageBadgeEl!: HTMLElement;
  private historyBtnEl!: HTMLButtonElement;
  private messagesEl!: HTMLElement;
  private mentionPopupEl!: HTMLElement;
  private attachmentsEl!: HTMLElement;
  private inputEl!: HTMLTextAreaElement;
  private sendBtnEl!: HTMLButtonElement;

  constructor(leaf: WorkspaceLeaf, plugin: GeminiVaultPlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  private t(): TranslationSet {
    return getTranslations(this.plugin.settings.language);
  }

  getViewType(): string {
    return VIEW_TYPE_GEMINI_ASSISTANT;
  }

  getDisplayText(): string {
    return this.t().assistantTitle;
  }

  getIcon(): string {
    return "sparkles";
  }

  refreshLanguage(): void {
    const draft = this.inputEl?.value ?? "";
    this.buildLayout();
    if (draft) {
      this.inputEl.value = draft;
      this.autoResizeTextarea();
    }
    this.renderMessages();
    this.renderAttachments();
    this.updateHeaderUsage();
  }

  async onProposalStateUpdated(): Promise<void> {
    this.renderMessages();
    await this.persistCurrentSession();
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
    this.addAttachedRef({ type: "file", path });
    this.inputEl?.focus();
  }

  private addAttachedRef(ref: AttachedRef): void {
    const exists = this.attachedRefs.some(
      (r) => r.type === ref.type && r.path === ref.path
    );
    if (!exists) {
      this.attachedRefs.push(ref);
      this.renderAttachments();
    }
  }

  private buildLayout(): void {
    const t = this.t();
    const container = this.contentEl;
    container.empty();
    container.addClass("gva-view-container");

    // Header
    const header = container.createDiv({ cls: "gva-header" });
    const titleGroup = header.createDiv({ cls: "gva-header-left" });
    titleGroup.createSpan({ cls: "gva-title", text: t.assistantTitle });
    this.usageBadgeEl = titleGroup.createSpan({ cls: "gva-usage-badge" });

    const actions = header.createDiv({ cls: "gva-header-actions" });

    this.historyBtnEl = actions.createEl("button", {
      cls: `gva-icon-btn ${this.showHistoryPanel ? "is-active" : ""}`,
      attr: { "aria-label": t.historyBtnLabel, title: t.historyBtnLabel },
    });
    setIcon(this.historyBtnEl, "history");
    this.historyBtnEl.addEventListener("click", () => {
      void this.toggleHistoryPanel();
    });

    const newChatBtn = actions.createEl("button", {
      cls: "gva-icon-btn",
      attr: { "aria-label": t.newChatBtnLabel, title: t.newChatBtnLabel },
    });
    setIcon(newChatBtn, "message-square-plus");
    newChatBtn.addEventListener("click", () => this.resetConversation());

    const settingsBtn = actions.createEl("button", {
      cls: "gva-icon-btn",
      attr: { "aria-label": t.settingsBtnLabel, title: t.settingsBtnLabel },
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

    // Scrollable main body
    this.messagesEl = container.createDiv({ cls: "gva-messages" });

    // Composer footer
    const composer = container.createDiv({ cls: "gva-composer" });

    this.mentionPopupEl = composer.createDiv({ cls: "gva-mention-popup" });

    const toolbar = composer.createDiv({ cls: "gva-composer-toolbar" });
    const attachBtn = toolbar.createEl("button", {
      cls: "gva-chip-btn",
      text: t.attachNoteBtn,
    });
    attachBtn.addEventListener("click", () => {
      new NotePickerModal(this.app, this.t().notePickerPlaceholder, (file) => {
        this.attachNotePath(file.path);
      }).open();
    });

    const activeBtn = toolbar.createEl("button", {
      cls: "gva-chip-btn",
      text: t.attachActiveBtn,
    });
    activeBtn.addEventListener("click", () => {
      const active = this.app.workspace.getActiveFile();
      if (!active) {
        new Notice(this.t().noActiveNoteNotice);
        return;
      }
      this.attachNotePath(active.path);
    });

    const modeChip = toolbar.createEl("button", {
      cls: "gva-chip-btn gva-mode-chip",
      text: this.plugin.settings.dualModelMode
        ? t.dualModeOn
        : t.singleModeLabel,
      attr: { title: t.dualModeToggleTooltip },
    });
    modeChip.addEventListener("click", () => {
      void (async () => {
        this.plugin.settings.dualModelMode = !this.plugin.settings.dualModelMode;
        await this.plugin.saveSettings();
        const curT = this.t();
        modeChip.setText(
          this.plugin.settings.dualModelMode
            ? curT.dualModeOn
            : curT.singleModeLabel
        );
        this.updateHeaderUsage();
      })();
    });

    this.attachmentsEl = composer.createDiv({ cls: "gva-attachments gva-hidden" });

    const inputRow = composer.createDiv({ cls: "gva-input-row" });
    this.inputEl = inputRow.createEl("textarea", {
      cls: "gva-textarea",
      attr: {
        placeholder: t.composerPlaceholder,
        rows: "2",
        enterkeyhint: "send",
      },
    });

    this.inputEl.addEventListener("input", () => {
      this.autoResizeTextarea();
      this.updateMentionSuggestions();
    });

    this.inputEl.addEventListener("click", () => {
      this.updateMentionSuggestions();
    });

    this.inputEl.addEventListener("keydown", (e: KeyboardEvent) => {
      if (this.mentionMatches.length > 0 && this.activeMentionRange) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          this.mentionActiveIdx =
            (this.mentionActiveIdx + 1) % this.mentionMatches.length;
          this.renderMentionPopup();
          return;
        }
        if (e.key === "ArrowUp") {
          e.preventDefault();
          this.mentionActiveIdx =
            (this.mentionActiveIdx - 1 + this.mentionMatches.length) %
            this.mentionMatches.length;
          this.renderMentionPopup();
          return;
        }
        if (e.key === "Tab" || (e.key === "Enter" && !e.shiftKey)) {
          e.preventDefault();
          const chosen = this.mentionMatches[this.mentionActiveIdx];
          if (chosen) {
            this.applyMentionSelection(chosen);
          }
          return;
        }
        if (e.key === "Escape") {
          e.preventDefault();
          this.closeMentionPopup();
          return;
        }
      }

      if (
        e.key === "Enter" &&
        !e.shiftKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        e.preventDefault();
        if (e.isComposing) {
          window.setTimeout(() => {
            void this.handleSendOrStop();
          }, 15);
        } else {
          void this.handleSendOrStop();
        }
      }
    });

    this.sendBtnEl = inputRow.createEl("button", {
      cls: `gva-send-btn ${this.isRunning ? "" : "mod-cta"}`,
      text: this.isRunning ? t.stopBtn : t.sendBtn,
    });
    this.sendBtnEl.addEventListener("click", () => {
      void this.handleSendOrStop();
    });
  }

  // =========================================================
  // @ Mention Autocomplete (Folders & Markdown Files)
  // =========================================================

  private updateMentionSuggestions(): void {
    const cursor = this.inputEl.selectionStart ?? this.inputEl.value.length;
    const textBefore = this.inputEl.value.slice(0, cursor);
    const match = /(?:^|\s)@([^\n@]*)$/.exec(textBefore);

    if (!match) {
      this.closeMentionPopup();
      return;
    }

    const rawQuery = match[1];
    const atPos = textBefore.lastIndexOf("@");
    if (atPos === -1) {
      this.closeMentionPopup();
      return;
    }

    const q = rawQuery.trim().toLowerCase();
    const candidates = this.collectMentionCandidates(q);

    if (candidates.length === 0) {
      this.closeMentionPopup();
      return;
    }

    this.activeMentionRange = {
      startIndex: atPos,
      endIndex: cursor,
      query: rawQuery,
    };
    this.mentionMatches = candidates;
    if (this.mentionActiveIdx >= candidates.length) {
      this.mentionActiveIdx = 0;
    }
    this.renderMentionPopup();
  }

  private collectMentionCandidates(queryLower: string): MentionMatch[] {
    const historyFolder = normalizeHistoryFolder(
      this.plugin.settings.chatHistoryFolder
    );
    const items: Array<{ item: MentionMatch; score: number }> = [];

    for (const abstract of this.app.vault.getAllLoadedFiles()) {
      if (abstract.path === "/" || abstract.path === "") continue;
      const isHistory =
        abstract.path === historyFolder ||
        abstract.path.startsWith(`${historyFolder}/`);
      if (isHistory && !queryLower.includes(historyFolder.toLowerCase())) {
        continue;
      }

      if (abstract instanceof TFolder) {
        const lower = abstract.path.toLowerCase();
        if (queryLower && !lower.includes(queryLower)) continue;
        const nameLower = abstract.name.toLowerCase();
        const score = !queryLower
          ? 2
          : nameLower.startsWith(queryLower)
          ? 0
          : lower.startsWith(queryLower)
          ? 1
          : 3;
        items.push({
          item: {
            type: "folder",
            path: abstract.path,
            display: `${abstract.path}/`,
          },
          score,
        });
      } else if (abstract instanceof TFile && abstract.extension === "md") {
        const lower = abstract.path.toLowerCase();
        if (queryLower && !lower.includes(queryLower)) continue;
        const baseLower = abstract.basename.toLowerCase();
        const score = !queryLower
          ? 4
          : baseLower.startsWith(queryLower)
          ? 0
          : lower.startsWith(queryLower)
          ? 1
          : 4;
        items.push({
          item: {
            type: "file",
            path: abstract.path,
            display: abstract.path,
          },
          score,
        });
      }
    }

    items.sort((a, b) => {
      if (a.score !== b.score) return a.score - b.score;
      if (a.item.type !== b.item.type) {
        return a.item.type === "folder" ? -1 : 1;
      }
      return a.item.path.localeCompare(b.item.path);
    });

    return items.slice(0, 15).map((entry) => entry.item);
  }

  private renderMentionPopup(): void {
    const t = this.t();
    const popup = this.mentionPopupEl;
    popup.empty();

    if (this.mentionMatches.length === 0) {
      popup.removeClass("is-open");
      return;
    }

    popup.addClass("is-open");
    const header = popup.createDiv({ cls: "gva-mention-header" });
    header.setText(t.mentionHeader);

    this.mentionMatches.forEach((item, idx) => {
      const row = popup.createDiv({
        cls: `gva-mention-item ${
          idx === this.mentionActiveIdx ? "is-active" : ""
        }`,
      });

      row.createSpan({
        cls: `gva-mention-type gva-mention-${item.type}`,
        text: item.type === "folder" ? t.mentionFolderBadge : t.mentionFileBadge,
      });
      row.createSpan({
        cls: "gva-mention-path",
        text: item.display,
      });

      row.addEventListener("mousedown", (e) => {
        e.preventDefault();
        this.applyMentionSelection(item);
      });
    });
  }

  private applyMentionSelection(item: MentionMatch): void {
    const range = this.activeMentionRange;
    if (!range) return;

    const val = this.inputEl.value;
    const token =
      item.type === "folder" ? `@${item.path}/ ` : `@${item.path} `;
    const nextValue =
      val.slice(0, range.startIndex) + token + val.slice(range.endIndex);

    this.inputEl.value = nextValue;
    const nextCursor = range.startIndex + token.length;
    this.inputEl.setSelectionRange(nextCursor, nextCursor);
    this.autoResizeTextarea();

    this.addAttachedRef({ type: item.type, path: item.path });
    this.closeMentionPopup();
    this.inputEl.focus();
  }

  private closeMentionPopup(): void {
    this.mentionMatches = [];
    this.activeMentionRange = null;
    this.mentionActiveIdx = 0;
    if (this.mentionPopupEl) {
      this.mentionPopupEl.removeClass("is-open");
      this.mentionPopupEl.empty();
    }
  }

  // =========================================================
  // Conversation History List & Persistence
  // =========================================================

  private async toggleHistoryPanel(): Promise<void> {
    this.showHistoryPanel = !this.showHistoryPanel;
    this.historyBtnEl.toggleClass("is-active", this.showHistoryPanel);

    if (this.showHistoryPanel) {
      this.isLoadingHistory = true;
      this.renderMessages();
      try {
        this.historyItems = await listSavedConversations(
          this.app,
          this.plugin.settings
        );
      } finally {
        this.isLoadingHistory = false;
        this.renderMessages();
      }
    } else {
      this.renderMessages();
    }
  }

  private async persistCurrentSession(): Promise<void> {
    if (this.messages.length === 0) return;

    this.sessionUpdatedAt = Date.now();
    const session: SavedConversation = {
      id: this.sessionId,
      title: this.sessionTitle || this.t().historyDefaultTitle,
      filePath: this.sessionFilePath,
      createdAt: this.sessionCreatedAt,
      updatedAt: this.sessionUpdatedAt,
      messages: this.messages,
      geminiHistory: this.geminiHistory,
      proposals: Array.from(this.proposals.values()),
      sessionUsage: this.sessionUsage,
    };
    session.title = deriveConversationTitle(session);
    this.sessionTitle = session.title;

    try {
      this.sessionFilePath = await saveConversationToVault(
        this.app,
        this.plugin.settings,
        session
      );
    } catch (err) {
      console.error("Failed to save Gemini conversation:", err);
    }
  }

  private async openSavedConversation(filePath: string): Promise<void> {
    const t = this.t();
    if (this.isRunning) {
      new Notice(t.historyBusyNotice);
      return;
    }

    const loaded = await loadConversationFromFile(this.app, filePath);
    if (!loaded) {
      new Notice(t.historyLoadError);
      return;
    }

    this.sessionId = loaded.id;
    this.sessionTitle = loaded.title;
    this.sessionCreatedAt = loaded.createdAt;
    this.sessionUpdatedAt = loaded.updatedAt;
    this.sessionFilePath = loaded.filePath;
    this.messages = loaded.messages ?? [];
    this.geminiHistory = loaded.geminiHistory ?? [];
    this.proposals = new Map(
      (loaded.proposals ?? []).map((p) => [p.id, p])
    );
    this.plugin.setSessionProposals(Array.from(this.proposals.values()));
    this.sessionUsage = loaded.sessionUsage ?? createEmptyTokenUsage();
    this.attachedRefs = [];
    this.showHistoryPanel = false;
    this.historyBtnEl.removeClass("is-active");

    this.renderAttachments();
    this.updateHeaderUsage();
    this.renderMessages();
  }

  private renderHistoryPanel(el: HTMLElement): void {
    const t = this.t();
    const panel = el.createDiv({ cls: "gva-history-panel" });
    const folderName = normalizeHistoryFolder(
      this.plugin.settings.chatHistoryFolder
    );

    const topBar = panel.createDiv({ cls: "gva-history-topbar" });
    topBar.createDiv({
      cls: "gva-history-title",
      text: t.historyTitle,
    });
    topBar.createDiv({
      cls: "gva-history-folder-badge",
      text: t.historyFolderLabel(folderName),
    });

    const controls = panel.createDiv({ cls: "gva-history-controls" });
    const searchInput = controls.createEl("input", {
      cls: "gva-history-search",
      attr: {
        type: "search",
        placeholder: t.historySearchPlaceholder,
      },
    });
    searchInput.value = this.historySearchQuery;
    searchInput.addEventListener("input", () => {
      this.historySearchQuery = searchInput.value;
      this.renderMessages();
      const nextSearch = this.messagesEl.querySelector(".gva-history-search");
      if (nextSearch instanceof HTMLInputElement) {
        nextSearch.focus();
        nextSearch.setSelectionRange(
          this.historySearchQuery.length,
          this.historySearchQuery.length
        );
      }
    });

    const newBtn = controls.createEl("button", {
      cls: "gva-btn mod-cta",
      text: t.historyNewChatBtn,
    });
    newBtn.addEventListener("click", () => {
      this.resetConversation();
    });

    if (this.isLoadingHistory) {
      panel.createDiv({
        cls: "gva-history-empty",
        text: t.historyLoading,
      });
      return;
    }

    const q = this.historySearchQuery.trim().toLowerCase();
    const filtered = q
      ? this.historyItems.filter(
          (item) =>
            item.title.toLowerCase().includes(q) ||
            item.preview.toLowerCase().includes(q)
        )
      : this.historyItems;

    if (filtered.length === 0) {
      panel.createDiv({
        cls: "gva-history-empty",
        text: q ? t.historyNoMatch : t.historyEmpty(folderName),
      });
      return;
    }

    const list = panel.createDiv({ cls: "gva-history-list" });
    for (const item of filtered) {
      const isCurrent = item.id === this.sessionId;
      const card = list.createDiv({
        cls: `gva-history-card ${isCurrent ? "is-current" : ""}`,
      });

      const head = card.createDiv({ cls: "gva-history-card-head" });
      head.createSpan({
        cls: "gva-history-card-title",
        text: item.title,
      });

      if (isCurrent) {
        head.createSpan({
          cls: "gva-status-pill gva-pill-applied",
          text: t.historyCurrentBadge,
        });
      }

      const delBtn = head.createEl("button", {
        cls: "gva-history-del-btn",
        attr: { "aria-label": t.historyDeleteTitle, title: t.historyDeleteTitle },
        text: "×",
      });
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        void (async () => {
          await deleteConversationFile(this.app, item.filePath);
          this.historyItems = this.historyItems.filter(
            (h) => h.filePath !== item.filePath
          );
          if (isCurrent) {
            this.sessionFilePath = "";
          }
          new Notice(this.t().historyDeletedNotice);
          this.renderMessages();
        })();
      });

      card.createDiv({
        cls: "gva-history-card-meta",
        text: t.historyMeta(formatTimestamp(item.updatedAt), item.messageCount),
      });

      if (item.preview) {
        card.createDiv({
          cls: "gva-history-card-preview",
          text: item.preview,
        });
      }

      card.addEventListener("click", () => {
        void this.openSavedConversation(item.filePath);
      });
    }
  }

  // =========================================================
  // Core Chat Lifecycle & Rendering
  // =========================================================

  private autoResizeTextarea(): void {
    this.inputEl.setCssProps({ height: "auto" });
    const nextHeight = Math.min(this.inputEl.scrollHeight, 160);
    this.inputEl.setCssProps({ height: `${Math.max(nextHeight, 44)}px` });
  }

  private resetConversation(): void {
    if (this.isRunning && this.cancelToken) {
      this.cancelToken.cancelled = true;
    }
    this.sessionId = generateSessionId();
    this.sessionTitle = "";
    this.sessionCreatedAt = Date.now();
    this.sessionUpdatedAt = Date.now();
    this.sessionFilePath = "";

    this.messages = [];
    this.geminiHistory = [];
    this.proposals.clear();
    this.plugin.setSessionProposals([]);
    this.attachedRefs = [];
    this.liveStatusText = "";
    this.liveTraces = [];
    this.sessionUsage = createEmptyTokenUsage();
    this.showHistoryPanel = false;
    this.historyBtnEl.removeClass("is-active");
    this.closeMentionPopup();

    this.renderMessages();
    this.renderAttachments();
    this.updateHeaderUsage();
  }

  private updateHeaderUsage(): void {
    const t = this.t();
    const { orchestrator, execution } = this.sessionUsage;
    const totalIn = orchestrator.promptTokens + execution.promptTokens;
    const totalOut = orchestrator.outputTokens + execution.outputTokens;
    this.usageBadgeEl.setText(t.headerUsage(totalIn, totalOut));
  }

  private renderAttachments(): void {
    const t = this.t();
    this.attachmentsEl.empty();
    if (this.attachedRefs.length === 0) {
      this.attachmentsEl.addClass("gva-hidden");
      return;
    }
    this.attachmentsEl.removeClass("gva-hidden");

    for (const ref of this.attachedRefs) {
      const chip = this.attachmentsEl.createDiv({ cls: "gva-attachment-chip" });
      chip.createSpan({
        cls: `gva-ref-kind gva-ref-${ref.type}`,
        text: ref.type === "folder" ? t.refFolderBadge : t.refFileBadge,
      });
      chip.createSpan({
        text: ref.type === "folder" ? `${ref.path}/` : ref.path,
      });
      const removeBtn = chip.createSpan({
        cls: "gva-attachment-remove",
        text: "×",
      });
      removeBtn.addEventListener("click", () => {
        this.attachedRefs = this.attachedRefs.filter(
          (r) => !(r.type === ref.type && r.path === ref.path)
        );
        this.renderAttachments();
      });
    }
  }

  private renderMessages(): void {
    const t = this.t();
    const el = this.messagesEl;
    el.empty();

    if (this.showHistoryPanel) {
      this.renderHistoryPanel(el);
      return;
    }

    if (this.messages.length === 0 && !this.isRunning) {
      const empty = el.createDiv({ cls: "gva-empty-state" });
      empty.createDiv({
        cls: "gva-empty-title",
        text: t.emptyTitle,
      });
      empty.createDiv({
        cls: "gva-empty-desc",
        text: t.emptyDesc,
      });

      const starterList = empty.createDiv({ cls: "gva-starter-list" });
      for (const prompt of t.starterPrompts) {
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

      const refsList: AttachedRef[] =
        msg.attachedRefs ??
        (msg.attachedNotePaths ?? []).map((p) => ({ type: "file", path: p }));

      if (refsList.length > 0) {
        const refs = row.createDiv({ cls: "gva-msg-refs" });
        for (const ref of refsList) {
          if (ref.type === "folder") {
            refs.createSpan({
              cls: "gva-ref-folder-tag",
              text: `@${ref.path}/`,
            });
          } else {
            const link = refs.createEl("a", {
              cls: "gva-ref-link",
              text: `[[${ref.path}]]`,
            });
            link.addEventListener("click", (e) => {
              e.preventDefault();
              void this.openNote(ref.path);
            });
          }
        }
      }

      if (msg.toolTraces && msg.toolTraces.length > 0) {
        const details = row.createEl("details", { cls: "gva-traces" });
        details.createEl("summary", {
          text: t.toolTracesSummary(msg.toolTraces.length),
        });
        const list = details.createEl("ul", { cls: "gva-trace-list" });
        for (const tr of msg.toolTraces) {
          const li = list.createEl("li", {
            cls: tr.ok ? "gva-trace-ok" : "gva-trace-err",
          });
          li.createSpan({
            cls: `gva-actor-tag gva-actor-${tr.actor}`,
            text: formatTraceActor(tr, t),
          });
          li.appendText(` ${tr.summary}`);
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
          const orchPart =
            orchTotal > 0
              ? `${t.orchTokenLabel} ${orchestrator.promptTokens.toLocaleString()}/${orchestrator.outputTokens.toLocaleString()}`
              : "";
          const execPart =
            execTotal > 0
              ? `${t.execTokenLabel} ${execution.promptTokens.toLocaleString()}/${execution.outputTokens.toLocaleString()}`
              : "";
          row.createDiv({
            cls: "gva-msg-usage",
            text: t.tokenLine(orchPart, execPart),
          });
        }
      }
    }

    if (this.isRunning) {
      const statusBox = el.createDiv({ cls: "gva-live-status" });
      statusBox.createDiv({
        cls: "gva-live-label",
        text: this.liveStatusText || t.processingText,
      });
      if (this.liveTraces.length > 0) {
        const traceList = statusBox.createDiv({ cls: "gva-live-traces" });
        for (const tr of this.liveTraces.slice(-5)) {
          const item = traceList.createDiv({
            cls: tr.ok ? "gva-trace-ok" : "gva-trace-err",
          });
          item.createSpan({
            cls: `gva-actor-tag gva-actor-${tr.actor}`,
            text: formatTraceActor(tr, t),
          });
          item.appendText(` ${tr.summary}`);
        }
      }
    }

    el.scrollTop = el.scrollHeight;
  }

  private renderProposalList(parent: HTMLElement, proposalIds: string[]): void {
    const t = this.t();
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
        text: t.applyAllBtn(pendingOnes.length),
      });
      applyAllBtn.addEventListener("click", () => {
        void (async () => {
          for (const p of pendingOnes) {
            await this.handleApplyProposal(p);
          }
        })();
      });
    }

    for (const proposal of proposals) {
      const card = wrap.createDiv({
        cls: `gva-proposal-card gva-status-${proposal.status}`,
      });

      const head = card.createDiv({ cls: "gva-proposal-head" });
      head.createSpan({
        cls: `gva-badge gva-badge-${proposal.type}`,
        text: proposal.type === "create" ? t.badgeCreate : t.badgeEdit,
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
        pending: t.statusPending,
        applied: t.statusApplied,
        rejected: t.statusRejected,
        conflict: t.statusConflict,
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

      const btnRow = card.createDiv({ cls: "gva-proposal-actions" });
      const expandBtn = btnRow.createEl("button", {
        cls: "gva-btn",
        text: t.openInMainTabBtn,
      });
      expandBtn.addEventListener("click", () => {
        void this.plugin.openDiffReviewTab(proposal.id);
      });

      if (proposal.status === "pending") {
        const applyBtn = btnRow.createEl("button", {
          cls: "gva-btn mod-cta",
          text: t.applyBtn,
        });
        applyBtn.addEventListener("click", () => {
          void this.handleApplyProposal(proposal);
        });

        const rejectBtn = btnRow.createEl("button", {
          cls: "gva-btn",
          text: t.rejectBtn,
        });
        rejectBtn.addEventListener("click", () => {
          void this.plugin.rejectProposalFromAnyView(proposal);
        });
      }
    }
  }

  private async handleApplyProposal(proposal: EditProposal): Promise<void> {
    await this.plugin.applyProposalFromAnyView(proposal);
  }

  private async openNote(path: string): Promise<void> {
    const file = this.app.vault.getAbstractFileByPath(path);
    if (file instanceof TFile) {
      const leaf = this.app.workspace.getLeaf(false);
      await leaf.openFile(file);
    } else {
      new Notice(this.t().fileNotFoundNotice(path));
    }
  }

  private resolveInlineMentions(text: string): AttachedRef[] {
    const refs: AttachedRef[] = [...this.attachedRefs];
    const addUnique = (ref: AttachedRef) => {
      if (!refs.some((r) => r.type === ref.type && r.path === ref.path)) {
        refs.push(ref);
      }
    };

    const matches = text.matchAll(/(?:^|\s)@([^\s@]+(?:\/[^\s@]+)*)/g);
    for (const m of matches) {
      const rawToken = m[1].replace(/\/+$/, "");
      if (!rawToken) continue;
      const abstract =
        this.app.vault.getAbstractFileByPath(rawToken) ??
        this.app.vault.getAbstractFileByPath(`${rawToken}.md`);
      if (abstract instanceof TFolder) {
        addUnique({ type: "folder", path: abstract.path });
      } else if (abstract instanceof TFile) {
        addUnique({ type: "file", path: abstract.path });
      }
    }

    return refs;
  }

  private async handleSendOrStop(): Promise<void> {
    const t = this.t();
    if (this.isRunning) {
      if (this.cancelToken) {
        this.cancelToken.cancelled = true;
      }
      this.sendBtnEl.setText(t.stoppingBtn);
      this.sendBtnEl.disabled = true;
      return;
    }

    const rawText = this.inputEl.value.trim();
    if (!rawText) return;

    if (!this.plugin.settings.apiKey.trim()) {
      new Notice(t.enterApiKeyNotice, 5000);
      return;
    }

    if (this.showHistoryPanel) {
      this.showHistoryPanel = false;
      this.historyBtnEl.removeClass("is-active");
    }

    const resolvedRefs = this.resolveInlineMentions(rawText);
    this.inputEl.value = "";
    this.autoResizeTextarea();
    this.closeMentionPopup();
    this.attachedRefs = [];
    this.renderAttachments();

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      text: rawText,
      attachedRefs: resolvedRefs,
      createdAt: Date.now(),
    };
    this.messages.push(userMsg);

    this.isRunning = true;
    this.liveStatusText = t.connectingGemini;
    this.liveTraces = [];
    this.cancelToken = { cancelled: false };
    this.sendBtnEl.setText(t.stopBtn);
    this.sendBtnEl.removeClass("mod-cta");
    this.renderMessages();

    const createdProposalIds: string[] = [];

    try {
      const result = await runAgentTurn({
        app: this.app,
        settings: this.plugin.settings,
        history: this.geminiHistory,
        userText: rawText,
        attachedRefs: resolvedRefs,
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
            this.plugin.registerProposal(proposal);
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

      if (
        createdProposalIds.length > 0 &&
        this.plugin.settings.autoOpenDiffInMainTab
      ) {
        void this.plugin.openDiffReviewTab(createdProposalIds[0]);
      }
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
      const finalT = this.t();
      this.isRunning = false;
      this.cancelToken = null;
      this.liveStatusText = "";
      this.sendBtnEl.disabled = false;
      this.sendBtnEl.setText(finalT.sendBtn);
      this.sendBtnEl.addClass("mod-cta");
      this.renderMessages();
      await this.persistCurrentSession();
    }
  }
}
