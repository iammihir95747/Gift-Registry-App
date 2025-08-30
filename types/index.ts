export enum SubscriptionPlan {
  FREE = 'free',
  JOINER = 'joiner',
  PREMIUM = 'premium',
}

export enum EventType {
  BIRTHDAY = 'birthday',
  WEDDING = 'wedding',
  BABY_SHOWER = 'baby_shower',
  GRADUATION = 'graduation',
  HOLIDAY = 'holiday',
  ANNIVERSARY = 'anniversary',
  HOUSEWARMING = 'housewarming',
  OTHER = 'other',
}

export interface User {
  id: string;
  name: string;
  email: string;
  username: string;
  bio?: string;
  avatar?: string;
  subscription: SubscriptionPlan;
  subscriptionExpiresAt?: string;
  createdAt: string;
  profileVisible: boolean;
  registriesVisible: boolean;
  notifyOnClaim: boolean;
  showActivity: boolean;
  anonymousMode: boolean;
  allowDirectMessages: boolean;
  shareContactInfo: boolean;
  preferredContactMethod: 'app' | 'email' | 'phone';
  phoneNumber?: string;
}

export interface Event {
  id: string;
  hostId: string;
  title: string;
  description?: string;
  date: string;
  location?: string;
  coverImageUrl?: string;
  eventType: EventType;
  isPrivate: boolean;
  code: string;
  passwordProtected: boolean;
  password?: string;
  createdAt: string;
}

export interface ClaimInfo {
  userId: string;
  claimedAt: string;
  purchased: boolean;
  purchasedAt?: string;
  anonymous?: boolean;
  allowContact?: boolean;
  contactMethod?: 'app' | 'email' | 'phone';
}

export interface Contribution {
  userId: string;
  amount: number;
  message?: string;
  createdAt: string;
  anonymous?: boolean;
  allowContact?: boolean;
  contactMethod?: 'app' | 'email' | 'phone';
}

export interface Gift {
  id: string;
  name: string;
  description?: string;
  price?: number;
  imageUrl?: string;
  url?: string;
  link?: string; // Alias for url for backward compatibility
  image?: string; // Alias for imageUrl for backward compatibility
  eventId: string;
  createdBy: string;
  claimedBy?: string;
  claimedAt?: string;
  priority: 'low' | 'medium' | 'high';
  purchased?: boolean;
  allowMultipleClaims?: boolean;
  allowCollaborativeBuying?: boolean;
  maxClaims?: number;
  claims?: ClaimInfo[];
  contributions?: Contribution[];
  chatEnabled?: boolean;
  messages?: GiftMessage[];
}

export interface GiftMessage {
  id: string;
  giftId: string;
  userId: string;
  message: string;
  createdAt: string;
  messageType: 'text' | 'system' | 'contact_share';
  anonymous: boolean;
  contactInfo?: {
    method: 'email' | 'phone';
    value: string;
    sharedWith: string[];
  };
}

export interface CommunicationRequest {
  id: string;
  fromUserId: string;
  toUserId: string;
  giftId: string;
  requestType: 'contact_info';
  message?: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
  respondedAt?: string;
}

export interface NotificationSettings {
  pushNotifications: boolean;
  emailNotifications: boolean;
  giftClaimed: boolean;
  giftPurchased: boolean;
  eventReminders: boolean;
  newMessages: boolean;
}

export interface PrivacySettings {
  profileVisible: boolean;
  registriesVisible: boolean;
  showActivity: boolean;
  allowDirectMessages: boolean;
  shareContactInfo: boolean;
}