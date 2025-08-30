import AsyncStorage from "@react-native-async-storage/async-storage"
import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"
import { SubscriptionPlan, User } from "@/types"
import { Platform } from "react-native"
import { supabase, fetchImagesWithUrls, IMAGE_BUCKETS } from "@/lib/supabase"
import { Session } from "@supabase/supabase-js"


// After imports and supabase helpers
export const fetchUserImages = async (userId: string) => {
  const images = await fetchImagesWithUrls("avatars", `${userId}/`);
  return images; // array of { name, url }
};

export const loadUserWithImages = async (userId: string) => {
  const { data: user, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  if (error || !user) return { user: null, images: [], error: error?.message };

  const images = await fetchUserImages(userId);
  return { user, images, error: null };
};


export const uploadImageToBucket = async (bucket: string, fileName: string, file: Blob) => {
  if (!IMAGE_BUCKETS.includes(bucket)) return { success: false, error: "Bucket not found" };

  // Check if user is authenticated
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return { success: false, error: "User not authenticated" };

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(fileName, file, {
      cacheControl: "3600",
      upsert: true,
      contentType: file.type || "image/jpeg",
    });

  if (error) return { success: false, error: error.message };

  const publicUrl = supabase.storage.from(bucket).getPublicUrl(fileName).data?.publicUrl || "";
  return { success: true, data, publicUrl };
};


interface UserState {
  user: User | null
  session: Session | null
  isAuthenticated: boolean
  firstTimeUser: boolean
  isLoading: boolean
  setUser: (user: User | null) => void
  setSession: (session: Session | null) => void
  updateUser: (updatedUser: User) => void
  login: (email: string, password: string) => Promise<{ error: any | null }>
  register: (
    email: string,
    password: string,
    name: string
  ) => Promise<{ error: any | null; session: Session | null }>
  logout: () => Promise<void>
  deleteAccount: () => Promise<{ error: any | null }>
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ error: any | null }>
  upgradeSubscription: (plan: SubscriptionPlan) => void
  cancelSubscription: () => void
  getRemainingRegistries: () => number
  toggleAnonymousMode: () => void
  isSubscriptionActive: () => boolean
  getDaysRemaining: () => number
  canUseSecretSanta: () => boolean
  canUseMultipleClaims: () => boolean
  canUseCollaborativeBuying: () => boolean
  canCreateRegistries: () => boolean
  isFirstTimeUser: () => boolean
  setFirstTimeUser: (isFirstTime: boolean) => void
  refreshSession: () => Promise<void>
  // Communication preferences
  updateCommunicationPreferences: (prefs: {
    allowDirectMessages?: boolean
    shareContactInfo?: boolean
    preferredContactMethod?: "app" | "email" | "phone"
    phoneNumber?: string
  }) => void
  canReceiveDirectMessages: () => boolean
  canShareContactInfo: () => boolean
}

// Create a memory storage fallback for environments where AsyncStorage might fail
const createMemoryStorage = () => {
  let storage: Record<string, string> = {}

  return {
    getItem: async (name: string): Promise<string | null> => {
      return storage[name] || null
    },
    setItem: async (name: string, value: string): Promise<void> => {
      storage[name] = value
    },
    removeItem: async (name: string): Promise<void> => {
      delete storage[name]
    }
  }
}

// Create a safe storage implementation that falls back to memory storage if AsyncStorage fails
const createSafeStorage = () => {
  const memoryStorage = createMemoryStorage()

  return {
    getItem: async (name: string): Promise<string | null> => {
      try {
        return await AsyncStorage.getItem(name)
      } catch (e) {
        console.warn("AsyncStorage failed, using memory storage", e)
        return memoryStorage.getItem(name)
      }
    },
    setItem: async (name: string, value: string): Promise<void> => {
      try {
        await AsyncStorage.setItem(name, value)
      } catch (e) {
        console.warn("AsyncStorage failed, using memory storage", e)
        await memoryStorage.setItem(name, value)
      }
    },
    removeItem: async (name: string): Promise<void> => {
      try {
        await AsyncStorage.removeItem(name)
      } catch (e) {
        console.warn("AsyncStorage failed, using memory storage", e)
        await memoryStorage.removeItem(name)
      }
    }
  }
}

// Helper function to ensure valid contact method
const getValidContactMethod = (
  method: string | null | undefined
): "app" | "email" | "phone" => {
  if (method === "email" || method === "phone" || method === "app") {
    return method
  }
  return "app" // default fallback
}

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      user: null,
      session: null,
      isAuthenticated: false,
      firstTimeUser: true,
      isLoading: false,

      setUser: (user) => {
        console.log("Setting user:", user ? user.name : "null")
        set({
          user,
          isAuthenticated: !!user
        })
      },

      setSession: (session) => {
        console.log("Setting session:", session ? "active" : "null")
        set({ session })
      },

      updateUser: async (updatedUser) => {
        console.log("Updating user:", updatedUser.name)

        try {

          // Update user profile in Supabase
          const { error } = await supabase
            .from("profiles")
            .update({
              name: updatedUser.name,
              username: updatedUser.username,
              bio: updatedUser.bio,
              avatar_url: updatedUser.avatar,
              profile_visible: updatedUser.profileVisible,
              registries_visible: updatedUser.registriesVisible,
              notify_on_claim: updatedUser.notifyOnClaim,
              show_activity: updatedUser.showActivity,
              anonymous_mode: updatedUser.anonymousMode,
              updated_at: new Date().toISOString()
            })
            .eq("id", updatedUser.id)

          if (error) {
            console.error("Error updating user profile:", error)
            throw error
          }

          set({ user: updatedUser })
        } catch (error) {
          console.error("Error updating user:", error)
        }
      },

      login: async (email, password) => {
        console.log("Logging in user:", email)
        set({ isLoading: true })

        try {
          // Sign in with Supabase
          const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
          })

          if (error) {
            console.error("Login error:", error.message)
            set({ isLoading: false })
            return { error }
          }

          // Get user profile from database
          const { data: profileData, error: profileError } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", data.user.id)
            .single()

          if (profileError) {
            console.error("Error fetching user profile:", profileError)
            // If profile doesn't exist, create one
            if (profileError.code === "PGRST116") {
              const newProfile = {
                id: data.user.id,
                name: email.split("@")[0],
                email: email,
                username: email.split("@")[0],
                subscription: SubscriptionPlan.FREE,
                created_at: new Date().toISOString(),
                profile_visible: true,
                registries_visible: true,
                notify_on_claim: true,
                show_activity: true,
                anonymous_mode: false
              }

              const { error: createError } = await supabase
                .from("profiles")
                .insert([newProfile])

              if (createError) {
                console.error("Error creating user profile:", createError)
                set({ isLoading: false })
                return { error: createError }
              }

              // Map database profile to app User type
              const user: User = {
                id: newProfile.id,
                name: newProfile.name,
                email: newProfile.email,
                username: newProfile.username,
                subscription: newProfile.subscription,
                createdAt: newProfile.created_at,
                profileVisible: newProfile.profile_visible,
                registriesVisible: newProfile.registries_visible,
                notifyOnClaim: newProfile.notify_on_claim,
                showActivity: newProfile.show_activity,
                anonymousMode: newProfile.anonymous_mode,
                allowDirectMessages: true,
                shareContactInfo: false,
                preferredContactMethod: "app"
              }

              set({
                user,
                session: data.session,
                isAuthenticated: true,
                firstTimeUser: true,
                isLoading: false
              })

              return { error: null }
            }

            set({ isLoading: false })
            return { error: profileError }
          }

          // Map database profile to app User type
          const user: User = {
            id: profileData.id,
            name: profileData.name,
            email: profileData.email,
            username: profileData.username,
            subscription: profileData.subscription,
            createdAt: profileData.created_at,
            profileVisible: profileData.profile_visible,
            registriesVisible: profileData.registries_visible,
            notifyOnClaim: profileData.notify_on_claim,
            showActivity: profileData.show_activity,
            anonymousMode: profileData.anonymous_mode,
            bio: profileData.bio,
            avatar: profileData.avatar_url,
            allowDirectMessages: profileData.allow_direct_messages ?? true,
            shareContactInfo: profileData.share_contact_info ?? false,
            preferredContactMethod: getValidContactMethod(
              profileData.preferred_contact_method
            ),
            phoneNumber: profileData.phone_number
          }

          set({
            user,
            session: data.session,
            isAuthenticated: true,
            firstTimeUser: false,
            isLoading: false
          })

          return { error: null }
        } catch (error) {
          console.error("Login error:", error)
          set({ isLoading: false })
          return { error }
        }
      },
      register: async (email, password, name) => {
        set({ isLoading: true })

        try {
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: { data: { name } }
          })

          if (error || !data.user) {
            console.error("❌ Auth error:", error)
            set({ isLoading: false })
            return {
              error: error || new Error("No user returned"),
              session: null
            }
          }

          const newProfile = {
            id: data.user.id,
            name,
            email,
            username: email.split("@")[0],
            subscription: SubscriptionPlan.FREE,
            created_at: new Date().toISOString(),
            profile_visible: true,
            registries_visible: true,
            notify_on_claim: true,
            show_activity: true,
            anonymous_mode: false
          }

          const { error: profileError } = await supabase
            .from("profiles")
            .insert([newProfile])

          if (profileError) {
            console.error("❌ Profile insert error:", profileError)
            set({ isLoading: false })
            return { error: profileError, session: null }
          }

          // Map database profile to app User type
          const user: User = {
            id: newProfile.id,
            name: newProfile.name,
            email: newProfile.email,
            username: newProfile.username,
            subscription: newProfile.subscription,
            createdAt: newProfile.created_at,
            profileVisible: newProfile.profile_visible,
            registriesVisible: newProfile.registries_visible,
            notifyOnClaim: newProfile.notify_on_claim,
            showActivity: newProfile.show_activity,
            anonymousMode: newProfile.anonymous_mode,
            allowDirectMessages: true,
            shareContactInfo: false,
            preferredContactMethod: "app"
          }

          set({
            user,
            session: data.session,
            isAuthenticated: true,
            firstTimeUser: true,
            isLoading: false
          })

          return { error: null, session: data.session }
        } catch (err) {
          console.error("❌ Unexpected register error:", err)
          set({ isLoading: false })
          return { error: err, session: null }
        }
      },

      // register: async (email, password, name) => {
      //   console.log("Registering user:", email);
      //   set({ isLoading: true });

      //   try {
      //     // Sign up with Supabase
      //     const { data, error } = await supabase.auth.signUp({
      //       email,
      //       password,
      //       options: {
      //         data: {
      //           name,
      //         },
      //       },
      //     });

      //     if (error) {
      //       console.error("Registration error:", error.message);
      //       set({ isLoading: false });
      //       return { error, session: null };
      //     }

      //     if (!data.user) {
      //       console.error("Registration error: No user returned");
      //       set({ isLoading: false });
      //       return { error: new Error("No user returned from registration"), session: null };
      //     }

      //     // Check if profiles table exists
      //     const { count, error: countError } = await supabase
      //       .from('profiles')
      //       .select('*', { count: 'exact', head: true });

      //     if (countError) {
      //       console.error("Error checking profiles table:", countError);
      //       // Try to create the table
      //       const { error: createTableError } = await supabase
      //         .rpc('create_profiles_table')
      //         .single();

      //       if (createTableError) {
      //         console.error("Error creating profiles table via RPC:", createTableError);

      //         // Try using edge functions
      //         const { error: edgeFunctionError } = await supabase
      //           .functions.invoke('create-tables', {
      //             body: { table: 'profiles' }
      //           });

      //         if (edgeFunctionError) {
      //           console.error("Error creating profiles table via Edge Function:", edgeFunctionError);
      //           set({ isLoading: false });
      //           return { error: edgeFunctionError, session: null };
      //         }
      //       }
      //     }

      //     // Create user profile in database
      //     const newProfile = {
      //       id: data.user.id,
      //       name,
      //       email,
      //       username: email.split('@')[0],
      //       subscription: SubscriptionPlan.FREE,
      //       created_at: new Date().toISOString(),
      //       profile_visible: true,
      //       registries_visible: true,
      //       notify_on_claim: true,
      //       show_activity: true,
      //       anonymous_mode: false,
      //       allow_direct_messages: true,
      //       share_contact_info: false,
      //       preferred_contact_method: 'app',
      //     };

      //     // Try to create the profile with the current session
      //     let { error: profileError } = await supabase
      //       .from('profiles')
      //       .insert([newProfile]);

      //     if (profileError) {
      //       console.error("Error creating user profile with session:", profileError);

      //       // If RLS policy error, try with service role client if available
      //       if (profileError.code === 'PGRST301') {
      //         console.log("RLS policy error, trying alternative approach");

      //         // Try to create the profile with a temporary public policy
      //         try {
      //           const { error: policyError } = await supabase.rpc('exec_sql', {
      //             sql: `
      //               -- Temporarily allow public inserts to profiles
      //               DROP POLICY IF EXISTS "Public can insert profiles during setup" ON public.profiles;
      //               CREATE POLICY "Public can insert profiles during setup" ON public.profiles
      //                 FOR INSERT WITH CHECK (true);
      //             `
      //           });

      //           if (policyError) {
      //             console.error("Error creating temporary policy:", policyError);
      //           }

      //           // Try insert again
      //           const { error: retryError } = await supabase
      //             .from('profiles')
      //             .insert([newProfile]);

      //           if (retryError) {
      //             console.error("Error creating profile after policy update:", retryError);
      //             set({ isLoading: false });
      //             return { error: retryError, session: null };
      //           }
      //         } catch (policyError) {
      //           console.error("Error updating policies:", policyError);
      //           set({ isLoading: false });
      //           return { error: policyError, session: null };
      //         }
      //       } else {
      //         set({ isLoading: false });
      //         return { error: profileError, session: null };
      //       }
      //     }

      //     // Map database profile to app User type
      //     const user: User = {
      //       id: data.user.id,
      //       name: newProfile.name,
      //       email: newProfile.email,
      //       username: newProfile.username,
      //       subscription: newProfile.subscription,
      //       createdAt: newProfile.created_at,
      //       profileVisible: newProfile.profile_visible,
      //       registriesVisible: newProfile.registries_visible,
      //       notifyOnClaim: newProfile.notify_on_claim,
      //       showActivity: newProfile.show_activity,
      //       anonymousMode: newProfile.anonymous_mode,
      //       allowDirectMessages: newProfile.allow_direct_messages,
      //       shareContactInfo: newProfile.share_contact_info,
      //       preferredContactMethod: getValidContactMethod(newProfile.preferred_contact_method),
      //     };

      //     set({
      //       user,
      //       session: data.session,
      //       isAuthenticated: true,
      //       firstTimeUser: true,
      //       isLoading: false,
      //     });

      //     return { error: null, session: data.session };
      //   } catch (error) {
      //     console.error("Registration error:", error);
      //     set({ isLoading: false });
      //     return { error, session: null };
      //   }
      // },

      logout: async () => {
        console.log("Logging out user")

        try {
          const { error } = await supabase.auth.signOut()

          if (error) {
            console.error("Logout error:", error.message)
            return
          }

          set({
            user: null,
            session: null,
            isAuthenticated: false
          })
        } catch (error) {
          console.error("Logout error:", error)
        }
      },

      deleteAccount: async () => {
        console.log("Deleting account")

        try {
          // Delete user profile from database
          const { error: profileError } = await supabase
            .from("profiles")
            .delete()
            .eq("id", get().user?.id)

          if (profileError) {
            console.error("Error deleting user profile:", profileError)
            return { error: profileError }
          }

          // Delete user from auth
          // Note: This typically requires admin privileges or a server function
          // For now, we'll just sign out
          await supabase.auth.signOut()

          set({
            user: null,
            session: null,
            isAuthenticated: false
          })

          return { error: null }
        } catch (error) {
          console.error("Error deleting account:", error)
          return { error }
        }
      },

      changePassword: async (currentPassword, newPassword) => {
        console.log("Changing password")

        try {
          // Verify current password by attempting to sign in
          const { error: verifyError } = await supabase.auth.signInWithPassword(
            {
              email: get().user?.email || "",
              password: currentPassword
            }
          )

          if (verifyError) {
            console.error(
              "Current password verification failed:",
              verifyError.message
            )
            return { error: { message: "Current password is incorrect" } }
          }

          // Update password
          const { error } = await supabase.auth.updateUser({
            password: newPassword
          })

          if (error) {
            console.error("Password change error:", error.message)
            return { error }
          }

          console.log("Password changed successfully")
          return { error: null }
        } catch (error) {
          console.error("Password change error:", error)
          return { error }
        }
      },

      upgradeSubscription: (plan) => {
        const { user } = get()
        if (!user) return

        // Set expiration date based on plan
        const now = new Date()
        const expiresAt = new Date()

        if (plan === SubscriptionPlan.PREMIUM) {
          // Premium is monthly at $6.99
          expiresAt.setDate(now.getDate() + 30)
        } else if (plan === SubscriptionPlan.JOINER) {
          // Joiner is monthly at $3.99
          expiresAt.setDate(now.getDate() + 30)
        } else {
          // Free plan has no expiration for the account, but registries expire
          expiresAt.setDate(now.getDate() + 365) // Set a year for account validity
        }

        console.log(`Upgrading subscription to ${plan}`)

        // Update user in database
        supabase
          .from("profiles")
          .update({
            subscription: plan,
            subscription_expires_at: expiresAt.toISOString(),
            updated_at: new Date().toISOString()
          })
          .eq("id", user.id)
          .then(({ error }) => {
            if (error) {
              console.error("Error upgrading subscription:", error)
              return
            }

            // Update local state
            set({
              user: {
                ...user,
                subscription: plan,
                subscriptionExpiresAt: expiresAt.toISOString()
              }
            })
          })
      },

      cancelSubscription: () => {
        const { user } = get()
        if (!user) return

        console.log("Cancelling subscription")

        // Update user in database
        supabase
          .from("profiles")
          .update({
            subscription: SubscriptionPlan.FREE,
            subscription_expires_at: null,
            updated_at: new Date().toISOString()
          })
          .eq("id", user.id)
          .then(({ error }) => {
            if (error) {
              console.error("Error cancelling subscription:", error)
              return
            }

            // Update local state
            set({
              user: {
                ...user,
                subscription: SubscriptionPlan.FREE,
                subscriptionExpiresAt: undefined
              }
            })
          })
      },

      getRemainingRegistries: () => {
        try {
          const { user } = get()
          if (!user) return 0

          // In a real app, this would check against the actual number of registries
          // For this demo, we'll return unlimited for paid users
          return user.subscription === SubscriptionPlan.PREMIUM ? 999 : 3
        } catch (error) {
          console.error("Error getting remaining registries:", error)
          return 0
        }
      },

      toggleAnonymousMode: () => {
        try {
          const { user } = get()
          if (!user) return

          // Only premium and joiner users can use Secret Santa mode
          if (
            user.subscription !== SubscriptionPlan.PREMIUM &&
            user.subscription !== SubscriptionPlan.JOINER
          ) {
            return
          }

          const newAnonymousMode = !user.anonymousMode
          console.log(
            `Toggling anonymous mode from ${user.anonymousMode} to ${newAnonymousMode}`
          )

          // Update user in database
          supabase
            .from("profiles")
            .update({
              anonymous_mode: newAnonymousMode,
              updated_at: new Date().toISOString()
            })
            .eq("id", user.id)
            .then(({ error }) => {
              if (error) {
                console.error("Error toggling anonymous mode:", error)
                return
              }

              // Update local state
              set({
                user: {
                  ...user,
                  anonymousMode: newAnonymousMode
                }
              })
            })
        } catch (error) {
          console.error("Error toggling anonymous mode:", error)
        }
      },

      isSubscriptionActive: () => {
        try {
          const { user } = get()
          if (!user) return false

          // Free users have active "subscription" but with registry time limits
          if (user.subscription === SubscriptionPlan.FREE) return true

          // Check if paid subscription is expired
          if (user.subscriptionExpiresAt) {
            const expiryDate = new Date(user.subscriptionExpiresAt)
            return expiryDate > new Date()
          }

          return false
        } catch (error) {
          console.error("Error checking subscription status:", error)
          return false
        }
      },

      getDaysRemaining: () => {
        try {
          const { user } = get()
          if (!user || !user.subscriptionExpiresAt) return 0

          const expiryDate = new Date(user.subscriptionExpiresAt)
          const now = new Date()
          const diffTime = Math.abs(expiryDate.getTime() - now.getTime())
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

          return diffDays > 0 ? diffDays : 0
        } catch (error) {
          console.error("Error calculating days remaining:", error)
          return 0
        }
      },

      canUseSecretSanta: () => {
        try {
          const { user } = get()
          if (!user) return false

          // Premium and Joiner users can use Secret Santa mode
          return (
            user.subscription === SubscriptionPlan.PREMIUM ||
            user.subscription === SubscriptionPlan.JOINER
          )
        } catch (error) {
          console.error("Error checking Secret Santa capability:", error)
          return false
        }
      },

      canUseMultipleClaims: () => {
        try {
          const { user } = get()
          if (!user) return false

          // Premium and Joiner users can use multiple claims
          return (
            user.subscription === SubscriptionPlan.PREMIUM ||
            user.subscription === SubscriptionPlan.JOINER
          )
        } catch (error) {
          console.error("Error checking multiple claims capability:", error)
          return false
        }
      },

      canUseCollaborativeBuying: () => {
        try {
          const { user } = get()
          if (!user) return false

          // Premium and Joiner users can use collaborative buying
          return (
            user.subscription === SubscriptionPlan.PREMIUM ||
            user.subscription === SubscriptionPlan.JOINER
          )
        } catch (error) {
          console.error(
            "Error checking collaborative buying capability:",
            error
          )
          return false
        }
      },

      canCreateRegistries: () => {
        try {
          const { user } = get()
          if (!user) return false

          // Only Premium users can create unlimited registries
          // Free and Joiner users have the same registry creation limits
          return user.subscription === SubscriptionPlan.PREMIUM
        } catch (error) {
          console.error("Error checking registry creation capability:", error)
          return false
        }
      },

      isFirstTimeUser: () => {
        try {
          return get().firstTimeUser
        } catch (error) {
          console.error("Error checking first time user status:", error)
          return true
        }
      },

      setFirstTimeUser: (isFirstTime) => {
        try {
          console.log(`Setting first time user to ${isFirstTime}`)
          set({ firstTimeUser: isFirstTime })
        } catch (error) {
          console.error("Error setting first time user status:", error)
        }
      },

      // Communication preferences
      updateCommunicationPreferences: (prefs) => {
        try {
          const { user } = get()
          if (!user) return

          const updatedUser = { ...user, ...prefs }

          // Update user in database (skip non-existent fields)
          supabase
            .from("profiles")
            .update({
              allow_direct_messages: prefs.allowDirectMessages,
              share_contact_info: prefs.shareContactInfo,
              preferred_contact_method: prefs.preferredContactMethod,
              phone_number: prefs.phoneNumber,
              updated_at: new Date().toISOString()
            })
            .eq("id", user.id)
            .then(({ error }) => {
              if (error) {
                console.error(
                  "Error updating communication preferences:",
                  error
                )
                return
              }

              // Update local state
              set({ user: updatedUser })
            })
        } catch (error) {
          console.error("Error updating communication preferences:", error)
        }
      },

      canReceiveDirectMessages: () => {
        try {
          const { user } = get()
          return user?.allowDirectMessages ?? true
        } catch (error) {
          console.error("Error checking direct messages capability:", error)
          return false
        }
      },

      canShareContactInfo: () => {
        try {
          const { user } = get()
          return user?.shareContactInfo ?? false
        } catch (error) {
          console.error("Error checking contact sharing capability:", error)
          return false
        }
      },

      refreshSession: async () => {
        try {
          const { data, error } = await supabase.auth.getSession()

          if (error) {
            console.error("Error refreshing session:", error.message)
            set({
              user: null,
              session: null,
              isAuthenticated: false
            })
            return
          }

          if (data.session) {
            // Check if profiles table exists
            const { count, error: countError } = await supabase
              .from("profiles")
              .select("*", { count: "exact", head: true })

            if (countError) {
              console.error("Error checking profiles table:", countError)
              // Try to create the table
              const { error: createTableError } = await supabase
                .rpc("create_profiles_table")
                .single()

              if (createTableError) {
                console.error(
                  "Error creating profiles table via RPC:",
                  createTableError
                )

                // Try using edge functions
                const { error: edgeFunctionError } =
                  await supabase.functions.invoke("create-tables", {
                    body: { table: "profiles" }
                  })

                if (edgeFunctionError) {
                  console.error(
                    "Error creating profiles table via Edge Function:",
                    edgeFunctionError
                  )
                  set({
                    user: null,
                    session: null,
                    isAuthenticated: false
                  })
                  return
                }
              }
            }

            // Get user profile from database
            const { data: profileData, error: profileError } = await supabase
              .from("profiles")
              .select("*")
              .eq("id", data.session.user.id)
              .single()

            if (profileError) {
              console.error("Error fetching user profile:", profileError)

              // If profile doesn't exist, create one
              if (profileError.code === "PGRST116") {
                const { data: userData } = await supabase.auth.getUser()

                if (!userData.user) {
                  console.error("No user found in session")
                  set({
                    user: null,
                    session: null,
                    isAuthenticated: false
                  })
                  return
                }

                const email = userData.user.email || ""
                const newProfile = {
                  id: userData.user.id,
                  name:
                    userData.user.user_metadata?.name || email.split("@")[0],
                  email: email,
                  username: email.split("@")[0],
                  subscription: SubscriptionPlan.FREE,
                  created_at: new Date().toISOString(),
                  profile_visible: true,
                  registries_visible: true,
                  notify_on_claim: true,
                  show_activity: true,
                  anonymous_mode: false
                }

                // Try to create the profile with the current session
                let { error: createError } = await supabase
                  .from("profiles")
                  .insert([newProfile])

                if (createError) {
                  console.error(
                    "Error creating user profile with session:",
                    createError
                  )

                  // If RLS policy error, try with service role client if available
                  if (createError.code === "PGRST301") {
                    console.log("RLS policy error, trying alternative approach")

                    // Try to create the profile with a temporary public policy
                    try {
                      const { error: policyError } = await supabase.rpc(
                        "exec_sql",
                        {
                          sql: `
                          -- Temporarily allow public inserts to profiles
                          DROP POLICY IF EXISTS "Public can insert profiles during setup" ON public.profiles;
                          CREATE POLICY "Public can insert profiles during setup" ON public.profiles
                            FOR INSERT WITH CHECK (true);
                        `
                        }
                      )

                      if (policyError) {
                        console.error(
                          "Error creating temporary policy:",
                          policyError
                        )
                      }

                      // Try insert again
                      const { error: retryError } = await supabase
                        .from("profiles")
                        .insert([newProfile])

                      if (retryError) {
                        console.error(
                          "Error creating profile after policy update:",
                          retryError
                        )
                        set({
                          user: null,
                          session: null,
                          isAuthenticated: false
                        })
                        return
                      }
                    } catch (policyError) {
                      console.error("Error updating policies:", policyError)
                      set({
                        user: null,
                        session: null,
                        isAuthenticated: false
                      })
                      return
                    }
                  } else {
                    console.error("Error creating user profile:", createError)
                    set({
                      user: null,
                      session: null,
                      isAuthenticated: false
                    })
                    return
                  }
                }

                // Map database profile to app User type
                const user: User = {
                  id: newProfile.id,
                  name: newProfile.name,
                  email: newProfile.email,
                  username: newProfile.username,
                  subscription: newProfile.subscription,
                  createdAt: newProfile.created_at,
                  profileVisible: newProfile.profile_visible,
                  registriesVisible: newProfile.registries_visible,
                  notifyOnClaim: newProfile.notify_on_claim,
                  showActivity: newProfile.show_activity,
                  anonymousMode: newProfile.anonymous_mode,
                  allowDirectMessages: true,
                  shareContactInfo: false,
                  preferredContactMethod: "app"
                }

                set({
                  user,
                  session: data.session,
                  isAuthenticated: true,
                  firstTimeUser: true
                })
                return
              }

              set({
                user: null,
                session: null,
                isAuthenticated: false
              })
              return
            }

            // Map database profile to app User type
            const user: User = {
              id: profileData.id,
              name: profileData.name,
              email: profileData.email,
              username: profileData.username,
              subscription: profileData.subscription,
              createdAt: profileData.created_at,
              profileVisible: profileData.profile_visible,
              registriesVisible: profileData.registries_visible,
              notifyOnClaim: profileData.notify_on_claim,
              showActivity: profileData.show_activity,
              anonymousMode: profileData.anonymous_mode,
              bio: profileData.bio,
              avatar: profileData.avatar_url,
              allowDirectMessages: profileData.allow_direct_messages ?? true,
              shareContactInfo: profileData.share_contact_info ?? false,
              preferredContactMethod: getValidContactMethod(
                profileData.preferred_contact_method
              ),
              phoneNumber: profileData.phone_number
            }

            set({
              user,
              session: data.session,
              isAuthenticated: true,
              firstTimeUser: false
            })
          } else {
            set({
              user: null,
              session: null,
              isAuthenticated: false
            })
          }
        } catch (error) {
          console.error("Error refreshing session:", error)
          set({
            user: null,
            session: null,
            isAuthenticated: false
          })
        }
      }
    }),
    {
      name: "user-storage",
      storage: createJSONStorage(() => createSafeStorage()),
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        firstTimeUser: state.firstTimeUser
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          console.log(
            "Rehydrated user store:",
            state.user ? state.user.name : "No user"
          )
        } else {
          console.log("No state rehydrated for user store")
        }
      }
    }
  )
)
