
import React from 'react';

export enum Sender {
  USER = 'user',
  BOT = 'bot',
  MEMBER = 'member' // For community members
}

export interface Message {
  id: string;
  text: string;
  sender: Sender;
  timestamp: Date;
  senderName?: string; // For community chat
  senderAvatar?: string; // For community chat
  senderId?: string; // To link to profile
  isError?: boolean;
  generatedImageUrl?: string;
  uploadedImage?: string; // User uploaded image (Base64)
  sessionId?: string;
  groundingMetadata?: {
    groundingChunks: Array<{
      web?: { uri: string; title: string };
      maps?: { 
        sourceConfig: { title: string; uri: string };
        placeId: string;
      };
    }>;
  };
}

export interface Topic {
  id: string;
  title: string;
  icon: React.ReactNode;
  prompt: string;
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
  error: string | null;
}

export interface Companion {
  id: string;
  name: string;
  role: string;        // e.g., "The Cultural Guide"
  personality: string; // e.g., "Warm, Motherly"
  avatarUrl: string;
  isCustom?: boolean;
  voiceName: string;   // 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr'
}

export type ViewMode = 'chat' | 'games' | 'community' | 'learn' | 'planner' | 'market' | 'tales' | 'news';

export interface GameStats {
  score: number;
  highScore: number;
  level: string;
  gamesPlayed: number;
}

export interface UserProfile {
  id: string;
  name: string;
  avatar: string;
  bio: string;
  lga: string; // Local Government Area
  role: string;
  isOnline: boolean;
}

export type BuddyStatus = 'none' | 'pending_sent' | 'pending_received' | 'buddies';

export interface BuddyRequest {
  id: string;
  fromUser: UserProfile;
  timestamp: Date;
}
