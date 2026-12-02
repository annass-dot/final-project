import { Component, DestroyRef, ElementRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ChatService } from '../../core/services/chat.service';
import { AuthService } from '../../core/services/auth.service';
import { SocketService } from '../../core/services/socket.service';
import { Conversation, Message } from '../../core/models/social.model';
import { carImageUrl } from '../../core/utils/image.util';

/** Buyer <-> seller chat with live delivery and typing indicators over WebSockets. */
@Component({
  selector: 'app-messages',
  imports: [RouterLink, FormsModule, DatePipe, DecimalPipe],
  templateUrl: './messages.html',
  styleUrl: './messages.css',
})
export class Messages {
  private chat = inject(ChatService);
  private auth = inject(AuthService);
  private socket = inject(SocketService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  /** bound from the route /dashboard/messages/:conversationId */
  conversationId = input<string>();

  private thread = viewChild<ElementRef<HTMLElement>>('thread');

  conversations = signal<Conversation[]>([]);
  messages = signal<Message[]>([]);
  loadingList = signal(true);
  loadingThread = signal(false);
  draft = '';
  sending = signal(false);
  otherTyping = signal(false);
  private typingTimer: ReturnType<typeof setTimeout> | null = null;
  private joinedId: string | null = null;

  me = computed(() => this.auth.currentUser()?._id);
  active = computed(() => this.conversations().find((c) => c._id === this.conversationId()) ?? null);
  carImageUrl = carImageUrl;

  constructor() {
    this.loadConversations();

    // open the selected thread whenever the route param changes or the socket reconnects
    effect(() => {
      const id = this.conversationId();
      const connected = this.socket.connected();
      untracked(() => this.openThread(id, connected));
    });

    this.chat
      .onMessage()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((m) => {
        if (m.conversation === this.conversationId()) {
          if (!this.messages().some((x) => x._id === m._id)) this.messages.update((list) => [...list, m]);
          this.otherTyping.set(false);
          this.scrollToBottom();
        }
        this.bumpConversation(m);
      });

    this.chat
      .onTyping()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((t) => {
        if (t.conversationId === this.conversationId() && t.userId !== this.me()) this.otherTyping.set(t.isTyping);
      });

    this.destroyRef.onDestroy(() => this.joinedId && this.chat.leave(this.joinedId));
  }

  other(c: Conversation) {
    return c.buyer._id === this.me() ? c.seller : c.buyer;
  }

  loadConversations(): void {
    this.chat.list().subscribe({
      next: (res) => {
        this.conversations.set(res.data);
        this.loadingList.set(false);
      },
      error: () => this.loadingList.set(false),
    });
  }

  private openThread(id: string | undefined, connected: boolean): void {
    if (this.joinedId && this.joinedId !== id) this.chat.leave(this.joinedId);
    if (!id) {
      this.messages.set([]);
      return;
    }
    if (connected) {
      this.chat.join(id);
      this.joinedId = id;
    }
    this.loadingThread.set(true);
    this.chat.messages(id).subscribe({
      next: (res) => {
        this.messages.set(res.data.messages);
        this.loadingThread.set(false);
        this.conversations.update((list) => list.map((c) => (c._id === id ? { ...c, unread: 0 } : c)));
        this.scrollToBottom();
      },
      error: () => {
        this.loadingThread.set(false);
        this.router.navigate(['/dashboard/messages']);
      },
    });
  }

  send(): void {
    const id = this.conversationId();
    const body = this.draft.trim();
    if (!id || !body || this.sending()) return;

    this.sending.set(true);
    this.chat.send(id, body).subscribe({
      next: (res) => {
        this.draft = '';
        this.sending.set(false);
        this.chat.typing(id, false);
        if (!this.messages().some((x) => x._id === res.data._id)) this.messages.update((l) => [...l, res.data]);
        this.bumpConversation(res.data);
        this.scrollToBottom();
      },
      error: () => this.sending.set(false),
    });
  }

  onDraftInput(): void {
    const id = this.conversationId();
    if (!id) return;
    this.chat.typing(id, true);
    if (this.typingTimer) clearTimeout(this.typingTimer);
    this.typingTimer = setTimeout(() => this.chat.typing(id, false), 1500);
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.send();
    }
  }

  private bumpConversation(m: Message): void {
    this.conversations.update((list) => {
      const found = list.find((c) => c._id === m.conversation);
      if (!found) {
        this.loadConversations();
        return list;
      }
      const updated = {
        ...found,
        lastMessage: { body: m.body, sender: m.sender, at: m.createdAt },
        unread: m.conversation === this.conversationId() || m.sender === this.me() ? 0 : (found.unread ?? 0) + 1,
      };
      return [updated, ...list.filter((c) => c._id !== m.conversation)];
    });
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      const el = this.thread()?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }
}
