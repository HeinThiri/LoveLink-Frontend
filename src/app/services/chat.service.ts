import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Observable, Subject } from "rxjs";
import { io, Socket } from "socket.io-client";
import { environment } from "../../environments/environment";
import { ChatMessage, ChatUser } from "../models/chat.models";

@Injectable({ providedIn: "root" })
export class ChatService {
  private socket: Socket | null = null;
  private readonly newMessageSubject = new Subject<ChatMessage>();
  private readonly typingSubject = new Subject<{ conversationId: string; userId: string; isTyping: boolean }>();
  private readonly readSubject = new Subject<{ conversationId: string; userId: string }>();
  private readonly onlineStatusSubject = new Subject<{ userId: string; isOnline: boolean }>();
  readonly newMessage$ = this.newMessageSubject.asObservable();
  readonly typing$ = this.typingSubject.asObservable();
  readonly read$ = this.readSubject.asObservable();
  readonly onlineStatus$ = this.onlineStatusSubject.asObservable();

  constructor(private readonly http: HttpClient) {}

  listUsers(token: string) {
    return this.http.get<ChatUser[]>(`${environment.apiBaseUrl}/chat/users`, {
      headers: this.authHeaders(token),
    });
  }

  getOrCreateDirectConversation(otherUserId: string, token: string) {
    return this.http.post<{ conversationId: string }>(
      `${environment.apiBaseUrl}/chat/conversations/direct`,
      { otherUserId },
      { headers: this.authHeaders(token) }
    );
  }

  getMessages(conversationId: string, token: string) {
    return this.http.get<ChatMessage[]>(
      `${environment.apiBaseUrl}/chat/conversations/${conversationId}/messages`,
      { headers: this.authHeaders(token) }
    );
  }

  markConversationRead(conversationId: string, token: string) {
    return this.http.patch<{ ok: boolean }>(
      `${environment.apiBaseUrl}/chat/conversations/${conversationId}/read`,
      {},
      { headers: this.authHeaders(token) }
    );
  }

  connectSocket(token: string): Observable<ChatMessage> {
    if (this.socket) {
      return this.newMessage$;
    }

    this.socket = io(environment.socketUrl, {
      auth: { token },
      transports: ["websocket"],
    });

    this.socket.on("newMessage", (message: ChatMessage) => {
      this.newMessageSubject.next(message);
    });
    this.socket.on("typing", (payload) => this.typingSubject.next(payload));
    this.socket.on("messagesRead", (payload) => this.readSubject.next(payload));
    this.socket.on("userOnlineStatus", (payload) => this.onlineStatusSubject.next(payload));

    return this.newMessage$;
  }

  joinConversation(conversationId: string) {
    this.socket?.emit("joinConversation", { conversationId });
  }

  sendMessage(conversationId: string, text: string) {
    this.socket?.emit("sendMessage", { conversationId, text });
  }

  typingStart(conversationId: string) {
    this.socket?.emit("typingStart", { conversationId });
  }

  typingStop(conversationId: string) {
    this.socket?.emit("typingStop", { conversationId });
  }

  markReadSocket(conversationId: string) {
    this.socket?.emit("markRead", { conversationId });
  }

  disconnectSocket() {
    this.socket?.disconnect();
    this.socket = null;
  }

  private authHeaders(token: string) {
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }
}
