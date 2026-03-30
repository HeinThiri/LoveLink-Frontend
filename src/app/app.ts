import { Component, OnDestroy, computed, signal } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { Subscription } from "rxjs";
import { NavigationEnd, Router } from "@angular/router";
import {
  AppNotification,
  ChatMessage,
  ChatUser,
  DatingProfile,
  MatchProfile,
  MyDatingProfile,
} from "./models/chat.models";
import { environment } from "../environments/environment";
import { AuthService } from "./services/auth.service";
import { ChatService } from "./services/chat.service";
import { DatingService } from "./services/dating.service";
import { NotificationService } from "./services/notification.service";

type DashboardView = "overview" | "discover" | "matches" | "chat" | "profile";

@Component({
  selector: "app-root",
  imports: [CommonModule, FormsModule],
  templateUrl: "./app.html",
  styleUrl: "./app.scss",
})
export class App implements OnDestroy {
  readonly showLanding = signal(true);
  readonly showPassword = signal(false);
  readonly showConfirmPassword = signal(false);
  readonly authMode = signal<"login" | "register">("register");
  readonly authError = signal("");
  readonly authLoading = signal(false);
  readonly users = signal<ChatUser[]>([]);
  readonly selectedUser = signal<ChatUser | null>(null);
  readonly selectedConversationId = signal<string | null>(null);
  readonly messages = signal<ChatMessage[]>([]);
  readonly messageText = signal("");
  readonly activeView = signal<DashboardView>("overview");
  readonly discoverProfiles = signal<DatingProfile[]>([]);
  readonly matches = signal<MatchProfile[]>([]);
  readonly myProfile = signal<MyDatingProfile | null>(null);
  readonly datingError = signal("");
  readonly datingNotice = signal("");
  readonly profileSaving = signal(false);
  readonly avatarUploading = signal(false);
  readonly selectedAvatarFile = signal<File | null>(null);
  readonly notifications = signal<AppNotification[]>([]);
  readonly typingUserId = signal<string | null>(null);
  readonly discoverFilters = signal({
    minAge: 18,
    maxAge: 60,
    gender: "",
    interestedIn: "",
    location: "",
  });
  readonly reportReason = signal("fake_profile");
  readonly reportDetails = signal("");
  readonly likedYou = signal<DatingProfile[]>([]);

  profileForm = {
    age: 18,
    gender: "",
    interestedIn: "",
    location: "",
    bio: "",
    interests: "",
    avatarUrl: "",
  };

  readonly currentUser = computed(() => this.authService.user());
  readonly isLoggedIn = computed(() => !!this.authService.token());

  authForm = {
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  };

  private socketSubscription?: Subscription;
  private typingSubscription?: Subscription;
  private readSubscription?: Subscription;
  private onlineSubscription?: Subscription;
  private routerSubscription?: Subscription;

  constructor(
    private readonly router: Router,
    private readonly authService: AuthService,
    private readonly chatService: ChatService,
    private readonly datingService: DatingService,
    private readonly notificationService: NotificationService
  ) {
    if (this.authService.token()) {
      this.syncDashboardViewWithRoute(this.router.url);
      if (this.router.url === "/" || this.router.url === "/login" || this.router.url === "/register") {
        this.router.navigateByUrl("/overview");
      }
      this.startChatSession();
    } else {
      this.syncPublicViewWithRoute(this.router.url);
    }

    this.routerSubscription = this.router.events.subscribe((event) => {
      if (!(event instanceof NavigationEnd)) {
        return;
      }

      if (!this.isLoggedIn()) {
        this.syncPublicViewWithRoute(event.urlAfterRedirects);
        return;
      }

      this.syncDashboardViewWithRoute(event.urlAfterRedirects);
    });
  }

  private syncPublicViewWithRoute(url: string) {
    const cleanPath = url.split("?")[0].replace(/\/+$/, "") || "/";
    if (cleanPath === "/login") {
      this.showLanding.set(false);
      this.authMode.set("login");
      return;
    }

    if (cleanPath === "/register") {
      this.showLanding.set(false);
      this.authMode.set("register");
      return;
    }

    this.showLanding.set(true);
  }

  private syncDashboardViewWithRoute(url: string) {
    const cleanPath = url.split("?")[0].replace(/\/+$/, "");

    if (cleanPath === "/discover") {
      this.setActiveView("discover", false);
      return;
    }

    if (cleanPath === "/matches") {
      this.setActiveView("matches", false);
      return;
    }

    if (cleanPath === "/chat") {
      this.setActiveView("chat", false);
      return;
    }

    if (cleanPath === "/edit-profile") {
      this.setActiveView("profile", false);
      return;
    }

    this.setActiveView("overview", false);
  }

  toggleAuthMode(mode: "login" | "register") {
    this.authMode.set(mode);
    this.authError.set("");
    this.authForm.password = "";
    this.authForm.confirmPassword = "";
    this.showPassword.set(false);
    this.showConfirmPassword.set(false);
  }

  openAuth(mode: "login" | "register") {
    this.showLanding.set(false);
    this.toggleAuthMode(mode);
    this.router.navigateByUrl(mode === "login" ? "/login" : "/register");
  }

  goLanding() {
    this.showLanding.set(true);
    this.router.navigateByUrl("/");
  }

  togglePasswordVisibility(field: "password" | "confirmPassword") {
    if (field === "password") {
      this.showPassword.set(!this.showPassword());
      return;
    }

    this.showConfirmPassword.set(!this.showConfirmPassword());
  }

  submitAuthForm() {
    if (this.authMode() === "register") {
      if (this.authForm.name.trim().length < 2) {
        this.authError.set("Name must be at least 2 characters.");
        return;
      }

      if (this.authForm.password.length < 6) {
        this.authError.set("Password must be at least 6 characters.");
        return;
      }

      if (this.authForm.password !== this.authForm.confirmPassword) {
        this.authError.set("Password and confirm password do not match.");
        return;
      }
    }

    this.authLoading.set(true);
    this.authError.set("");

    const request$ =
      this.authMode() === "register"
        ? this.authService.register({
            name: this.authForm.name,
            email: this.authForm.email,
            password: this.authForm.password,
          })
        : this.authService.login({
            email: this.authForm.email,
            password: this.authForm.password,
          });

    request$.subscribe({
      next: () => {
        this.authLoading.set(false);
        this.authForm.password = "";
        this.authForm.confirmPassword = "";
        this.router.navigateByUrl("/overview");
        this.startChatSession();
      },
      error: (error) => {
        this.authLoading.set(false);
        this.authError.set(error.error?.message ?? "Authentication failed.");
      },
    });
  }

  startChatSession() {
    const token = this.authService.token();
    if (!token) {
      return;
    }

    this.chatService.connectSocket(token);
    this.socketSubscription?.unsubscribe();
    this.socketSubscription = this.chatService.newMessage$.subscribe((incoming) => {
      if (incoming.conversationId === this.selectedConversationId()) {
        this.messages.update((current) => [...current, incoming]);
        this.chatService.markReadSocket(incoming.conversationId);
      }
      this.loadNotifications();
    });
    this.typingSubscription?.unsubscribe();
    this.typingSubscription = this.chatService.typing$.subscribe((payload) => {
      if (payload.conversationId === this.selectedConversationId()) {
        this.typingUserId.set(payload.isTyping ? payload.userId : null);
      }
    });
    this.readSubscription?.unsubscribe();
    this.readSubscription = this.chatService.read$.subscribe((payload) => {
      if (payload.conversationId !== this.selectedConversationId()) {
        return;
      }
      this.messages.update((items) =>
        items.map((msg) =>
          (msg.readBy || []).includes(payload.userId)
            ? msg
            : { ...msg, readBy: [...(msg.readBy || []), payload.userId] }
        )
      );
    });
    this.onlineSubscription?.unsubscribe();
    this.onlineSubscription = this.chatService.onlineStatus$.subscribe((payload) => {
      this.users.update((items) =>
        items.map((item) => (item.id === payload.userId ? { ...item, isOnline: payload.isOnline } : item))
      );
    });

    this.chatService.listUsers(token).subscribe({
      next: (users) => this.users.set(users),
      error: () => this.authError.set("Unable to load users."),
    });

    this.loadDiscoverProfiles();
    this.loadMatches();
    this.loadMyProfile();
    this.loadNotifications();
    this.loadUsersWhoLikedMe();
  }

  openConversation(user: ChatUser) {
    const token = this.authService.token();
    if (!token) {
      return;
    }

    this.selectedUser.set(user);
    this.chatService.getOrCreateDirectConversation(user.id, token).subscribe({
      next: ({ conversationId }) => {
        this.selectedConversationId.set(conversationId);
        this.typingUserId.set(null);
        this.chatService.joinConversation(conversationId);
        this.chatService.getMessages(conversationId, token).subscribe({
          next: (messages) => {
            this.messages.set(messages);
            this.chatService.markConversationRead(conversationId, token).subscribe();
            this.chatService.markReadSocket(conversationId);
          },
          error: () => this.authError.set("Unable to load messages."),
        });
      },
      error: () => this.authError.set("Unable to open conversation."),
    });
  }

  sendMessage() {
    const conversationId = this.selectedConversationId();
    const text = this.messageText().trim();
    if (!conversationId || !text) {
      return;
    }

    this.chatService.sendMessage(conversationId, text);
    this.chatService.typingStop(conversationId);
    this.messageText.set("");
  }

  onMessageTyping() {
    const conversationId = this.selectedConversationId();
    if (!conversationId) {
      return;
    }
    if (this.messageText().trim().length > 0) {
      this.chatService.typingStart(conversationId);
      return;
    }
    this.chatService.typingStop(conversationId);
  }

  setActiveView(view: DashboardView, navigate = true) {
    this.activeView.set(view);

    if (navigate && this.isLoggedIn()) {
      const pathMap: Record<DashboardView, string> = {
        overview: "/overview",
        discover: "/discover",
        matches: "/matches",
        chat: "/chat",
        profile: "/edit-profile",
      };
      this.router.navigateByUrl(pathMap[view]);
    }

    if (view === "discover") {
      this.loadDiscoverProfiles();
    }

    if (view === "matches") {
      this.loadMatches();
    }

    if (view === "profile") {
      this.loadMyProfile();
    }
  }

  loadDiscoverProfiles() {
    const token = this.authService.token();
    if (!token) {
      return;
    }

    const filters = this.discoverFilters();
    this.datingService
      .listDiscoverProfiles(token, {
        minAge: Number(filters.minAge),
        maxAge: Number(filters.maxAge),
        gender: filters.gender.trim(),
        interestedIn: filters.interestedIn.trim(),
        location: filters.location.trim(),
      })
      .subscribe({
      next: (profiles) => this.discoverProfiles.set(profiles),
      error: () => this.datingError.set("Unable to load discover profiles."),
      });
  }

  loadMatches() {
    const token = this.authService.token();
    if (!token) {
      return;
    }

    this.datingService.listMatches(token).subscribe({
      next: (matches) => this.matches.set(matches),
      error: () => this.datingError.set("Unable to load matches."),
    });
  }

  loadMyProfile() {
    const token = this.authService.token();
    if (!token) {
      return;
    }

    this.datingService.getMyProfile(token).subscribe({
      next: (profile) => {
        this.myProfile.set(profile);
        this.profileForm = {
          age: profile.age || 18,
          gender: profile.gender || "",
          interestedIn: profile.interestedIn || "",
          location: profile.location || "",
          bio: profile.bio || "",
          interests: (profile.interests || []).join(", "),
          avatarUrl: profile.avatarUrl || "",
        };
      },
      error: () => this.datingError.set("Unable to load your profile."),
    });
  }

  saveMyProfile() {
    const token = this.authService.token();
    if (!token) {
      return;
    }

    this.profileSaving.set(true);
    this.datingNotice.set("");
    this.datingError.set("");

    const interests = this.profileForm.interests
      .split(",")
      .map((item) => item.trim())
      .filter((item) => !!item);

    this.datingService
      .updateMyProfile(
        {
          age: Number(this.profileForm.age),
          gender: this.profileForm.gender,
          interestedIn: this.profileForm.interestedIn,
          location: this.profileForm.location,
          bio: this.profileForm.bio,
          interests,
          avatarUrl: this.profileForm.avatarUrl,
        },
        token
      )
      .subscribe({
        next: (profile) => {
          this.profileSaving.set(false);
          this.myProfile.set(profile);
          this.profileForm.interests = (profile.interests || []).join(", ");
          this.datingNotice.set("Profile updated successfully.");
          this.loadDiscoverProfiles();
          this.loadMatches();
        },
        error: (error) => {
          this.profileSaving.set(false);
          this.datingError.set(error.error?.message ?? "Unable to update profile.");
        },
      });
  }

  likeProfile(profile: DatingProfile) {
    const token = this.authService.token();
    if (!token || profile.likedByMe) {
      return;
    }

    this.datingNotice.set("");
    this.datingError.set("");

    this.datingService.likeProfile(profile.id, token).subscribe({
      next: (response) => {
        this.discoverProfiles.update((profiles) =>
          profiles.map((item) =>
            item.id === profile.id ? { ...item, likedByMe: true, skippedByMe: false } : item
          )
        );

        if (response.matched) {
          this.datingNotice.set(`It is a match with ${profile.name}! You can now chat.`);
          this.loadMatches();
        }
      },
      error: (error) => {
        this.datingError.set(error.error?.message ?? "Unable to like profile.");
      },
    });
  }

  unlikeProfile(profile: DatingProfile) {
    const token = this.authService.token();
    if (!token || !profile.likedByMe) {
      return;
    }

    this.datingNotice.set("");
    this.datingError.set("");

    this.datingService.unlikeProfile(profile.id, token).subscribe({
      next: () => {
        this.discoverProfiles.update((profiles) =>
          profiles.map((item) =>
            item.id === profile.id ? { ...item, likedByMe: false, myReaction: "" } : item
          )
        );
      },
      error: (error) => {
        this.datingError.set(error.error?.message ?? "Unable to unlike profile.");
      },
    });
  }

  skipProfile(profile: DatingProfile) {
    const token = this.authService.token();
    if (!token) {
      return;
    }

    this.datingNotice.set("");
    this.datingError.set("");

    this.datingService.skipProfile(profile.id, token).subscribe({
      next: () => {
        this.discoverProfiles.update((profiles) => profiles.filter((item) => item.id !== profile.id));
        this.datingNotice.set(`Skipped ${profile.name}.`);
      },
      error: (error) => {
        this.datingError.set(error.error?.message ?? "Unable to skip profile.");
      },
    });
  }

  reactToProfile(profile: DatingProfile, emoji: string) {
    const token = this.authService.token();
    if (!token) {
      return;
    }

    if (!profile.likedByMe) {
      this.datingNotice.set("Like this profile first, then you can react.");
      return;
    }

    this.datingNotice.set("");
    this.datingError.set("");

    this.datingService.reactToProfile(profile.id, emoji, token).subscribe({
      next: () => {
        this.discoverProfiles.update((profiles) =>
          profiles.map((item) =>
            item.id === profile.id ? { ...item, myReaction: emoji } : item
          )
        );
      },
      error: (error) => {
        this.datingError.set(error.error?.message ?? "Unable to react profile.");
      },
    });
  }

  applyDiscoverFilters() {
    this.loadDiscoverProfiles();
  }

  updateDiscoverFilter(
    field: "minAge" | "maxAge" | "gender" | "interestedIn" | "location",
    value: string | number
  ) {
    this.discoverFilters.update((current) => {
      if (field === "minAge" || field === "maxAge") {
        return { ...current, [field]: Number(value) || (field === "minAge" ? 18 : 60) };
      }
      return { ...current, [field]: String(value) };
    });
  }

  resetDiscoverFilters() {
    this.discoverFilters.set({
      minAge: 18,
      maxAge: 60,
      gender: "",
      interestedIn: "",
      location: "",
    });
    this.loadDiscoverProfiles();
  }

  blockProfile(profile: DatingProfile) {
    const token = this.authService.token();
    if (!token) {
      return;
    }
    this.datingService.blockUser(profile.id, token).subscribe({
      next: () => {
        this.discoverProfiles.update((items) => items.filter((item) => item.id !== profile.id));
        this.datingNotice.set(`${profile.name} has been blocked.`);
      },
      error: (error) => this.datingError.set(error.error?.message ?? "Unable to block user."),
    });
  }

  reportProfile(profile: DatingProfile) {
    const token = this.authService.token();
    if (!token) {
      return;
    }
    this.datingService
      .reportUser(profile.id, this.reportReason(), this.reportDetails(), token)
      .subscribe({
        next: () => {
          this.reportDetails.set("");
          this.datingNotice.set(`Report submitted for ${profile.name}.`);
        },
        error: (error) => this.datingError.set(error.error?.message ?? "Unable to report user."),
      });
  }

  verifySelfie() {
    const token = this.authService.token();
    if (!token) {
      return;
    }
    this.datingService.verifySelfieBadge(token).subscribe({
      next: (profile) => {
        this.myProfile.set(profile);
        this.datingNotice.set("Selfie verification badge enabled.");
      },
      error: (error) => this.datingError.set(error.error?.message ?? "Unable to verify selfie."),
    });
  }

  activatePremium() {
    const token = this.authService.token();
    if (!token) {
      return;
    }
    this.datingService.upgradePremium(token, 30).subscribe({
      next: (result) => {
        if (result.profile) {
          this.myProfile.set(result.profile);
        }
        this.datingNotice.set("Premium activated for 30 days.");
        this.loadUsersWhoLikedMe();
      },
      error: (error) => this.datingError.set(error.error?.message ?? "Unable to activate premium."),
    });
  }

  loadNotifications() {
    const token = this.authService.token();
    if (!token) {
      return;
    }
    this.notificationService.listNotifications(token).subscribe({
      next: (items) => this.notifications.set(items),
      error: () => void 0,
    });
  }

  markNotificationRead(notificationId: string) {
    const token = this.authService.token();
    if (!token) {
      return;
    }
    this.notificationService.markRead(notificationId, token).subscribe({
      next: () => {
        this.notifications.update((items) =>
          items.map((item) => (item.id === notificationId ? { ...item, read: true } : item))
        );
      },
    });
  }

  markAllNotificationsRead() {
    const token = this.authService.token();
    if (!token) {
      return;
    }
    this.notificationService.markAllRead(token).subscribe({
      next: () => this.notifications.update((items) => items.map((item) => ({ ...item, read: true }))),
    });
  }

  loadUsersWhoLikedMe() {
    const token = this.authService.token();
    if (!token) {
      return;
    }
    this.datingService.listUsersWhoLikedMe(token).subscribe({
      next: (items) => this.likedYou.set(items),
      error: () => this.likedYou.set([]),
    });
  }

  openMatchChat(match: MatchProfile) {
    this.setActiveView("chat");
    this.openConversation({ id: match.id, name: match.name, email: match.email });
  }

  logout() {
    this.socketSubscription?.unsubscribe();
    this.typingSubscription?.unsubscribe();
    this.readSubscription?.unsubscribe();
    this.onlineSubscription?.unsubscribe();
    this.chatService.disconnectSocket();
    this.authService.logout();
    this.router.navigateByUrl("/");
    this.users.set([]);
    this.messages.set([]);
    this.discoverProfiles.set([]);
    this.matches.set([]);
    this.myProfile.set(null);
    this.selectedUser.set(null);
    this.selectedConversationId.set(null);
    this.typingUserId.set(null);
    this.activeView.set("overview");
    this.datingError.set("");
    this.datingNotice.set("");
    this.profileSaving.set(false);
    this.avatarUploading.set(false);
    this.selectedAvatarFile.set(null);
    this.notifications.set([]);
    this.likedYou.set([]);
    this.profileForm = {
      age: 18,
      gender: "",
      interestedIn: "",
      location: "",
      bio: "",
      interests: "",
      avatarUrl: "",
    };
    this.authForm = { name: "", email: "", password: "", confirmPassword: "" };
  }

  onAvatarFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] || null;
    this.selectedAvatarFile.set(file);
  }

  uploadAvatar() {
    const token = this.authService.token();
    const file = this.selectedAvatarFile();

    if (!token || !file) {
      this.datingError.set("Please choose an image first.");
      return;
    }

    this.avatarUploading.set(true);
    this.datingNotice.set("");
    this.datingError.set("");

    this.datingService.uploadMyAvatar(file, token).subscribe({
      next: (profile) => {
        this.avatarUploading.set(false);
        this.myProfile.set(profile);
        this.profileForm.avatarUrl = profile.avatarUrl || "";
        this.selectedAvatarFile.set(null);
        this.datingNotice.set("Profile image uploaded successfully.");
        this.loadDiscoverProfiles();
        this.loadMatches();
      },
      error: (error) => {
        this.avatarUploading.set(false);
        this.datingError.set(error.error?.message ?? "Unable to upload image.");
      },
    });
  }

  getAvatarPreviewUrl() {
    const url = this.myProfile()?.avatarUrl || this.profileForm.avatarUrl;
    if (!url) {
      return "";
    }
    if (url.startsWith("http://") || url.startsWith("https://")) {
      return url;
    }
    return `${environment.socketUrl}${url.startsWith("/") ? url : `/${url}`}`;
  }

  ngOnDestroy() {
    this.socketSubscription?.unsubscribe();
    this.typingSubscription?.unsubscribe();
    this.readSubscription?.unsubscribe();
    this.onlineSubscription?.unsubscribe();
    this.routerSubscription?.unsubscribe();
    this.chatService.disconnectSocket();
  }
}
