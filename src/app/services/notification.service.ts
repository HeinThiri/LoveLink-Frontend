import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { environment } from "../../environments/environment";
import { AppNotification } from "../models/chat.models";

@Injectable({ providedIn: "root" })
export class NotificationService {
  constructor(private readonly http: HttpClient) {}

  listNotifications(token: string) {
    return this.http.get<AppNotification[]>(`${environment.apiBaseUrl}/notifications`, {
      headers: this.authHeaders(token),
    });
  }

  markRead(notificationId: string, token: string) {
    return this.http.patch<{ id: string; read: boolean }>(
      `${environment.apiBaseUrl}/notifications/${notificationId}/read`,
      {},
      { headers: this.authHeaders(token) }
    );
  }

  markAllRead(token: string) {
    return this.http.patch<{ ok: boolean }>(
      `${environment.apiBaseUrl}/notifications/read-all`,
      {},
      { headers: this.authHeaders(token) }
    );
  }

  private authHeaders(token: string) {
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }
}
