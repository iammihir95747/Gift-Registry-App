import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { Platform } from 'react-native';


export const fetchConfigImages = async () => {
  const images = await fetchImagesWithUrls("Configuration");
  return images; // array of { name, url }
};
export const fetchAppSettings = async () => {
  const { data, error } = await supabase.from("settings").select("*");
  if (error) return { settings: [], error: error.message };
  return { settings: data || [] };
};
export const loadSettingsWithImages = async () => {
  const { settings, error: settingsError } = await fetchAppSettings();
  const configImages = await fetchConfigImages();

  return { settings, configImages, error: settingsError || null };
};


interface NotificationSettings {
  giftClaims: boolean;
  newInvitations: boolean;
  comments: boolean;
  eventReminders: boolean;
  emailNotifications: boolean;
  collaborationMessages: boolean;
  contactRequests: boolean;
}

interface PrivacySettings {
  showEmail: boolean;
  showActivity: boolean;
  allowFriendRequests: boolean;
  showGiftPreferences: boolean;
  allowDirectMessages: boolean;
  shareContactInfo: boolean;
  anonymousMode: boolean;
}

interface CommunicationSettings {
  preferredContactMethod: 'app' | 'email' | 'phone';
  autoShareContact: boolean;
  allowAnonymousMessages: boolean;
  messageNotifications: boolean;
}

interface SettingsState {
  // Notification settings
  notificationsEnabled: boolean;
  notificationSettings: NotificationSettings;
  toggleNotifications: () => void;
  updateNotificationSetting: (key: keyof NotificationSettings, value: boolean) => void;
  
  // Privacy settings
  profileVisibility: 'public' | 'friends' | 'private';
  privacySettings: PrivacySettings;
  setProfileVisibility: (visibility: 'public' | 'friends' | 'private') => void;
  updatePrivacySetting: (key: keyof PrivacySettings, value: boolean) => void;
  
  // Communication settings
  communicationSettings: CommunicationSettings;
  updateCommunicationSetting: (key: keyof CommunicationSettings, value: any) => void;
  
  // App settings
  language: string;
  setLanguage: (language: string) => void;
}

// Create a memory storage fallback for environments where AsyncStorage might fail
const createMemoryStorage = () => {
  let storage: Record<string, string> = {};
  
  return {
    getItem: async (name: string): Promise<string | null> => {
      return storage[name] || null;
    },
    setItem: async (name: string, value: string): Promise<void> => {
      storage[name] = value;
    },
    removeItem: async (name: string): Promise<void> => {
      delete storage[name];
    },
  };
};

// Create a safe storage implementation that falls back to memory storage if AsyncStorage fails
const createSafeStorage = () => {
  const memoryStorage = createMemoryStorage();
  
  return {
    getItem: async (name: string): Promise<string | null> => {
      try {
        return await AsyncStorage.getItem(name);
      } catch (e) {
        console.warn('AsyncStorage failed, using memory storage', e);
        return memoryStorage.getItem(name);
      }
    },
    setItem: async (name: string, value: string): Promise<void> => {
      try {
        await AsyncStorage.setItem(name, value);
      } catch (e) {
        console.warn('AsyncStorage failed, using memory storage', e);
        await memoryStorage.setItem(name, value);
      }
    },
    removeItem: async (name: string): Promise<void> => {
      try {
        await AsyncStorage.removeItem(name);
      } catch (e) {
        console.warn('AsyncStorage failed, using memory storage', e);
        await memoryStorage.removeItem(name);
      }
    },
  };
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      // Notification settings
      notificationsEnabled: true,
      notificationSettings: {
        giftClaims: true,
        newInvitations: true,
        comments: true,
        eventReminders: true,
        emailNotifications: true,
        collaborationMessages: true,
        contactRequests: true,
      },
      toggleNotifications: () => {
        try {
          set((state) => ({ notificationsEnabled: !state.notificationsEnabled }));
        } catch (error) {
          console.error("Error toggling notifications:", error);
        }
      },
      updateNotificationSetting: (key, value) => {
        try {
          set((state) => ({
            notificationSettings: {
              ...state.notificationSettings,
              [key]: value,
            }
          }));
        } catch (error) {
          console.error("Error updating notification setting:", error);
        }
      },
      
      // Privacy settings
      profileVisibility: 'public',
      privacySettings: {
        showEmail: false,
        showActivity: true,
        allowFriendRequests: true,
        showGiftPreferences: true,
        allowDirectMessages: true,
        shareContactInfo: false,
        anonymousMode: false,
      },
      setProfileVisibility: (visibility) => {
        try {
          set({ profileVisibility: visibility });
        } catch (error) {
          console.error("Error setting profile visibility:", error);
        }
      },
      updatePrivacySetting: (key, value) => {
        try {
          set((state) => ({
            privacySettings: {
              ...state.privacySettings,
              [key]: value,
            }
          }));
        } catch (error) {
          console.error("Error updating privacy setting:", error);
        }
      },
      
      // Communication settings
      communicationSettings: {
        preferredContactMethod: 'app',
        autoShareContact: false,
        allowAnonymousMessages: true,
        messageNotifications: true,
      },
      updateCommunicationSetting: (key, value) => {
        try {
          set((state) => ({
            communicationSettings: {
              ...state.communicationSettings,
              [key]: value,
            }
          }));
        } catch (error) {
          console.error("Error updating communication setting:", error);
        }
      },
      
      // App settings
      language: 'en',
      setLanguage: (language) => {
        try {
          set({ language });
        } catch (error) {
          console.error("Error setting language:", error);
        }
      },
    }),
    {
      name: 'settings-storage',
      storage: createJSONStorage(() => createSafeStorage()),
      partialize: (state) => ({
        notificationsEnabled: state.notificationsEnabled,
        notificationSettings: state.notificationSettings,
        profileVisibility: state.profileVisibility,
        privacySettings: state.privacySettings,
        communicationSettings: state.communicationSettings,
        language: state.language,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          console.log("Rehydrated settings store");
        } else {
          console.log("No state rehydrated for settings store");
        }
      },
    }
  )
);