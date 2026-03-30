import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { of } from "rxjs";
import { App } from "./app";
import { AuthService } from "./services/auth.service";
import { ChatService } from "./services/chat.service";
import { DatingService } from "./services/dating.service";

class AuthServiceMock {
  token = signal<string | null>(null);
  user = signal<{ id: string; name: string; email: string } | null>(null);
  register() {
    return of();
  }
  login() {
    return of();
  }
  logout() {}
}

class ChatServiceMock {
  newMessage$ = of();
  connectSocket() {
    return of();
  }
  listUsers() {
    return of([]);
  }
  getOrCreateDirectConversation() {
    return of({ conversationId: "demo" });
  }
  getMessages() {
    return of([]);
  }
  joinConversation() {}
  sendMessage() {}
  disconnectSocket() {}
}

class DatingServiceMock {
  getMyProfile() {
    return of({
      id: "1",
      name: "Demo",
      email: "demo@test.com",
      age: 25,
      gender: "male",
      interestedIn: "female",
      location: "Yangon",
      bio: "Hello",
      interests: ["music"],
      avatarUrl: "",
    });
  }
  updateMyProfile() {
    return this.getMyProfile();
  }
  listDiscoverProfiles() {
    return of([]);
  }
  listMatches() {
    return of([]);
  }
  likeProfile() {
    return of({
      matched: false,
    });
  }
}

describe("App", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        { provide: AuthService, useClass: AuthServiceMock },
        { provide: ChatService, useClass: ChatServiceMock },
        { provide: DatingService, useClass: DatingServiceMock },
      ],
    }).compileComponents();
  });

  it("should create the app", () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });
});
