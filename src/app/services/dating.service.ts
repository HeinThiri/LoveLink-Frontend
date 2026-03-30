import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { environment } from "../../environments/environment";
import { DatingProfile, MatchProfile, MyDatingProfile } from "../models/chat.models";

@Injectable({ providedIn: "root" })
export class DatingService {
  constructor(private readonly http: HttpClient) {}

  listDiscoverProfiles(
    token: string,
    filters?: {
      minAge?: number;
      maxAge?: number;
      gender?: string;
      interestedIn?: string;
      location?: string;
    }
  ) {
    const query = new URLSearchParams();
    if (filters?.minAge) query.set("minAge", String(filters.minAge));
    if (filters?.maxAge) query.set("maxAge", String(filters.maxAge));
    if (filters?.gender) query.set("gender", filters.gender);
    if (filters?.interestedIn) query.set("interestedIn", filters.interestedIn);
    if (filters?.location) query.set("location", filters.location);
    const url = `${environment.apiBaseUrl}/dating/profiles${query.toString() ? `?${query.toString()}` : ""}`;
    return this.http.get<DatingProfile[]>(url, {
      headers: this.authHeaders(token),
    });
  }

  getMyProfile(token: string) {
    return this.http.get<MyDatingProfile>(`${environment.apiBaseUrl}/dating/me`, {
      headers: this.authHeaders(token),
    });
  }

  updateMyProfile(payload: Partial<MyDatingProfile>, token: string) {
    return this.http.patch<MyDatingProfile>(`${environment.apiBaseUrl}/dating/me`, payload, {
      headers: this.authHeaders(token),
    });
  }

  uploadMyAvatar(file: File, token: string) {
    const formData = new FormData();
    formData.append("avatar", file);
    return this.http.post<MyDatingProfile>(`${environment.apiBaseUrl}/dating/me/avatar`, formData, {
      headers: this.authHeaders(token),
    });
  }

  likeProfile(targetUserId: string, token: string) {
    return this.http.post<{ matched: boolean; match?: MatchProfile }>(
      `${environment.apiBaseUrl}/dating/like`,
      { targetUserId },
      { headers: this.authHeaders(token) }
    );
  }

  unlikeProfile(targetUserId: string, token: string) {
    return this.http.post<{ unliked: boolean }>(
      `${environment.apiBaseUrl}/dating/unlike`,
      { targetUserId },
      { headers: this.authHeaders(token) }
    );
  }

  skipProfile(targetUserId: string, token: string) {
    return this.http.post<{ skipped: boolean }>(
      `${environment.apiBaseUrl}/dating/skip`,
      { targetUserId },
      { headers: this.authHeaders(token) }
    );
  }

  reactToProfile(targetUserId: string, emoji: string, token: string) {
    return this.http.post<{ reacted: boolean; emoji: string }>(
      `${environment.apiBaseUrl}/dating/react`,
      { targetUserId, emoji },
      { headers: this.authHeaders(token) }
    );
  }

  listMatches(token: string) {
    return this.http.get<MatchProfile[]>(`${environment.apiBaseUrl}/dating/matches`, {
      headers: this.authHeaders(token),
    });
  }

  blockUser(targetUserId: string, token: string) {
    return this.http.post<{ blocked: boolean }>(
      `${environment.apiBaseUrl}/dating/block`,
      { targetUserId },
      { headers: this.authHeaders(token) }
    );
  }

  reportUser(targetUserId: string, reason: string, details: string, token: string) {
    return this.http.post<{ id: string; status: string }>(
      `${environment.apiBaseUrl}/dating/report`,
      { targetUserId, reason, details },
      { headers: this.authHeaders(token) }
    );
  }

  verifySelfieBadge(token: string) {
    return this.http.post<MyDatingProfile>(
      `${environment.apiBaseUrl}/dating/verify-selfie`,
      {},
      { headers: this.authHeaders(token) }
    );
  }

  upgradePremium(token: string, days = 30) {
    return this.http.post<{ message: string; premiumUntil: string; profile: MyDatingProfile }>(
      `${environment.apiBaseUrl}/dating/premium/upgrade`,
      { days },
      { headers: this.authHeaders(token) }
    );
  }

  listUsersWhoLikedMe(token: string) {
    return this.http.get<DatingProfile[]>(`${environment.apiBaseUrl}/dating/premium/liked-you`, {
      headers: this.authHeaders(token),
    });
  }

  private authHeaders(token: string) {
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }
}
