import React, { useEffect, useState, useRef } from "react"
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Image,
  Platform,
  ActivityIndicator,
  SafeAreaView,
  StatusBar,
  RefreshControl,
  Alert
} from "react-native"
import { useRouter } from "expo-router"
import { EventCard } from "@/components/EventCard"
import { EmptyState } from "@/components/EmptyState"
import { Button } from "@/components/Button"
import { colors } from "@/constants/colors"
import { useUserStore } from "@/store/userStore"
import { useEventsStore } from "@/store/eventsStore"
import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import { mockUsers, mockEvents, mockGifts } from "@/mocks/data"
import {
  Gift,
  PlusCircle,
  Search,
  Users
} from "lucide-react-native"
import { Event, Gift as GiftType } from "@/types"

export default function HomeScreen() {
  const router = useRouter()
  const { user, setUser, isAuthenticated } = useUserStore()
  const { events, gifts, addEvent, addGift, syncWithSupabase, removeParticipation } = useEventsStore()
  const [isLoading, setIsLoading] = useState(true)
  const [isInitialized, setIsInitialized] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const autoSyncInterval = useRef<NodeJS.Timeout | null>(null)

  // Fast local mock data init, then async sync
  useEffect(() => {
    let isMounted = true

    // Synchronously initialize mock data for instant UI
    if (isAuthenticated && !user) {
      setUser(mockUsers[0])
    }
    if (events.length === 0) {
      mockEvents.forEach((event) => addEvent(event))
    }
    if (gifts.length === 0) {
      mockGifts.forEach((gift) => addGift(gift))
    }
    setIsInitialized(true)
    setIsLoading(false)

    // Then, async sync with Supabase in background
    const syncData = async () => {
      try {
        await syncWithSupabase(true)
      } catch (error) {
        console.error("Error syncing with Supabase:", error)
      }
    }
    // Small delay to allow UI to render before sync
    const timer = setTimeout(() => {
      if (isMounted) syncData()
    }, 100)

    return () => {
      isMounted = false
      clearTimeout(timer)
    }
    // Only run on first mount or when user/auth changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isAuthenticated,
    user,
    events.length,
    gifts.length,
    addEvent,
    addGift,
    setUser
  ])

  // Auto sync and auto reload every 30 seconds
  useEffect(() => {
    if (!isInitialized || !isAuthenticated) return

    const doAutoSync = async () => {
      try {
        await syncWithSupabase(true)
      } catch (error) {
        console.error("Auto-sync error:", error)
      }
    }

    // Initial auto-sync on mount
    doAutoSync()

    autoSyncInterval.current = setInterval(() => {
      doAutoSync()
    }, 30000) // 30 seconds

    return () => {
      if (autoSyncInterval.current) clearInterval(autoSyncInterval.current)
    }
  }, [isInitialized, isAuthenticated, syncWithSupabase])

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthenticated && isInitialized) {
      router.replace("/login")
    }
  }, [isAuthenticated, isInitialized, router])

  const navigateToCreate = () => {
    router.push("/create")
  }

  const navigateToJoin = () => {
    router.replace("/join")
  }

  const navigateToRegistries = () => {
    router.push("/registries")
  }

  // Safely filter events with proper type annotation
  const safeFilter = (filterFn: (event: Event) => boolean): Event[] => {
    try {
      return events.filter(filterFn)
    } catch (error) {
      console.error("Error filtering events:", error)
      return []
    }
  }

  const hostedEvents = user
    ? safeFilter((event: Event) => event.hostId === user.id)
    : []

  const participatingEvents = user
    ? safeFilter((event: Event) => {
        try {
          const eventGifts = gifts.filter(
            (gift: GiftType) => gift.eventId === event.id
          )

          // Check if user has claimed any gifts in this event
          const hasClaimed = eventGifts.some((gift) => {
            if (gift.claimedBy === user.id) return true
            if (
              gift.claims &&
              gift.claims.some((claim) => claim.userId === user.id)
            )
              return true
            if (
              gift.contributions &&
              gift.contributions.some(
                (contribution) => contribution.userId === user.id
              )
            )
              return true
            return false
          })

          return hasClaimed && event.hostId !== user.id
        } catch (error) {
          console.error("Error filtering participating events:", error)
          return false
        }
      })
    : []

  function removeDuplicateEvents(events) {
    const map = new Map()
    events.forEach((event) => {
      if (!map.has(event.id)) {
        map.set(event.id, event)
      }
    })
    return Array.from(map.values())
  }
  const uniqueEvents = removeDuplicateEvents(events)

  // Render loading state
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    )
  }

  // Render login prompt
  if (!user && !isDeleting) {
    return (
      <EmptyState
        title="Welcome to GiftSync"
        message="Please log in to manage your gift registries and participate in events."
        buttonTitle="Log In"
        onButtonPress={() => router.push("/login")}
        icon={<Gift size={64} color={colors.primary} />}
      />
    )
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar
        backgroundColor={
          Platform.OS === "android" ? colors.background : undefined
        }
        barStyle="dark-content"
      />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={async () => {
              setIsRefreshing(true)
              try {
                await syncWithSupabase(true)
              } catch (error) {
                console.error('Refresh sync error:', error)
              } finally {
                setIsRefreshing(false)
              }
            }}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        <View style={styles.welcomeContainer}>
          <View style={styles.welcomeTextContainer}>
            <Text style={styles.greeting}>Hello, {user.name}!</Text>
            <Text style={styles.subtitle}>Manage your gift registries</Text>
          </View>
          {user.avatarUrl || user.avatar ? (
            <TouchableOpacity onPress={() => router.push("/profile")}>
              <Image
                source={{ uri: user.avatarUrl || user.avatar }}
                style={styles.avatar}
              />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.avatarPlaceholder}
              onPress={() => router.push("/profile")}
            >
              <Users size={24} color={colors.mediumGray} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.quickActionsContainer}>
          <TouchableOpacity
            style={styles.quickActionButton}
            onPress={navigateToCreate}
          >
            <View
              style={[
                styles.quickActionIcon,
                { backgroundColor: colors.primaryLight }
              ]}
            >
              <PlusCircle size={24} color={colors.primary} />
            </View>
            <Text style={styles.quickActionText}>Create</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickActionButton]}
            onPress={navigateToJoin}
          >
            <View
              style={[
                styles.quickActionIcon,
                {
                  backgroundColor: colors.white,
                  elevation: 2,
                  borderRadius: 30
                }
              ]}
            >
              <Search size={24} color={colors.warning} />
            </View>
            <Text style={styles.quickActionText}>Join</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickActionButton}
            onPress={navigateToRegistries}
          >
            <View
              style={[
                styles.quickActionIcon,
                {
                  backgroundColor: colors.white,
                  elevation: 2,
                  borderRadius: 30
                }
              ]}
            >
              <Gift size={24} color={colors.premium} />
            </View>
            <Text style={styles.quickActionText}>Gifts</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={[
              styles.actionButton,
              {
                backgroundColor: colors.primary,
                borderRadius: 10,
                flexDirection: "row",
                justifyContent: "center",
                alignItems: "center"
              }
            ]}
            onPress={navigateToCreate}
          >
            <PlusCircle size={18} color="white" />
            <Text style={styles.buttonText}>Create Registry</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.actionButton,
              {
                backgroundColor: colors.background,
                borderRadius: 10,
                flexDirection: "row",
                borderWidth: 1,
                borderColor: colors.primary,
                justifyContent: "center",
                alignItems: "center"
              }
            ]}
            onPress={navigateToJoin}
          >
            <Search size={18} color={colors.primary} />
            <Text
              style={[
                styles.buttonText,
                { fontSize: 12, color: colors.primary }
              ]}
            >
              Join Registry
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Your Events</Text>
            {hostedEvents.length > 0 && (
              <TouchableOpacity onPress={navigateToCreate}>
                <Text style={styles.seeAllText}>Create New</Text>
              </TouchableOpacity>
            )}
          </View>

          {hostedEvents.length > 0 ? (
            <View style={styles.eventsList}>
              {hostedEvents.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  style={styles.eventCard}
                />
              ))}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                You have not created any events yet.
              </Text>
              <Button
                title="Create Your First Event"
                onPress={navigateToCreate}
                variant="primary"
                style={styles.emptyButton}
              />
            </View>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Participating In</Text>
            {participatingEvents.length > 0 && (
              <TouchableOpacity onPress={navigateToRegistries}>
                <Text style={styles.seeAllText}>See All</Text>
              </TouchableOpacity>
            )}
          </View>

          {participatingEvents.length > 0 ? (
            <View style={styles.eventsList}>
              {participatingEvents.map((event) => {
                const handleRemoveRegistry = async () => {
                  try {
                    setIsDeleting(true)
                    await removeParticipation(event.id, user.id)
                  } catch (error) {
                    console.error('Error removing registry:', error)
                  } finally {
                    setIsDeleting(false)
                  }
                }
                
                return (
                  <EventCard
                    key={event.id}
                    event={event}
                    style={styles.eventCard}
                    showRemoveButton={true}
                    onRemove={handleRemoveRegistry}
                  />
                )
              })}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                You are not participating in any events yet.
              </Text>
              <Button
                title="Join an Event"
                onPress={navigateToJoin}
                variant="primary"
                style={styles.emptyButton}
              />
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background
  },
  container: {
    flex: 1,
    backgroundColor: colors.background
  },
  contentContainer: {
    padding: 16,
    paddingBottom: Platform.OS === 'android' ? 120 : 32
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background
  },
  loadingText: {
    fontSize: 16,
    color: colors.textSecondary,
    marginTop: 12
  },
  welcomeContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16
  },
  welcomeTextContainer: {
    flex: 1
  },
  greeting: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.text,
    marginBottom: 4
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25
  },
  avatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.lightGray,
    justifyContent: "center",
    alignItems: "center"
  },
  // Remove syncingContainer and syncingText styles if not used elsewhere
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
  quickActionsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 24,
    flexWrap: "wrap"
  },
  quickActionButton: {
    alignItems: "center",
    width: "22%",
    marginBottom: 8
  },
  quickActionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
    ...Platform.select({
      android: {
        elevation: 0
      },
      ios: {
        shadowColor: colors.text,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2
      }
    })
  },
  quickActionText: {
    fontSize: 12,
    color: colors.text,
    fontWeight: "500",
    textAlign: "center"
  },
  actionsContainer: {
    flexDirection: "row",
    marginBottom: 24,
    gap: 12
  },
  actionButton: {
    flex: 1,
    paddingVertical: 15
  },
  section: {
    marginBottom: 24
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text
  },
  seeAllText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: "500"
  },
  eventsList: {
    gap: 16
  },
  eventCard: {
    marginBottom: 0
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
    textAlign: "center",
    marginBottom: 16
  },
  emptyButton: {
    minWidth: 200
  },
  buttonText: {
    fontSize: 12,
    marginLeft: 5,
    color: colors.background
  },

})
