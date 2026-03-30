export interface AuthUser {
  id: string;
  name: string;
  email: string;
  emailVerified?: boolean;
  selfieVerified?: boolean;
  isPremium?: boolean;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface ChatUser {
  id: string;
  name: string;
  email: string;
  isOnline?: boolean;
  lastSeenAt?: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  sender: {
    _id?: string;
    id?: string;
    name: string;
    email: string;
  };
  text: string;
  readBy?: string[];
  createdAt: string;
}

export interface PostItem {
  id: string;
  content: string;
  createdAt: string;
  author: {
    id: string;
    name: string;
    email: string;
  };
}

export interface DatingProfile {
  id: string;
  name: string;
  email: string;
  age: number;
  gender: string;
  interestedIn: string;
  location: string;
  bio: string;
  interests: string[];
  avatarUrl: string;
  likedByMe: boolean;
  skippedByMe: boolean;
  myReaction: string;
  emailVerified?: boolean;
  selfieVerified?: boolean;
  verifiedBadge?: boolean;
  isPremium?: boolean;
}

export interface MatchProfile {
  id: string;
  name: string;
  email: string;
  age: number;
  location: string;
  bio: string;
  interests: string[];
  avatarUrl: string;
  isOnline?: boolean;
}

export interface MyDatingProfile {
  id: string;
  name: string;
  email: string;
  age: number;
  gender: string;
  interestedIn: string;
  location: string;
  bio: string;
  interests: string[];
  avatarUrl: string;
  emailVerified?: boolean;
  selfieVerified?: boolean;
  verifiedBadge?: boolean;
  isPremium?: boolean;
}

export interface AppNotification {
  id: string;
  type: "like" | "match" | "message" | "system";
  title: string;
  body: string;
  read: boolean;
  meta?: Record<string, unknown>;
  createdAt: string;
}
