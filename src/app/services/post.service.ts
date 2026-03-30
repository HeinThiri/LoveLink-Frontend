import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { environment } from "../../environments/environment";
import { PostItem } from "../models/chat.models";

@Injectable({ providedIn: "root" })
export class PostService {
  constructor(private readonly http: HttpClient) {}

  listPosts(token: string) {
    return this.http.get<PostItem[]>(`${environment.apiBaseUrl}/posts`, {
      headers: this.authHeaders(token),
    });
  }

  createPost(content: string, token: string) {
    return this.http.post<PostItem>(
      `${environment.apiBaseUrl}/posts`,
      { content },
      { headers: this.authHeaders(token) }
    );
  }

  private authHeaders(token: string) {
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }
}
