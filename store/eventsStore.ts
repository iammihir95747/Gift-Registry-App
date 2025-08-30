import AsyncStorage from "@react-native-async-storage/async-storage"
import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"
import {
  Event,
  Gift,
  Contribution,
  SubscriptionPlan,
  GiftMessage,
  CommunicationRequest
} from "@/types"
import { Alert, Platform } from "react-native"
import { supabase, isSupabaseConfigured, fetchImagesWithUrls, IMAGE_BUCKETS } from "@/lib/supabase"
import uuid from "react-native-uuid"
import { useUserStore } from "@/store/userStore"

// const user = useUserStore((state) => state.user)
export const fetchEventsWithImages = async () => {
  try {
    const { data: events, error } = await supabase.from("events").select("*");
    if (error) return { error: error.message, events: [] };

    const eventImages = await fetchImagesWithUrls("event-images");
    const eventCovers = await fetchImagesWithUrls("event-covers");

    const eventsWithImages = events.map(event => ({
      ...event,
      images: eventImages.filter(img => img.name.startsWith(event.id)),
      cover: eventCovers.find(img => img.name.startsWith(event.id))?.url || "",
    }));

    return { events: eventsWithImages };
  } catch (e) {
    return { error: e?.message || "Unknown error", events: [] };
  }
}

interface ClaimInfo {
  userId: string
  claimedAt: string
  purchased: boolean
  purchasedAt?: string
  anonymous?: boolean
  allowContact?: boolean
  contactMethod?: "app" | "email" | "phone"
}

interface EventsState {
  events: Event[]
  gifts: Gift[]
  messages: GiftMessage[]
  communicationRequests: CommunicationRequest[]
  isInitialized: boolean
  lastSyncAt?: string
  addEvent: (event: Event) => void
  updateEvent: (eventId: string, eventData: Partial<Event>) => void
  deleteEvent: (eventId: string) => void
  addGift: (gift: Gift) => void
  updateGift: (giftId: string, giftData: Partial<Gift>) => void
  deleteGift: (giftId: string) => void
  claimGift: (
    giftId: string,
    userId: string,
    communicationPrefs?: {
      allowContact: boolean
      contactMethod?: "app" | "email" | "phone"
    }
  ) => void
  unclaimGift: (giftId: string, userId: string) => void
  removeParticipation: (eventId: string, userId: string) => Promise<void>
  removeFromLocalState: (eventId: string, userId: string) => void
  markGiftAsPurchased: (giftId: string, userId: string) => void
  contributeToGift: (
    gift_id: string,
    user_id: string,
    amount: number,
    message?: string,
    communicationPrefs?: {
      allowContact: boolean
      contactMethod?: "app" | "email" | "phone"
    }
  ) => void
  sendMessage: (
    giftId: string,
    userId: string,
    message: string,
    anonymous?: boolean
  ) => void
  shareContactInfo: (
    giftId: string,
    userId: string,
    contactMethod: "email" | "phone",
    contactValue: string,
    shareWithUserIds: string[]
  ) => void
  requestContactInfo: (
    fromUserId: string,
    toUserId: string,
    giftId: string,
    message?: string
  ) => void
  respondToContactRequest: (requestId: string, accept: boolean) => void
  getGiftMessages: (giftId: string) => GiftMessage[]
  getGiftCollaborators: (giftId: string) => any[]
  getEventByCode: (code: string) => Event | undefined
  getGiftsByEventId: (eventId: string) => Gift[]
  getHostedEvents: (userId: string) => Event[]
  getParticipatingEvents: (userId: string) => Event[]
  getClaimedGifts: (userId: string) => Gift[]
  isEventExpired: (event: Event) => boolean
  syncWithSupabase: () => Promise<void>
  ensureTablesExist: () => Promise<boolean>
  setInitialized: (initialized: boolean) => void
}

// Cross-platform AsyncStorage with in-memory fallback
const createCrossPlatformStorage = () => {
  let memoryStorage: Record<string, string> = {}

  return {
    getItem: async (name: string): Promise<string | null> => {
      try {
        const key = `giftsync_${name}`
        const value = await AsyncStorage.getItem(key)
        if (value === null && memoryStorage[key]) {
          try {
            await AsyncStorage.setItem(key, memoryStorage[key])
          } catch (e) {
            console.warn("Failed to persist memory storage to AsyncStorage", e)
          }
          return memoryStorage[key]
        }

        return value
      } catch (e) {
        console.warn("AsyncStorage getItem failed, using memory fallback", e)
        const platformAgnosticKey = `giftsync_${name}`
        return memoryStorage[platformAgnosticKey] || null
      }
    },
    setItem: async (name: string, value: string): Promise<void> => {
      try {
        // Use a consistent key format across platforms
        const platformAgnosticKey = `giftsync_${name}`
        await AsyncStorage.setItem(platformAgnosticKey, value)
        // Also update memory storage as backup
        memoryStorage[platformAgnosticKey] = value
      } catch (e) {
        console.warn("AsyncStorage setItem failed, using memory fallback", e)
        const platformAgnosticKey = `giftsync_${name}`
        memoryStorage[platformAgnosticKey] = value
      }
    },
    removeItem: async (name: string): Promise<void> => {
      try {
        // Use a consistent key format across platforms
        const platformAgnosticKey = `giftsync_${name}`
        await AsyncStorage.removeItem(platformAgnosticKey)
        // Also remove from memory storage
        delete memoryStorage[platformAgnosticKey]
      } catch (e) {
        console.warn("AsyncStorage removeItem failed, using memory fallback", e)
        const platformAgnosticKey = `giftsync_${name}`
        delete memoryStorage[platformAgnosticKey]
      }
    }
  }
}
// Remove global eventId - generate unique IDs per event

export const useEventsStore = create<EventsState>()(
  persist(
    (set, get) => ({
      events: [],
      gifts: [],
      messages: [],
      communicationRequests: [],
      isInitialized: false,
      lastSyncAt: undefined,

      setInitialized: (initialized) => {
        set({ isInitialized: initialized })
      },

      ensureTablesExist: async () => {
        try {
          if (!isSupabaseConfigured()) {
            console.log("Supabase not configured, skipping table creation")
            return false
          }

          console.log("Checking if database tables exist...")

          // Check if tables exist by trying to query them
          const tables = [
            "profiles",
            "events",
            "gifts",
            "claims",
            "contributions",
            "gift_messages",
            "communication_requests"
          ]
          const tableChecks = await Promise.all(
            tables.map(async (table) => {
              try {
                const { error } = await supabase
                  .from(table)
                  .select("*", { count: "exact", head: true })
                return { table, exists: !error }
              } catch (error) {
                return { table, exists: false }
              }
            })
          )

          const missingTables = tableChecks
            .filter((check) => !check.exists)
            .map((check) => check.table)

          if (missingTables.length > 0) {
            console.log(`Missing tables: ${missingTables.join(", ")}`)
            console.log("Creating missing database tables...")

            // Try to create tables using the helper function
            try {
              const { createSupabaseTables } = await import("@/utils/helpers")
              const success = await createSupabaseTables()

              if (success) {
                console.log("Database tables created successfully")
                return true
              } else {
                console.error("Failed to create database tables")
                return false
              }
            } catch (error) {
              console.error("Error creating database tables:", error)
              return false
            }
          } else {
            console.log("All database tables exist")
            return true
          }
        } catch (error) {
          console.error("Error checking/creating database tables:", error)
          return false
        }
      },
      // addEvent: async (event) => {
      //   try {
      //     if (!isSupabaseConfigured()) {
      //       console.warn("Supabase not configured. Event not saved.")
      //       return
      //     }

      //     // Ensure Supabase tables exist
      //     const tablesExist = await get().ensureTablesExist()
      //     if (!tablesExist) {
      //       console.warn("Supabase tables don't exist.")
      //       return
      //     }

      //     const insertPayload = {
      //       id: event.id,
      //       title: event.title,
      //       description: event.description,
      //       date: event.date,
      //       location: event.location,
      //       cover_image_url: event.coverImageUrl,
      //       host_id: event.hostId,
      //       is_private: event.isPrivate || false,
      //       event_type: event.eventType,
      //       code: event.code,
      //       password_protected: event.passwordProtected || false,
      //       password: event.passwordProtected ? event.password : null,
      //       created_at: event.createdAt
      //     }

      //     if (!event.passwordProtected) {
      //       delete insertPayload.password
      //     }

      //     const { error, data } = await supabase
      //       .from("events")
      //       .insert([insertPayload])

      //     if (error) {
      //       console.error("Supabase insert failed:", error.message)
      //       throw error
      //     }

      //     console.log("✅ Event saved to Supabase only:", event.title)
      //   } catch (error) {
      //     console.error("❌ Failed to add event to Supabase:", error)
      //     Alert.alert("Error", "Failed to create event. Please try again.")
      //   }
      // },

      addEvent: async (event) => {
        try {
          // Add event to local state first
          // set((state) => ({
          //   events: [...state.events, event]
          // }))
          const session = await supabase.auth.getSession()
          const user = session.data.session?.user
          console.log("Event added to local state:", event.title)

          // Try to sync with Supabase if configured
          if (isSupabaseConfigured()) {
            console.log("Is Supabase Configured:", isSupabaseConfigured())

            try {
              // Ensure tables exist before syncing
              const tablesExist = await get().ensureTablesExist()
              console.log("Do tables exist in Supabase?", tablesExist)

              if (!tablesExist) {
                console.warn(
                  "Database tables don't exist, event saved locally only"
                )
                return
              }

              console.log("Syncing event to Supabase:", event.id)
              console.log("Syncing event to Supabase:", event.title)
              console.log("Syncing event to Supabase:", event.description)
              console.log("Syncing event to Supabase:", event.date)
              console.log("Syncing event to Supabase:", event.location)
              console.log("Syncing event to Supabase:", event.coverImageUrl)
              console.log("Syncing event to Supabase:", event.hostId)
              console.log(
                "Syncing event to Supabase:",
                event.isPrivate || false
              )
              console.log("Syncing event to Supabase:", event.eventType)
              console.log("Syncing event to Supabase:", event.code)
              console.log(
                "Syncing event to Supabase:",
                event.passwordProtected || false
              )
              console.log("Syncing event to Supabase:", event.password)
              console.log("Syncing event to Supabase:", event.createdAt)
              // const newEventId = uuid.v4() // ✅ This works in React Native
              const newEventId = uuid.v4() as string
              // Add event to local state first for immediate UI update
              set((state) => ({
                events: [...state.events, { ...event, id: newEventId }]
              }))
              
              const insertPayload = {
                id: newEventId,
                title: event.title,
                description: event.description,
                date: event.date,
                location: event.location,
                cover_image_url: event.coverImageUrl,
                host_id: event.hostId,
                is_private: event.isPrivate || false,
                event_type: event.eventType,
                code: event.code,
                password_protected: !!event.passwordProtected,
                password: event.passwordProtected ? event.password : "",
                created_at: event.createdAt
              }
              // if (event.passwordProtected && event.password) {
              //   insertPayload.password = event.password
              // }
              console.log("Insert Payload:", insertPayload)

              const { error, data } = await supabase
                .from("events")
                .insert([insertPayload])
              console.log("Insert result →", { error, data })

              // const { error, data } = await supabase.from("events").insert([
              //   {
              //     id: eventId,
              //     title: event.title,
              //     description: event.description,
              //     date: event.date,
              //     location: event.location,
              //     cover_image_url: event.coverImageUrl,
              //     host_id: event.hostId,
              //     is_private: event.isPrivate || false,
              //     event_type: event.eventType,
              //     code: event.code,
              //     password_protected: event.passwordProtected || false,
              //     password: event.passwordProtected ? event.password : null,
              //     created_at: event.createdAt
              //   }
              // ])
              console.log("Supabase insert response:", event.id)

              if (error) {
                console.error(
                  "Supabase insert error:",
                  error.message,
                  error.details,
                  error.hint
                )
              } else {
                console.log(
                  "Event synced to Supabase successfully:",
                  event.title
                )
                set({ lastSyncAt: new Date().toISOString() })
              }
            } catch (syncError) {
              console.error("Error during Supabase sync:", syncError)
              // Event is still saved locally
            }
          } else {
            console.log("Supabase not configured, event saved locally only")
          }
        } catch (error) {
          console.error("Error adding event:", error)
          // Remove from local state if there was an error
          set((state) => ({
            events: state.events.filter((e) => e.id !== event.id)
          }))
          throw error
        }
      },

      updateEvent: async (eventId, eventData) => {
        try {
          // Update local state first
          set((state) => ({
            events: state.events.map((event) =>
              event.id === eventId ? { ...event, ...eventData } : event
            )
          }))

          console.log("Event updated in local state:", eventId)

          // Try to sync with Supabase if configured
          if (isSupabaseConfigured()) {
            try {
              // Ensure tables exist before syncing
              const tablesExist = await get().ensureTablesExist()

              if (!tablesExist) {
                console.warn(
                  "Database tables don't exist, event updated locally only"
                )
                return
              }

              // Convert eventData to database format
              const dbData: any = {}
              if (eventData.title) dbData.title = eventData.title
              if (eventData.description)
                dbData.description = eventData.description
              if (eventData.date) dbData.date = eventData.date
              if (eventData.location) dbData.location = eventData.location
              if (eventData.coverImageUrl !== undefined)
                dbData.cover_image_url = eventData.coverImageUrl
              if (eventData.isPrivate !== undefined)
                dbData.is_private = eventData.isPrivate
              if (eventData.eventType) dbData.event_type = eventData.eventType
              if (eventData.code) dbData.code = eventData.code
              if (eventData.passwordProtected !== undefined)
                dbData.password_protected = eventData.passwordProtected
              if (eventData.password) dbData.password = eventData.password

              dbData.updated_at = new Date().toISOString()

              const { error } = await supabase
                .from("events")
                .update(dbData)
                .eq("id", eventId)

              if (error) {
                console.error("Error syncing event update to Supabase:", error)
              } else {
                console.log(
                  "Event update synced to Supabase successfully:",
                  eventId
                )
                set({ lastSyncAt: new Date().toISOString() })
              }
            } catch (syncError) {
              console.error("Error during Supabase sync:", syncError)
            }
          }
        } catch (error) {
          console.error("Error updating event:", error)
          throw error
        }
      },

      deleteEvent: (eventId) => {
        // Delete from local state only
        set((state) => ({
          events: state.events.filter((event) => event.id !== eventId),
          gifts: state.gifts.filter((gift) => gift.eventId !== eventId),
          lastSyncAt: new Date().toISOString()
        }))

        // Sync with database in background without await
        if (isSupabaseConfigured()) {
          supabase.from("events").delete().eq("id", eventId).then(() => {
            console.log("Event deletion synced to Supabase successfully:", eventId)
          }).catch(error => {
            console.error("Error syncing event deletion:", error)
          })
        }
      },

      addGift: async (gift) => {
        try {
          // Get current user session
          const { data: { session } } = await supabase.auth.getSession();
          
          // Check if user is authenticated
          if (!session) {
            throw new Error("User not authenticated. Please log in to create a gift.");
          }
          
          const userId = session.user.id;
          const newGiftId = uuid.v4() as string
          
          // Add gift to local state first for immediate UI update
          set((state) => ({
            gifts: [
              ...state.gifts,
              {
                ...gift,
                id: newGiftId,
                claims: gift.claims || [],
                allowMultipleClaims: gift.allowMultipleClaims || false,
                allowCollaborativeBuying: gift.allowCollaborativeBuying || false,
                contributions: gift.contributions || [],
                chatEnabled: gift.allowCollaborativeBuying || gift.allowMultipleClaims || false,
                messages: gift.messages || [],
                // Ensure created_by is set to the authenticated user's ID
                createdBy: userId
              }
            ]
          }))

          console.log("🎁 Gift added to local state:", gift.name)

          // Try to sync with Supabase if configured
          if (isSupabaseConfigured()) {
            try {
              // Ensure tables exist before syncing
              const tablesExist = await get().ensureTablesExist()

              if (!tablesExist) {
                console.warn(
                  "Database tables don't exist, gift saved locally only"
                )
                return
              }
              
              // Ensure created_by is set to the authenticated user's ID for database insert
              const { error, data } = await supabase.from("gifts").insert([
                {
                  id: newGiftId,
                  name: gift.name,
                  description: gift.description,
                  price: gift.price,
                  image_url: gift.image,
                  url: gift.link,
                  event_id: gift.eventId,
                  // Ensure created_by matches the authenticated user's ID
                  created_by: userId,
                  claimed_by: gift.claimedBy,
                  claimed_at: gift.claimedAt,
                  priority: gift.priority,
                  purchased: gift.purchased || false,
                  allow_multiple_claims: gift.allowMultipleClaims || false,
                  allow_collaborative_buying:
                    gift.allowCollaborativeBuying || false,
                  max_claims: gift.maxClaims,
                  chat_enabled:
                    gift.allowCollaborativeBuying ||
                    gift.allowMultipleClaims ||
                    false
                }
              ])

              if (error) {
                console.error("❌ Error syncing gift to Supabase:", error)
                // Remove from local state if there was an error
                set((state) => ({
                  gifts: state.gifts.filter((g) => g.id !== newGiftId)
                }))
                throw new Error(`Failed to create gift in database: ${error.message}`);
              } else {
                console.log("✅ Gift synced to Supabase successfully:", gift.name)
                set({ lastSyncAt: new Date().toISOString() })
              }
            } catch (syncError) {
              console.error("Error during Supabase sync:", syncError)
              // Remove from local state if there was an error
              set((state) => ({
                gifts: state.gifts.filter((g) => g.id !== newGiftId)
              }))
              throw new Error(`Failed to sync gift with database: ${syncError.message}`);
            }
          }
        } catch (error) {
          console.error("Error adding gift:", error)
          // Remove from local state if there was an error
          set((state) => ({
            gifts: state.gifts.filter((g) => g.id !== gift.id)
          }))
          throw error
        }
      },

      updateGift: async (giftId, giftData) => {
        try {
          // Update local state first with timestamp to force re-render
          set((state) => ({
            gifts: state.gifts.map((gift) =>
              gift.id === giftId ? { ...gift, ...giftData, updatedAt: new Date().toISOString() } : gift
            )
          }))

          console.log("✅ Gift updated in local state:", giftId)

          // Try to sync with Supabase if configured
          if (isSupabaseConfigured()) {
            try {
              // Ensure tables exist before syncing
              const tablesExist = await get().ensureTablesExist()

              if (!tablesExist) {
                console.warn(
                  "Database tables don't exist, gift updated locally only"
                )
                return
              }

              // Convert giftData to database format
              const dbData: any = {}
              if (giftData.name) dbData.name = giftData.name
              if (giftData.description)
                dbData.description = giftData.description
              if (giftData.price !== undefined) dbData.price = giftData.price
              if (giftData.image) dbData.image_url = giftData.image
              if (giftData.imageUrl) dbData.image_url = giftData.imageUrl
              if (giftData.url) dbData.url = giftData.url
              if (giftData.link) dbData.url = giftData.link
              if (giftData.claimedBy) dbData.claimed_by = giftData.claimedBy
              if (giftData.claimedAt) dbData.claimed_at = giftData.claimedAt
              if (giftData.priority) dbData.priority = giftData.priority
              if (giftData.purchased !== undefined)
                dbData.purchased = giftData.purchased
              if (giftData.allowMultipleClaims !== undefined)
                dbData.allow_multiple_claims = giftData.allowMultipleClaims
              if (giftData.allowCollaborativeBuying !== undefined)
                dbData.allow_collaborative_buying =
                  giftData.allowCollaborativeBuying
              if (giftData.maxClaims !== undefined)
                dbData.max_claims = giftData.maxClaims
              if (giftData.chatEnabled !== undefined)
                dbData.chat_enabled = giftData.chatEnabled

              dbData.updated_at = new Date().toISOString()

              const { error } = await supabase
                .from("gifts")
                .update(dbData)
                .eq("id", giftId)

              if (error) {
                console.error("Error syncing gift update to Supabase:", error)
              } else {
                console.log(
                  "Gift update synced to Supabase successfully:",
                  giftId
                )
                set({ lastSyncAt: new Date().toISOString() })
              }
            } catch (syncError) {
              console.error("Error during Supabase sync:", syncError)
            }
          }
        } catch (error) {
          console.error("Error updating gift:", error)
          throw error
        }
      },

      deleteGift: async (giftId) => {
        try {
          // Store the gift for potential rollback
          const giftToDelete = get().gifts.find((g) => g.id === giftId)

          // Delete from local state IMMEDIATELY
          set((state) => ({
            gifts: state.gifts.filter((gift) => gift.id !== giftId),
            messages: state.messages.filter(
              (message) => message.giftId !== giftId
            )
          }))

          console.log("🗑️ Gift deleted from local state:", giftId)
          
          // Force immediate re-render by updating timestamp
          set({ lastSyncAt: new Date().toISOString() })

          // Try to sync with Supabase if configured
          if (isSupabaseConfigured()) {
            try {
              // Ensure tables exist before syncing
              const tablesExist = await get().ensureTablesExist()

              if (!tablesExist) {
                console.warn(
                  "Database tables don't exist, gift deleted locally only"
                )
                return
              }

              // Delete related data first
              await supabase.from("claims").delete().eq("gift_id", giftId)
              await supabase.from("contributions").delete().eq("gift_id", giftId)
              await supabase.from("gift_messages").delete().eq("gift_id", giftId)
              
              const { error } = await supabase
                .from("gifts")
                .delete()
                .eq("id", giftId)

              if (error) {
                console.error("Error syncing gift deletion to Supabase:", error)
                // Rollback local deletion if Supabase sync failed
                if (giftToDelete) {
                  set((state) => ({
                    gifts: [...state.gifts, giftToDelete]
                  }))
                }
              } else {
                console.log(
                  "Gift deletion synced to Supabase successfully:",
                  giftId
                )
                set({ lastSyncAt: new Date().toISOString() })
              }
            } catch (syncError) {
              console.error("Error during Supabase sync:", syncError)
              // Rollback local deletion if sync failed
              if (giftToDelete) {
                set((state) => ({
                  gifts: [...state.gifts, giftToDelete]
                }))
              }
            }
          }
        } catch (error) {
          console.error("Error deleting gift:", error)
          throw error
        }
      },

      claimGift: async (giftId, userId, communicationPrefs) => {
        try {
          let user = null

          try {
            // Safely get user state
            const { useUserStore } = await import("@/store/userStore")
            user = useUserStore.getState().user
          } catch (e) {
            console.error("Failed to get user state:", e)
          }

          set((state) => {
            const gift = state.gifts.find((g) => g.id === giftId)

            if (!gift) return state

            // Check if user is premium or joiner for multiple claims and anonymous mode
            const isPremiumOrJoiner =
              user?.subscription === SubscriptionPlan.PREMIUM ||
              user?.subscription === SubscriptionPlan.JOINER

            // For backward compatibility with old data structure
            const claims = gift.claims || []
            const allowMultipleClaims = gift.allowMultipleClaims || false

            // If multiple claims are not allowed and someone already claimed it
            if (!allowMultipleClaims && (gift.claimedBy || claims.length > 0)) {
              return state
            }

            // If multiple claims require premium/joiner and user is not premium/joiner
            if (allowMultipleClaims && !isPremiumOrJoiner) {
              return state
            }

            // If max claims is set and reached
            if (gift.maxClaims && claims.length >= gift.maxClaims) {
              return state
            }

            // Check if user already claimed this gift
            const existingClaim = claims.find(
              (claim) => claim.userId === userId
            )
            if (existingClaim) {
              return state
            }

            // Anonymous mode requires premium or joiner
            const isAnonymous = user?.anonymousMode && isPremiumOrJoiner

            const newClaim: ClaimInfo = {
              userId,
              claimedAt: new Date().toISOString(),
              purchased: false,
              anonymous: isAnonymous || false,
              allowContact: communicationPrefs?.allowContact || false,
              contactMethod: communicationPrefs?.contactMethod
            }

            const updatedGifts = state.gifts.map((g) => {
              if (g.id === giftId) {
                return {
                  ...g,
                  claimedBy: allowMultipleClaims ? g.claimedBy : userId,
                  claimedAt: allowMultipleClaims
                    ? g.claimedAt
                    : new Date().toISOString(),
                  claims: [...(g.claims || []), newClaim],
                  chatEnabled:
                    g.allowCollaborativeBuying || g.allowMultipleClaims || false
                }
              }
              return g
            })

            // Add system message if chat is enabled
            let updatedMessages = state.messages
            if (gift.allowMultipleClaims || gift.allowCollaborativeBuying) {
              const systemMessage: GiftMessage = {
                id: `msg_${Date.now()}_${Math.random()
                  .toString(36)
                  .substr(2, 9)}`,
                giftId,
                userId: "system",
                message: `${
                  isAnonymous ? "Someone" : user?.name || "A user"
                } joined the collaboration`,
                createdAt: new Date().toISOString(),
                messageType: "system",
                anonymous: false
              }
              updatedMessages = [...state.messages, systemMessage]
            }

            // Try to sync with Supabase if configured
            if (isSupabaseConfigured()) {
              ;(async () => {
                try {
                  // Ensure tables exist before syncing
                  const tablesExist = await get().ensureTablesExist()

                  if (!tablesExist) {
                    console.warn(
                      "Database tables don't exist, claim saved locally only"
                    )
                    return
                  }

                  // Update gift in Supabase
                  const gift = updatedGifts.find((g) => g.id === giftId)
                  if (gift) {
                    const { error: giftError } = await supabase
                      .from("gifts")
                      .update({
                        claimed_by: gift.claimedBy,
                        claimed_at: gift.claimedAt,
                        updated_at: new Date().toISOString()
                      })
                      .eq("id", giftId)

                    if (giftError) {
                      console.error(
                        "Error syncing gift claim to Supabase:",
                        giftError
                      )
                    }

                    // Verify gift exists before creating claim
                    const { data: giftExists } = await supabase
                      .from("gifts")
                      .select("id")
                      .eq("id", giftId)
                      .single()

                    if (!giftExists) {
                      console.error("Gift not found in database:", giftId)
                      return
                    }

                    // Add claim to claims table (use upsert to handle duplicates)
                    const { error: claimError } = await supabase
                      .from("claims")
                      .upsert({
                        gift_id: giftId,
                        user_id: userId,
                        claimed_at: newClaim.claimedAt,
                        purchased: false,
                        anonymous: isAnonymous || false,
                        allow_contact:
                          communicationPrefs?.allowContact || false,
                        contact_method: communicationPrefs?.contactMethod
                      }, {
                        onConflict: 'gift_id,user_id',
                        ignoreDuplicates: false
                      })

                    if (claimError) {
                      console.error(
                        "Error syncing claim to Supabase:",
                        claimError
                      )
                    } else {
                      console.log("Gift claim synced to Supabase successfully")
                      set({ lastSyncAt: new Date().toISOString() })
                    }
                  }
                } catch (syncError) {
                  console.error("Error during Supabase sync:", syncError)
                }
              })()
            }

            return { gifts: updatedGifts, messages: updatedMessages }
          })
        } catch (error) {
          console.error("Error claiming gift:", error)
          throw error
        }
      },

      unclaimGift: async (giftId, userId) => {
        try {
          set((state) => {
            const gift = state.gifts.find((g) => g.id === giftId)

            if (!gift) return state

            // For backward compatibility
            const claims = gift.claims || []
            const allowMultipleClaims = gift.allowMultipleClaims || false

            const updatedGifts = state.gifts.map((g) => {
              if (g.id === giftId) {
                // Remove the user's claim
                const updatedClaims = (g.claims || []).filter(
                  (claim) => claim.userId !== userId
                )

                // If this was the only claim and it's not a multi-claim gift, clear the legacy fields too
                const shouldClearLegacyFields =
                  !allowMultipleClaims && g.claimedBy === userId

                return {
                  ...g,
                  claimedBy: shouldClearLegacyFields ? null : g.claimedBy,
                  claimedAt: shouldClearLegacyFields ? null : g.claimedAt,
                  claims: updatedClaims
                }
              }
              return g
            })

            // Add system message if chat is enabled
            let updatedMessages = state.messages
            if (gift.allowMultipleClaims || gift.allowCollaborativeBuying) {
              let user = null
              try {
                const { useUserStore } = require("@/store/userStore")
                user = useUserStore.getState().user
              } catch (e) {
                console.error("Failed to get user state:", e)
              }

              const userClaim = claims.find((claim) => claim.userId === userId)
              const isAnonymous = userClaim?.anonymous || false

              const systemMessage: GiftMessage = {
                id: `msg_${Date.now()}_${Math.random()
                  .toString(36)
                  .substr(2, 9)}`,
                giftId,
                userId: "system",
                message: `${
                  isAnonymous ? "Someone" : user?.name || "A user"
                } left the collaboration`,
                createdAt: new Date().toISOString(),
                messageType: "system",
                anonymous: false
              }
              updatedMessages = [...state.messages, systemMessage]
            }

            // Try to sync with Supabase if configured
            if (isSupabaseConfigured()) {
              ;(async () => {
                try {
                  // Ensure tables exist before syncing
                  const tablesExist = await get().ensureTablesExist()

                  if (!tablesExist) {
                    console.warn(
                      "Database tables don't exist, unclaim saved locally only"
                    )
                    return
                  }

                  // Update gift in Supabase
                  const gift = updatedGifts.find((g) => g.id === giftId)
                  if (gift) {
                    const shouldClearLegacyFields =
                      !allowMultipleClaims && gift.claimedBy === userId

                    const { error: giftError } = await supabase
                      .from("gifts")
                      .update({
                        claimed_by: shouldClearLegacyFields
                          ? null
                          : gift.claimedBy,
                        claimed_at: shouldClearLegacyFields
                          ? null
                          : gift.claimedAt,
                        updated_at: new Date().toISOString()
                      })
                      .eq("id", giftId)

                    if (giftError) {
                      console.error(
                        "Error syncing gift unclaim to Supabase:",
                        giftError
                      )
                    }

                    // Remove claim from claims table
                    const { error: claimError } = await supabase
                      .from("claims")
                      .delete()
                      .eq("gift_id", giftId)
                      .eq("user_id", userId)

                    if (claimError) {
                      console.error(
                        "Error syncing claim deletion to Supabase:",
                        claimError
                      )
                    } else {
                      console.log(
                        "Gift unclaim synced to Supabase successfully"
                      )
                      set({ lastSyncAt: new Date().toISOString() })
                    }
                  }
                } catch (syncError) {
                  console.error("Error during Supabase sync:", syncError)
                }
              })()
            }

            return { gifts: updatedGifts, messages: updatedMessages }
          })
        } catch (error) {
          console.error("Error unclaiming gift:", error)
          throw error
        }
      },

      removeParticipation: async (eventId, userId) => {
        try {
          // Remove from local state immediately
          set((state) => ({
            gifts: state.gifts.map(gift => {
              if (gift.eventId === eventId) {
                return {
                  ...gift,
                  claimedBy: gift.claimedBy === userId ? null : gift.claimedBy,
                  claimedAt: gift.claimedBy === userId ? null : gift.claimedAt,
                  claims: (gift.claims || []).filter(c => c.userId !== userId),
                  contributions: (gift.contributions || []).filter(c => c.userId !== userId)
                }
              }
              return gift
            }),
            lastSyncAt: new Date().toISOString()
          }))
          
          // Sync with database in background
          if (isSupabaseConfigured()) {
            const eventGifts = get().gifts.filter(g => g.eventId === eventId)
            const giftIds = eventGifts.map(g => g.id)
            
            if (giftIds.length > 0) {
              await supabase.from('claims').delete().eq('user_id', userId).in('gift_id', giftIds)
              await supabase.from('contributions').delete().eq('user_id', userId).in('gift_id', giftIds)
            }
          }
        } catch (error) {
          console.error('Removal error:', error)
        }
      },

      removeFromLocalState: (eventId, userId) => {
        console.log(`🔄 Removing user ${userId} from event ${eventId} locally`)
        set((state) => ({
          gifts: state.gifts.map(gift => {
            if (gift.eventId === eventId) {
              const hadParticipation = gift.claimedBy === userId || 
                gift.claims?.some(c => c.userId === userId) ||
                gift.contributions?.some(c => c.userId === userId)
              
              if (hadParticipation) {
                console.log(`✅ Removing participation from gift ${gift.id}`)
              }
              
              return {
                ...gift,
                claimedBy: gift.claimedBy === userId ? null : gift.claimedBy,
                claimedAt: gift.claimedBy === userId ? null : gift.claimedAt,
                claims: (gift.claims || []).filter(c => c.userId !== userId),
                contributions: (gift.contributions || []).filter(c => c.userId !== userId)
              }
            }
            return gift
          })
        }))
        console.log('✅ Local state updated')
      },

      markGiftAsPurchased: async (giftId, userId) => {
        try {
          set((state) => {
            const gift = state.gifts.find((g) => g.id === giftId)

            if (!gift) return state

            // For backward compatibility
            const claims = gift.claims || []
            const allowMultipleClaims = gift.allowMultipleClaims || false

            // For collaborative buying
            if (gift.allowCollaborativeBuying) {
              // Calculate total contributions
              const totalContributions = (gift.contributions || []).reduce(
                (sum, contribution) => sum + contribution.amount,
                0
              )

              // Check if fully funded
              if (gift.price && totalContributions >= gift.price) {
                const updatedGifts = state.gifts.map((g) => {
                  if (g.id === giftId) {
                    return {
                      ...g,
                      purchased: true
                    }
                  }
                  return g
                })

                // Add system message
                let updatedMessages = state.messages
                const systemMessage: GiftMessage = {
                  id: `msg_${Date.now()}_${Math.random()
                    .toString(36)
                    .substr(2, 9)}`,
                  giftId,
                  userId: "system",
                  message:
                    "Gift has been purchased! Thank you to all contributors.",
                  createdAt: new Date().toISOString(),
                  messageType: "system",
                  anonymous: false
                }
                updatedMessages = [...state.messages, systemMessage]

                // Try to sync with Supabase if configured
                if (isSupabaseConfigured()) {
                  ;(async () => {
                    try {
                      const tablesExist = await get().ensureTablesExist()

                      if (tablesExist) {
                        const { error } = await supabase
                          .from("gifts")
                          .update({
                            purchased: true,
                            updated_at: new Date().toISOString()
                          })
                          .eq("id", giftId)

                        if (!error) {
                          console.log(
                            "Gift purchase synced to Supabase successfully"
                          )
                          set({ lastSyncAt: new Date().toISOString() })
                        }
                      }
                    } catch (syncError) {
                      console.error("Error during Supabase sync:", syncError)
                    }
                  })()
                }

                return { gifts: updatedGifts, messages: updatedMessages }
              }

              // Not fully funded yet
              return state
            }

            const updatedGifts = state.gifts.map((g) => {
              if (g.id === giftId) {
                // Update the user's claim to mark as purchased
                const updatedClaims = (g.claims || []).map((claim) => {
                  if (claim.userId === userId) {
                    return {
                      ...claim,
                      purchased: true,
                      purchasedAt: new Date().toISOString()
                    }
                  }
                  return claim
                })

                // For single-claim gifts, update the legacy purchased field too
                const shouldUpdateLegacyField =
                  !allowMultipleClaims && g.claimedBy === userId

                return {
                  ...g,
                  purchased: shouldUpdateLegacyField ? true : g.purchased,
                  claims: updatedClaims
                }
              }
              return g
            })

            // Add system message if chat is enabled
            let updatedMessages = state.messages
            if (gift.allowMultipleClaims || gift.allowCollaborativeBuying) {
              let user = null
              try {
                const { useUserStore } = require("@/store/userStore")
                user = useUserStore.getState().user
              } catch (e) {
                console.error("Failed to get user state:", e)
              }

              const userClaim = claims.find((claim) => claim.userId === userId)
              const isAnonymous = userClaim?.anonymous || false

              const systemMessage: GiftMessage = {
                id: `msg_${Date.now()}_${Math.random()
                  .toString(36)
                  .substr(2, 9)}`,
                giftId,
                userId: "system",
                message: `${
                  isAnonymous ? "Someone" : user?.name || "A user"
                } marked the gift as purchased`,
                createdAt: new Date().toISOString(),
                messageType: "system",
                anonymous: false
              }
              updatedMessages = [...state.messages, systemMessage]
            }

            // Try to sync with Supabase if configured
            if (isSupabaseConfigured()) {
              ;(async () => {
                try {
                  const tablesExist = await get().ensureTablesExist()

                  if (tablesExist) {
                    const gift = updatedGifts.find((g) => g.id === giftId)
                    if (gift) {
                      const shouldUpdateLegacyField =
                        !allowMultipleClaims && gift.claimedBy === userId

                      if (shouldUpdateLegacyField) {
                        const { error: giftError } = await supabase
                          .from("gifts")
                          .update({
                            purchased: true,
                            updated_at: new Date().toISOString()
                          })
                          .eq("id", giftId)

                        if (giftError) {
                          console.error(
                            "Error syncing gift purchase to Supabase:",
                            giftError
                          )
                        }
                      }

                      // Update claim in claims table
                      const { error: claimError } = await supabase
                        .from("claims")
                        .update({
                          purchased: true,
                          purchased_at: new Date().toISOString()
                        })
                        .eq("gift_id", giftId)
                        .eq("user_id", userId)

                      if (!claimError) {
                        console.log(
                          "Gift purchase synced to Supabase successfully"
                        )
                        set({ lastSyncAt: new Date().toISOString() })
                      }
                    }
                  }
                } catch (syncError) {
                  console.error("Error during Supabase sync:", syncError)
                }
              })()
            }

            return { gifts: updatedGifts, messages: updatedMessages }
          })
        } catch (error) {
          console.error("Error marking gift as purchased:", error)
          throw error
        }
      },

      contributeToGift: async (
        giftId,
        userId,
        amount,
        message,
        communicationPrefs
      ) => {
        try {
          let user = null

          try {
            // Safely get user state
            const { useUserStore } = await import("@/store/userStore")
            user = useUserStore.getState().user
          } catch (e) {
            console.error("Failed to get user state:", e)
          }

          set((state) => {
            const gift = state.gifts.find((g) => g.id === giftId)

            console.log("gift ===>", gift)

            if (!gift || !gift.allowCollaborativeBuying) return state

            // Check if user is premium or joiner for collaborative buying
            const isPremiumOrJoiner =
              user?.subscription === SubscriptionPlan.PREMIUM ||
              user?.subscription === SubscriptionPlan.JOINER
            if (!isPremiumOrJoiner) return state

            // Initialize contributions array if it doesn't exist
            const contributions = gift.contributions || []
            console.log("contributions", contributions)

            // Check if user already contributed
            const existingContributionIndex = contributions.findIndex(
              (c) => c.userId === userId
            )
            console.log("existingContributionIndex", existingContributionIndex)
            if (isSupabaseConfigured()) {
              console.log("Supabase is configured ✅")
              ;(async () => {
                // Your original log here
              })()
            } else {
              console.log("Supabase is NOT configured ❌")
            }
            // Anonymous mode requires premium or joiner
            const isAnonymous = user?.anonymousMode && isPremiumOrJoiner

            let updatedContributions
            const createdAt = new Date().toISOString()
            console.log("isAnonymous", isAnonymous)
            console.log("user?.id", user?.id)

            if (existingContributionIndex >= 0) {
              // Update existing contribution
              updatedContributions = [...contributions]
              updatedContributions[existingContributionIndex] = {
                userId,
                amount,
                message,
                createdAt,
                anonymous: isAnonymous || false,
                allowContact: communicationPrefs?.allowContact || false,
                contactMethod: communicationPrefs?.contactMethod
              }
            } else {
              // Add new contribution
              const newContribution: Contribution = {
                userId,
                amount,
                message,
                createdAt,
                anonymous: isAnonymous || false,
                allowContact: communicationPrefs?.allowContact || false,
                contactMethod: communicationPrefs?.contactMethod
              }
              updatedContributions = [...contributions, newContribution]
            }

            const updatedGifts = state.gifts.map((g) => {
              if (g.id === giftId) {
                return {
                  ...g,
                  contributions: updatedContributions,
                  chatEnabled: true
                }
              }
              return g
            })

            // Add system message
            let updatedMessages = state.messages
            const systemMessage: GiftMessage = {
              id: `msg_${Date.now()}_${Math.random()
                .toString(36)
                .substr(2, 9)}`,
              giftId,
              userId: "system",
              message: `${isAnonymous ? "Someone" : user?.name || "A user"} ${
                existingContributionIndex >= 0 ? "updated their" : "made a"
              } contribution`,
              createdAt: new Date().toISOString(),
              messageType: "system",
              anonymous: false
            }
            updatedMessages = [...state.messages, systemMessage]

            // Try to sync with Supabase if configured
            if (isSupabaseConfigured()) {
              ;(async () => {
                try {
                  const tablesExist = await get().ensureTablesExist()

                  if (tablesExist) {
                    // If updating existing contribution, delete it first
                    if (existingContributionIndex >= 0) {
                      const { error: deleteError } = await supabase
                        .from("contributions")
                        .delete()
                        .eq("gift_id", giftId)
                        .eq("user_id", userId)

                      if (deleteError) {
                        console.error(
                          "Error deleting existing contribution in Supabase:",
                          deleteError
                        )
                      }
                    }

                    // Verify gift exists before creating contribution
                    const { data: giftExists } = await supabase
                      .from("gifts")
                      .select("id")
                      .eq("id", giftId)
                      .single()

                    if (!giftExists) {
                      console.error("Gift not found in database:", giftId)
                      return
                    }

                    console.log("Syncing contribution:", {
                      gift_id: giftId,
                      user_id: userId,
                      amount,
                      message,
                      created_at: createdAt,
                      anonymous: isAnonymous || false,
                      allow_contact: communicationPrefs?.allowContact || false,
                      contact_method: communicationPrefs?.contactMethod
                    })
                    
                    // Use upsert to handle existing contributions
                    const { data, error: insertError } = await supabase
                      .from("contributions")
                      .upsert({
                        gift_id: giftId,
                        user_id: userId,
                        amount,
                        message,
                        created_at: createdAt,
                        anonymous: isAnonymous || false,
                        allow_contact:
                          communicationPrefs?.allowContact || false,
                        contact_method: communicationPrefs?.contactMethod,
                        updated_at: new Date().toISOString()
                      }, {
                        onConflict: 'gift_id,user_id',
                        ignoreDuplicates: false
                      })
                      .select()

                    if (insertError) {
                      console.error(
                        "❌ Supabase contribution error:",
                        insertError.message,
                        insertError.details,
                        insertError.hint
                      )
                      throw insertError
                    } else {
                      console.log("✅ Contribution synced:", data)
                      set({ lastSyncAt: new Date().toISOString() })
                    }
                  }
                } catch (syncError) {
                  console.error("Error during Supabase sync:", syncError)
                }
              })()
            }

            return { gifts: updatedGifts, messages: updatedMessages }
          })
        } catch (error) {
          console.error("Error contributing to gift:", error)
          throw error
        }
      },

      // Messaging functions
      sendMessage: async (giftId, userId, message, anonymous = false) => {
        try {
          const newMessage: GiftMessage = {
            id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            giftId,
            userId,
            message,
            createdAt: new Date().toISOString(),
            messageType: "text",
            anonymous
          }

          set((state) => ({
            messages: [...state.messages, newMessage]
          }))

          console.log("Message added to local state")

          // Try to sync with Supabase if configured
          if (isSupabaseConfigured()) {
            try {
              const tablesExist = await get().ensureTablesExist()

              if (tablesExist) {
                const { error } = await supabase.from("gift_messages").insert({
                  id: newMessage.id,
                  gift_id: giftId,
                  user_id: userId,
                  message,
                  created_at: newMessage.createdAt,
                  message_type: "text",
                  anonymous
                })

                if (!error) {
                  console.log("Message synced to Supabase successfully")
                  set({ lastSyncAt: new Date().toISOString() })
                }
              }
            } catch (syncError) {
              console.error("Error during Supabase sync:", syncError)
            }
          }
        } catch (error) {
          console.error("Error sending message:", error)
          throw error
        }
      },

      shareContactInfo: async (
        giftId,
        userId,
        contactMethod,
        contactValue,
        shareWithUserIds
      ) => {
        try {
          const contactMessage: GiftMessage = {
            id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            giftId,
            userId,
            message: `Shared ${contactMethod} contact information`,
            createdAt: new Date().toISOString(),
            messageType: "contact_share",
            anonymous: false,
            contactInfo: {
              method: contactMethod,
              value: contactValue,
              sharedWith: shareWithUserIds
            }
          }

          set((state) => ({
            messages: [...state.messages, contactMessage]
          }))

          // Try to sync with Supabase if configured
          if (isSupabaseConfigured()) {
            try {
              const tablesExist = await get().ensureTablesExist()

              if (tablesExist) {
                const { error } = await supabase.from("gift_messages").insert({
                  id: contactMessage.id,
                  gift_id: giftId,
                  user_id: userId,
                  message: contactMessage.message,
                  created_at: contactMessage.createdAt,
                  message_type: "contact_share",
                  anonymous: false,
                  contact_info: JSON.stringify(contactMessage.contactInfo)
                })

                if (!error) {
                  console.log("Contact share synced to Supabase successfully")
                  set({ lastSyncAt: new Date().toISOString() })
                }
              }
            } catch (syncError) {
              console.error("Error during Supabase sync:", syncError)
            }
          }
        } catch (error) {
          console.error("Error sharing contact info:", error)
          throw error
        }
      },

      requestContactInfo: async (fromUserId, toUserId, giftId, message) => {
        try {
          const request: CommunicationRequest = {
            id: `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            fromUserId,
            toUserId,
            giftId,
            requestType: "contact_info",
            message,
            status: "pending",
            createdAt: new Date().toISOString()
          }

          set((state) => ({
            communicationRequests: [...state.communicationRequests, request]
          }))

          // Try to sync with Supabase if configured
          if (isSupabaseConfigured()) {
            try {
              const tablesExist = await get().ensureTablesExist()

              if (tablesExist) {
                const { error } = await supabase
                  .from("communication_requests")
                  .insert({
                    id: request.id,
                    from_user_id: fromUserId,
                    to_user_id: toUserId,
                    gift_id: giftId,
                    request_type: "contact_info",
                    message,
                    status: "pending",
                    created_at: request.createdAt
                  })

                if (!error) {
                  console.log(
                    "Communication request synced to Supabase successfully"
                  )
                  set({ lastSyncAt: new Date().toISOString() })
                }
              }
            } catch (syncError) {
              console.error("Error during Supabase sync:", syncError)
            }
          }
        } catch (error) {
          console.error("Error requesting contact info:", error)
          throw error
        }
      },

      respondToContactRequest: async (requestId, accept) => {
        try {
          set((state) => ({
            communicationRequests: state.communicationRequests.map((req) =>
              req.id === requestId
                ? {
                    ...req,
                    status: accept ? "accepted" : "declined",
                    respondedAt: new Date().toISOString()
                  }
                : req
            )
          }))

          // Try to sync with Supabase if configured
          if (isSupabaseConfigured()) {
            try {
              const tablesExist = await get().ensureTablesExist()

              if (tablesExist) {
                const { error } = await supabase
                  .from("communication_requests")
                  .update({
                    status: accept ? "accepted" : "declined",
                    responded_at: new Date().toISOString()
                  })
                  .eq("id", requestId)

                if (!error) {
                  console.log(
                    "Communication response synced to Supabase successfully"
                  )
                  set({ lastSyncAt: new Date().toISOString() })
                }
              }
            } catch (syncError) {
              console.error("Error during Supabase sync:", syncError)
            }
          }
        } catch (error) {
          console.error("Error responding to contact request:", error)
          throw error
        }
      },

      getGiftMessages: (giftId) => {
        try {
          return get().messages.filter((message) => message.giftId === giftId)
        } catch (error) {
          console.error("Error getting gift messages:", error)
          return []
        }
      },

      getGiftCollaborators: (giftId) => {
        try {
          const { gifts } = get()
          const gift = gifts.find((g) => g.id === giftId)

          if (!gift) return []

          const collaborators: any[] = []

          // Add claimers
          if (gift.claims) {
            gift.claims.forEach((claim) => {
              collaborators.push({
                userId: claim.userId,
                joinedAt: claim.claimedAt,
                role: "claimer",
                claimed: true,
                purchased: claim.purchased,
                anonymous: claim.anonymous,
                allowContact: claim.allowContact,
                contactMethod: claim.contactMethod
              })
            })
          }

          // Add contributors
          if (gift.contributions) {
            gift.contributions.forEach((contribution) => {
              const existingCollaborator = collaborators.find(
                (c) => c.userId === contribution.userId
              )
              if (existingCollaborator) {
                existingCollaborator.contribution = contribution.amount
                existingCollaborator.role = "contributor_claimer"
              } else {
                collaborators.push({
                  userId: contribution.userId,
                  joinedAt: contribution.createdAt,
                  role: "contributor",
                  contribution: contribution.amount,
                  claimed: false,
                  purchased: false,
                  anonymous: contribution.anonymous,
                  allowContact: contribution.allowContact,
                  contactMethod: contribution.contactMethod
                })
              }
            })
          }

          return collaborators
        } catch (error) {
          console.error("Error getting gift collaborators:", error)
          return []
        }
      },

      getEventByCode: (code) => {
        try {
          // Make sure code comparison is case-insensitive
          return get().events.find(
            (event) =>
              event.code && event.code.toLowerCase() === code.toLowerCase()
          )
        } catch (error) {
          console.error("Error getting event by code:", error)
          return undefined
        }
      },

      getGiftsByEventId: (eventId) => {
        try {
          return get().gifts.filter((gift) => gift.eventId === eventId)
        } catch (error) {
          console.error("Error getting gifts by event ID:", error)
          return []
        }
      },

      getHostedEvents: (userId) => {
        try {
          return get().events.filter((event) => event.hostId === userId)
        } catch (error) {
          console.error("Error getting hosted events:", error)
          return []
        }
      },

      getParticipatingEvents: (userId) => {
        try {
          const { events, gifts } = get()
          const participatingEventIds = new Set()

          // Find all events where the user has claimed a gift or contributed
          gifts.forEach((gift) => {
            // Check legacy claim
            if (gift.claimedBy === userId) {
              participatingEventIds.add(gift.eventId)
            }

            // Check new claims structure
            if (
              gift.claims &&
              gift.claims.some((claim) => claim.userId === userId)
            ) {
              participatingEventIds.add(gift.eventId)
            }

            // Check contributions
            if (
              gift.contributions &&
              gift.contributions.some(
                (contribution) => contribution.userId === userId
              )
            ) {
              participatingEventIds.add(gift.eventId)
            }
          })

          // Return events that the user is participating in but not hosting
          return events.filter(
            (event) =>
              participatingEventIds.has(event.id) && event.hostId !== userId
          )
        } catch (error) {
          console.error("Error getting participating events:", error)
          return []
        }
      },

      getClaimedGifts: (userId) => {
        try {
          return get().gifts.filter((gift) => {
            // Check legacy claim
            if (gift.claimedBy === userId) {
              return true
            }

            // Check new claims structure
            if (
              gift.claims &&
              gift.claims.some((claim) => claim.userId === userId)
            ) {
              return true
            }

            // Check contributions
            if (
              gift.contributions &&
              gift.contributions.some(
                (contribution) => contribution.userId === userId
              )
            ) {
              return true
            }

            return false
          })
        } catch (error) {
          console.error("Error getting claimed gifts:", error)
          return []
        }
      },

      isEventExpired: (event) => {
        try {
          // Check if the event is expired based on creation date and subscription
          let user = null

          try {
            // Safely get user state
            const { useUserStore } = require("@/store/userStore")
            user = useUserStore.getState().user
          } catch (e) {
            console.error("Failed to get user state:", e)
          }

          // If no user or not the host, return false
          if (!user || event.hostId !== user.id) return false

          // If user has a premium subscription, event doesn't expire
          if (user.subscription === SubscriptionPlan.PREMIUM) return false

          // For free and joiner users, check if the event is older than 5 days
          const creationDate = new Date(event.createdAt)
          const now = new Date()
          const diffTime = Math.abs(now.getTime() - creationDate.getTime())
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

          return diffDays > 5 // Free and Joiner events expire after 5 days
        } catch (error) {
          console.error("Error checking if event is expired:", error)
          return false
        }
      },

      syncWithSupabase: async (forceRefresh = false) => {
        try {
          if (!isSupabaseConfigured()) {
            console.log("Supabase not configured, skipping sync")
            return
          }

          console.log("Starting sync with Supabase...")

          // Ensure tables exist before syncing
          const tablesExist = await get().ensureTablesExist()

          if (!tablesExist) {
            console.warn("Database tables don't exist, skipping sync")
            return
          }

          // Get current user session
          const { data: sessionData } = await supabase.auth.getSession()
          if (!sessionData.session) {
            console.log("No active session, skipping sync")
            return
          }

          // Fetch events from Supabase with timeout protection
          let eventsData = null
          let eventsError = null
          try {
            const result = await Promise.race([
              supabase.from("events").select("*"),
              new Promise((_, reject) => setTimeout(() => reject(new Error('Events timeout')), 5000))
            ])
            eventsData = result.data
            eventsError = result.error
          } catch (error) {
            console.error("Events fetch timed out or failed:", error)
            eventsError = error
          }

          if (eventsError) {
            console.error("Error fetching events from Supabase:", eventsError)
          } else if (eventsData) {
            console.log(`Fetched ${eventsData.length} events from Supabase`)

            // Convert to app format
            const events: Event[] = eventsData.map((dbEvent: any) => ({
              id: dbEvent.id,
              hostId: dbEvent.host_id,
              title: dbEvent.title,
              description: dbEvent.description,
              date: dbEvent.date,
              location: dbEvent.location,
              coverImageUrl: dbEvent.cover_image_url,
              coverImage: dbEvent.cover_image_url,
              eventType: dbEvent.event_type,
              isPrivate: dbEvent.is_private,
              code: dbEvent.code || "",
              passwordProtected: dbEvent.password_protected,
              password: dbEvent.password,
              createdAt: dbEvent.created_at
            }))

            // Merge with local events, preferring remote data or force refresh
            set((state) => {
              if (forceRefresh) {
                return { events }
              }
              
              const localEventIds = new Set(state.events.map((e) => e.id))
              const newEvents = events.filter((e) => !localEventIds.has(e.id))
              const updatedEvents = state.events.map((localEvent) => {
                const remoteEvent = events.find((e) => e.id === localEvent.id)
                return remoteEvent || localEvent
              })

              return {
                events: [...updatedEvents, ...newEvents]
              }
            })
          }

          // Fetch gifts from Supabase
          const { data: giftsData, error: giftsError } = await supabase
            .from("gifts")
            .select("*")
            .limit(100)

          if (giftsError) {
            console.error("Error fetching gifts from Supabase:", giftsError)
          } else if (giftsData) {
            console.log(`Fetched ${giftsData.length} gifts from Supabase`)

            // Fetch claims for these gifts
            const giftIds = giftsData.map((g: any) => g.id)
            let claimsData = null
            try {
              const { data, error: claimsError } = await Promise.race([
                supabase.from("claims").select("*").in("gift_id", giftIds),
                new Promise((_, reject) => setTimeout(() => reject(new Error('Claims timeout')), 5000))
              ])
              if (claimsError) {
                console.error("Error fetching claims from Supabase:", claimsError)
              } else {
                claimsData = data
              }
            } catch (error) {
              console.error("Claims fetch timed out or failed:", error)
            }

            // Fetch contributions for these gifts with timeout protection
            let contributionsData = null
            let contributionsError = null
            try {
              const result = await Promise.race([
                supabase.from("contributions").select("*").in("gift_id", giftIds),
                new Promise((_, reject) => setTimeout(() => reject(new Error('Contributions timeout')), 5000))
              ])
              contributionsData = result.data
              contributionsError = result.error
            } catch (error) {
              console.error("Contributions fetch timed out or failed:", error)
              contributionsError = error
            }

            if (contributionsError) {
              console.error(
                "Error fetching contributions from Supabase:",
                contributionsError
              )
            }

            // Convert to app format
            const gifts: Gift[] = giftsData.map((dbGift: any) => {
              // Get claims for this gift
              const giftClaims: ClaimInfo[] = claimsData
                ? claimsData
                    .filter((c: any) => c.gift_id === dbGift.id)
                    .map((c: any) => ({
                      userId: c.user_id,
                      claimedAt: c.claimed_at,
                      purchased: c.purchased,
                      purchasedAt: c.purchased_at,
                      anonymous: c.anonymous,
                      allowContact: c.allow_contact || false,
                      contactMethod: c.contact_method as
                        | "app"
                        | "email"
                        | "phone"
                    }))
                : []

              // Get contributions for this gift
              const giftContributions: Contribution[] = contributionsData
                ? contributionsData
                    .filter((c: any) => c.gift_id === dbGift.id)
                    .map((c: any) => ({
                      userId: c.user_id,
                      amount: c.amount,
                      message: c.message,
                      createdAt: c.created_at,
                      anonymous: c.anonymous,
                      allowContact: c.allow_contact || false,
                      contactMethod: c.contact_method as
                        | "app"
                        | "email"
                        | "phone"
                    }))
                : []

              return {
                id: dbGift.id,
                name: dbGift.name,
                description: dbGift.description,
                price: dbGift.price,
                imageUrl: dbGift.image_url,
                url: dbGift.url,
                eventId: dbGift.event_id,
                createdBy: dbGift.created_by,
                claimedBy: dbGift.claimed_by,
                claimedAt: dbGift.claimed_at,
                priority: dbGift.priority || "medium",
                purchased: dbGift.purchased,
                allowMultipleClaims: dbGift.allow_multiple_claims,
                allowCollaborativeBuying: dbGift.allow_collaborative_buying,
                maxClaims: dbGift.max_claims,
                claims: giftClaims,
                contributions: giftContributions,
                chatEnabled:
                  dbGift.chat_enabled ||
                  dbGift.allow_collaborative_buying ||
                  dbGift.allow_multiple_claims,
                messages: []
              }
            })

            // Merge with local gifts, preferring remote data
            set((state) => {
              const localGiftIds = new Set(state.gifts.map((g) => g.id))
              const newGifts = gifts.filter((g) => !localGiftIds.has(g.id))
              const updatedGifts = state.gifts.map((localGift) => {
                const remoteGift = gifts.find((g) => g.id === localGift.id)
                return remoteGift || localGift
              })

              return {
                gifts: [...updatedGifts, ...newGifts]
              }
            })
          }

          // Fetch messages from Supabase with timeout protection
          let messagesData = null
          let messagesError = null
          try {
            const result = await Promise.race([
              supabase.from("gift_messages").select("*"),
              new Promise((_, reject) => setTimeout(() => reject(new Error('Messages timeout')), 5000))
            ])
            messagesData = result.data
            messagesError = result.error
          } catch (error) {
            console.error("Messages fetch timed out or failed:", error)
            messagesError = error
          }

          if (messagesError) {
            console.error(
              "Error fetching messages from Supabase:",
              messagesError
            )
          } else if (messagesData) {
            console.log(`Fetched ${messagesData.length} messages from Supabase`)

            const messages: GiftMessage[] = messagesData.map(
              (dbMessage: any) => ({
                id: dbMessage.id,
                giftId: dbMessage.gift_id,
                userId: dbMessage.user_id,
                message: dbMessage.message,
                createdAt: dbMessage.created_at,
                messageType: dbMessage.message_type,
                anonymous: dbMessage.anonymous,
                contactInfo: dbMessage.contact_info
                  ? JSON.parse(dbMessage.contact_info)
                  : undefined
              })
            )

            set((state) => ({
              messages: messages
            }))
          }

          // Update last sync time
          set({ lastSyncAt: new Date().toISOString() })

          console.log("Sync with Supabase completed successfully")
        } catch (error) {
          console.error("Error syncing with Supabase:", error)
        }
      }
    }),
    {
      name: "events-storage",
      storage: createJSONStorage(() => createCrossPlatformStorage()),
      partialize: (state) => ({
        events: state.events,
        gifts: state.gifts,
        messages: state.messages,
        communicationRequests: state.communicationRequests,
        lastSyncAt: state.lastSyncAt
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          console.log(
            "Rehydrated events store with",
            state.events.length,
            "events and",
            state.gifts.length,
            "gifts"
          )

          // Mark as initialized
          state.setInitialized(true)

          // Try to sync with Supabase after rehydration
          setTimeout(() => {
            try {
              state.syncWithSupabase()
            } catch (error) {
              console.error(
                "Error syncing with Supabase after rehydration:",
                error
              )
            }
          }, 2000)
        }
      }
    }
  )
)
