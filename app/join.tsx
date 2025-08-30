import React, { useState, useEffect } from "react"
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  SafeAreaView,
  Image,
  ActivityIndicator,
  BackHandler
} from "react-native"
import { useRouter } from "expo-router"
import { Input } from "@/components/Input"
import { Button } from "@/components/Button"
import { colors } from "@/constants/colors"
import { useUserStore } from "@/store/userStore"
import { useEventsStore } from "@/store/eventsStore"
import { Search, Gift, ArrowRight, ArrowLeft } from "lucide-react-native"
import { triggerHaptic } from "@/utils/helpers"
import { EmptyState } from "@/components/EmptyState"
import { EventCard } from "@/components/EventCard"
import { Event } from "@/types"
// Removed CustomHeader import
// import { CustomHeader } from "@/components/backButton"

export default function JoinScreen() {
  const router = useRouter()
  const { isAuthenticated, user } = useUserStore()
  const { getEventByCode, events, syncWithSupabase } = useEventsStore()

  const [code, setCode] = useState("")
  const [password, setPassword] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(false)
  // Remove isSyncing state and all related logic
  const [foundEvent, setFoundEvent] = useState<Event | null>(null)
  const [recentEvents, setRecentEvents] = useState<Event[]>([])
  const [needsPassword, setNeedsPassword] = useState(false)

  // Check if user is authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/login")
    }
  }, [isAuthenticated])

  // Get recent public events
  useEffect(() => {
    try {
      // Get 5 most recent public events that are not hosted by the current user
      const publicEvents = events
        .filter(
          (event) => !event.isPrivate && (!user || event.hostId !== user.id)
        )
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .slice(0, 5)

      setRecentEvents(publicEvents)
    } catch (error) {
      console.error("Error getting recent events:", error)
    }
  }, [events, user])

  // Removed auto sync with Supabase

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!code.trim()) {
      newErrors.code = "Registry code is required"
    }

    if (needsPassword && !password) {
      newErrors.password = "Password is required"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSearch = async () => {
    if (!validateForm()) {
      return
    }

    if (Platform.OS !== "web") {
      triggerHaptic()
    }

    setIsLoading(true)

    try {
      // Try to sync with Supabase first to get the latest events
      try {
        await syncWithSupabase()
        console.log('✅ Synced with database before search')
      } catch (syncError) {
        console.error("Error syncing with Supabase before search:", syncError)
        // Continue with local search even if sync fails
      }

      // Find event by code (case-insensitive)
      const event = getEventByCode(code.toUpperCase())
      console.log('🔍 Searching for event with code:', code.toUpperCase())
      console.log('📋 Available events:', events.map(e => ({ id: e.id, title: e.title, code: e.code })))

      if (event) {
        console.log('✅ Event found:', event.title)
        
        // Check if event is password protected
        if (event.passwordProtected && !needsPassword) {
          console.log('🔒 Event requires password')
          setNeedsPassword(true)
          setIsLoading(false)
          return
        }

        // Check password if needed
        if (needsPassword && event.password !== password) {
          console.log('❌ Incorrect password provided')
          setErrors({ password: "Incorrect password" })
          setIsLoading(false)
          return
        }

        // Check if user is already the host
        if (user && event.hostId === user.id) {
          console.log('ℹ️ User is the host of this event')
          Alert.alert(
            "You're the Host",
            "This is your own registry. You'll be redirected to manage it.",
            [{ text: "OK", onPress: () => router.push(`/event/${event.id}`) }]
          )
          return
        }

        // Event found and accessible, navigate to event details
        setFoundEvent(event)
        console.log('🎯 Navigating to event:', event.id)
        
        // Navigate directly to event
        router.push(`/event/${event.id}`)
      } else {
        console.log('❌ Event not found with code:', code.toUpperCase())
        // Event not found
        setErrors({
          code: "Registry not found. Please check the code and try again."
        })
      }
    } catch (error) {
      console.error("Error searching for event:", error)
      setErrors({ submit: "An error occurred. Please try again." })
    } finally {
      setIsLoading(false)
    }
  }

  // This function is used to navigate to the event details page when a recent public registry is clicked.
  // It redirects to /event/[eventId]
  const navigateToEvent = (eventId: string) => {
    // This is where recent public registries redirect when clicked:
    // It navigates to the event details page for the selected event.
    router.push(`/event/${eventId}`)
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.headerRow}>
        <TouchableOpacity
          onPress={() => router.push('/(tabs)/registries')}
          style={styles.backButton}
        >
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Join a Registry</Text>
      </View>
      <KeyboardAvoidingView
        style={styles.keyboardAvoiding}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 100 : 0}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          style={styles.container}
        >
          <View style={styles.headerContainer}>
            <Text style={styles.subtitle}>
              Enter a registry code to find and join an event
            </Text>
          </View>

          {/* Removed syncing registries label and indicator */}

          <View style={styles.searchContainer}>
            <Input
              label="Registry Code"
              placeholder="Enter registry code (e.g. WEDDING23)"
              value={code}
              onChangeText={(text) => {
                setCode(text)
                if (errors.code || errors.submit) {
                  setErrors({ ...errors, code: "", submit: "" })
                }
                // Reset password requirement if code changes
                if (needsPassword) {
                  setNeedsPassword(false)
                  setPassword("")
                }
              }}
              autoCapitalize="characters"
              error={errors.code}
              leftIcon={<Search size={20} color={colors.textSecondary} />}
            />

            {needsPassword && (
              <Input
                label="Password"
                placeholder="Enter registry password"
                value={password}
                onChangeText={(text) => {
                  setPassword(text)
                  if (errors.password) {
                    setErrors({ ...errors, password: "" })
                  }
                }}
                secureTextEntry
                error={errors.password}
              />
            )}

            {errors.submit && (
              <Text style={styles.submitError}>{errors.submit}</Text>
            )}

            <Button
              title="Find Registry"
              onPress={handleSearch}
              loading={isLoading}
              disabled={isLoading}
              icon={<Search size={18} color="white" />}
              style={styles.searchButton}
            />
          </View>

          {/* Demo codes hint */}
          <View style={styles.demoCodesContainer}>
            <Text style={styles.demoCodesTitle}>Try these demo codes:</Text>
            <View style={styles.demoCodes}>
              <TouchableOpacity
                style={styles.demoCodeBadge}
                onPress={() => setCode("WEDDING23")}
              >
                <Text style={styles.demoCodeText}>WEDDING23</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.demoCodeBadge}
                onPress={() => setCode("BABY2023")}
              >
                <Text style={styles.demoCodeText}>BABY2023</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.demoCodeBadge}
                onPress={() => setCode("BDAY30")}
              >
                <Text style={styles.demoCodeText}>BDAY30</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Recent public registries */}
          <View style={styles.recentContainer}>
            <View style={styles.recentHeaderContainer}>
              <Text style={styles.recentTitle}>Recent Public Registries</Text>
              <TouchableOpacity
                style={styles.refreshButton}
                onPress={async () => {
                  // Remove isSyncing state, just call syncWithSupabase and update recentEvents
                  try {
                    await syncWithSupabase()
                  } catch (error) {
                    console.error("Error syncing with Supabase:", error)
                  }
                }}
              >
                <Text style={styles.refreshButtonText}>Refresh</Text>
              </TouchableOpacity>
            </View>

            {recentEvents.length > 0 ? (
              <View style={styles.recentList}>
                {recentEvents.map((event) => (
                  <TouchableOpacity
                    key={event.id}
                    style={styles.recentEvent}
                    // When a recent public registry is clicked, this navigates to /event/[event.id]
                    onPress={() => navigateToEvent(event.id)}
                  >
                    <View style={styles.recentEventContent}>
                      {event.coverImageUrl || event.coverImage ? (
                        <Image
                          source={{
                            uri: event.coverImageUrl || event.coverImage
                          }}
                          style={styles.recentEventImage}
                        />
                      ) : (
                        <View
                          style={[
                            styles.recentEventImage,
                            styles.recentEventImagePlaceholder
                          ]}
                        >
                          <Gift size={24} color={colors.mediumGray} />
                        </View>
                      )}
                      <View style={styles.recentEventInfo}>
                        <Text style={styles.recentEventTitle}>
                          {event.title}
                        </Text>
                        <Text style={styles.recentEventType}>
                          {event.eventType || event.type}
                        </Text>
                      </View>
                    </View>
                    {/* Remove any back button here, only show ArrowRight */}
                    <ArrowRight size={20} color={colors.primary} />
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>
                  No public registries available
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: Platform.OS === "android" ? 24 : 0,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: Platform.OS === "ios" ? 8 : 12,
    paddingBottom: 12,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    padding: 8,
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: colors.text,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background
  },
  keyboardAvoiding: {
    flex: 1
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
    paddingBottom: 200
  },
  headerContainer: {
    marginBottom: 24,
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.text,
    marginBottom: 8
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary
  },
  syncingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    backgroundColor: colors.lightGray,
    padding: 8,
    borderRadius: 8
  },
  syncingText: {
    marginLeft: 8,
    color: colors.textSecondary,
    fontSize: 14
  },
  searchContainer: {
    marginBottom: 32
  },
  submitError: {
    color: colors.error,
    fontSize: 14,
    textAlign: "center",
    marginBottom: 16
  },
  searchButton: {
    marginTop: 8
  },
  demoCodesContainer: {
    marginBottom: 32
  },
  demoCodesTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 12
  },
  demoCodes: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  demoCodeBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16
  },
  demoCodeText: {
    color: colors.primary,
    fontWeight: "500",
    fontSize: 14
  },
  recentContainer: {
    marginBottom: 24
  },
  recentHeaderContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16
  },
  recentTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text
  },
  refreshButton: {
    padding: 8
  },
  refreshButtonText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "500"
  },
  recentList: {
    gap: 12
  },
  recentEvent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.lightGray,
    borderRadius: 12,
    padding: 12
  },
  recentEventContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1
  },
  recentEventImage: {
    width: 48,
    height: 48,
    borderRadius: 8,
    marginRight: 12
  },
  recentEventImagePlaceholder: {
    backgroundColor: colors.backgroundSecondary,
    justifyContent: "center",
    alignItems: "center"
  },
  recentEventInfo: {
    flex: 1
  },
  recentEventTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 4
  },
  recentEventType: {
    fontSize: 14,
    color: colors.textSecondary
  },
  emptyContainer: {
    backgroundColor: colors.lightGray,
    borderRadius: 12,
    padding: 24,
    alignItems: "center",
    justifyContent: "center"
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center"
  }
})
