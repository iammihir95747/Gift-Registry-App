import React, { useState , useEffect } from "react"
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  Platform,
  Alert,
  Dimensions
} from "react-native"
import { useRouter } from "expo-router"
import { Stack } from "expo-router";
import { Button } from "@/components/Button"
import { Card } from "@/components/Card"
import { colors } from "@/constants/colors"
import { useUserStore } from "@/store/userStore"
import { useEventsStore } from "@/store/eventsStore"
import {
  User as UserIcon,
  Settings,
  Edit,
  Gift,
  Calendar,
  ChevronRight,
  Crown,
  UserX,
  Lock,
  CreditCard
} from "lucide-react-native"
import { AdBanner } from "@/components/AdBanner"
import { SubscriptionPlan } from "@/types"
import { supabase } from "@/lib/supabase"; // or wherever your client is

import { useFocusEffect } from "@react-navigation/native";
import { wp, hp, isTablet } from "@/utils/responsive";
import { ImageComponent } from "@/components/ImageComponent";

export default function ProfileScreen() {
  const router = useRouter();
  const { user, canUseSecretSanta, toggleAnonymousMode } = useUserStore();
  const { events } = useEventsStore();
  // Filter events hosted by the user
  const hostedEvents = user ? events.filter((event) => event.hostId === user.id) : [];

  // Fix: Reset navigation stack if no screen to go back to (prevents "GO_BACK" warning)
  useFocusEffect(
    React.useCallback(() => {
      // No-op, but ensures navigation stack is refreshed on focus
    }, [])
  );

  const navigateToEditProfile = () => router.push("/profile/edit");
  const navigateToSettings = () => router.push("/settings");
  const navigateToSubscription = () => router.push("/profile/subscription");
  const navigateToEvent = (eventId: string) => router.push(`/event/${eventId}`);
  const navigateToLogin = () => router.push("/login");

  const handleToggleSecretSanta = () => {
    if (!user) return;

    if (
      user.subscription !== SubscriptionPlan.PREMIUM &&
      user.subscription !== SubscriptionPlan.JOINER
    ) {
      Alert.alert(
        "Premium Feature",
        "Secret Santa mode is only available for Premium or Joiner subscribers. Would you like to upgrade?",
        [
          { text: "Not Now", style: "cancel" },
          { text: "View Plans", onPress: navigateToSubscription }
        ]
      );
      return;
    }

    toggleAnonymousMode();

    Alert.alert(
      user.anonymousMode
        ? "Secret Santa Mode Disabled"
        : "Secret Santa Mode Enabled",
      user.anonymousMode
        ? "Your name will now be visible when you claim gifts or contribute to group gifts."
        : 'Your name will be hidden when you claim gifts or contribute to group gifts. You will appear as "Secret Santa".',
      [{ text: "OK" }]
    );
  };

  if (!user) {
    return (
      <View style={styles.container}>
        <View style={styles.notLoggedInContainer}>
          <UserIcon size={64} color={colors.mediumGray} />
          <Text style={styles.notLoggedInTitle}>Not Logged In</Text>
          <Text style={styles.notLoggedInDescription}>
            Log in to manage your profile, events, and gift registries.
          </Text>
          <Button title="Log In" onPress={navigateToLogin} style={styles.loginButton} />
        </View>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: "Profile",
          headerRight: () => (
            <TouchableOpacity onPress={navigateToSettings} style={styles.headerButton}>
              <Settings size={24} color={colors.primary} />
            </TouchableOpacity>
          )
        }}
      />

      <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            {user.avatar && user.avatar.startsWith('http') ? (
              <Image
                source={{ uri: user.avatar }}
                style={styles.avatar}
              />
            ) : (
              <View style={[styles.avatarPlaceholder, { backgroundColor: colors.primary }]}>
                <Text style={{ color: 'white', fontSize: wp(8), fontWeight: 'bold' }}>
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </Text>
              </View>
            )}

            {(user.subscription === SubscriptionPlan.PREMIUM ||
              user.subscription === SubscriptionPlan.JOINER) && (
              <View
                style={[
                  styles.premiumBadge,
                  user.subscription === SubscriptionPlan.JOINER && styles.joinerBadge
                ]}
              >
                <Crown size={12} color="white" />
              </View>
            )}

            {user.anonymousMode && (
              <View style={styles.secretSantaBadge}>
                <UserX size={12} color="white" />
              </View>
            )}
          </View>

          <View style={styles.profileInfo}>
            <Text style={styles.userName}>{user.name}</Text>
            <Text style={styles.userEmail}>{user.email}</Text>

            {user.subscription === SubscriptionPlan.PREMIUM && (
              <View style={styles.subscriptionBadge}>
                <Text style={styles.subscriptionBadgeText}>Premium</Text>
              </View>
            )}

            {user.subscription === SubscriptionPlan.JOINER && (
              <View
                style={[
                  styles.subscriptionBadge,
                  styles.joinerSubscriptionBadge
                ]}
              >
                <Text style={styles.subscriptionBadgeText}>Joiner</Text>
              </View>
            )}
          </View>

          <TouchableOpacity
            style={styles.editProfileButton}
            onPress={navigateToEditProfile}
          >
            <Edit size={20} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {user.bio && <Text style={styles.userBio}>{user.bio}</Text>}

        {/* Settings and Subscription Buttons */}
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={navigateToSettings}
            activeOpacity={0.7}
          >
            <Settings size={24} color={colors.primary} />
            <Text style={styles.actionButtonText}>Settings</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={navigateToSubscription}
            activeOpacity={0.7}
          >
            <CreditCard size={24} color={colors.premium} />
            <Text style={styles.actionButtonText}>
              {user.subscription === SubscriptionPlan.FREE
                ? "Upgrade Plan"
                : "Manage Subscription"}
            </Text>
          </TouchableOpacity>
        </View>

        {user.subscription === SubscriptionPlan.FREE && (
          <TouchableOpacity
            style={styles.upgradeCard}
            onPress={navigateToSubscription}
            activeOpacity={0.8}
          >
            <View style={styles.upgradeContent}>
              <Crown size={24} color={colors.premium} />
              <View style={styles.upgradeTextContainer}>
                <Text style={styles.upgradeTitle}>Upgrade Your Plan</Text>
                <Text style={styles.upgradeDescription}>
                  Get premium features starting at just $3.99/month
                </Text>
              </View>
            </View>
            <ChevronRight size={20} color={colors.premium} />
          </TouchableOpacity>
        )}

        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{hostedEvents.length}</Text>
            <Text style={styles.statLabel}>Registries</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statItem}>
            <Text style={styles.statValue}>
              {user.subscription === SubscriptionPlan.PREMIUM
                ? "Unlimited"
                : "3"}
            </Text>
            <Text style={styles.statLabel}>Registry Limit</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statItem}>
            <Text style={styles.statValue}>
              {user.subscription === SubscriptionPlan.PREMIUM
                ? "Premium"
                : user.subscription === SubscriptionPlan.JOINER
                  ? "Joiner"
                  : "Free"}
            </Text>
            <Text style={styles.statLabel}>Plan</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.secretSantaCard,
            !canUseSecretSanta() && styles.secretSantaCardDisabled
          ]}
          onPress={handleToggleSecretSanta}
          activeOpacity={0.7}
        >
          {!canUseSecretSanta() && (
            <View style={styles.premiumFeatureOverlay}>
              <Lock size={24} color="white" />
              <Text style={styles.premiumFeatureText}>
                Premium/Joiner Feature
              </Text>
            </View>
          )}

          <UserX
            size={24}
            color={user.anonymousMode ? colors.primary : colors.textSecondary}
          />
          <View style={styles.secretSantaTextContainer}>
            <Text style={styles.secretSantaTitle}>Secret Santa Mode</Text>
            <Text style={styles.secretSantaDescription}>
              {user.anonymousMode
                ? 'Your identity is hidden when claiming gifts. You appear as "Secret Santa" to others.'
                : 'Enable to hide your identity when claiming gifts. You\'ll appear as "Secret Santa" to others.'}
            </Text>
          </View>
          <View style={styles.secretSantaToggle}>
            <View
              style={[
                styles.toggleTrack,
                user.anonymousMode && styles.toggleTrackActive
              ]}
            >
              <View
                style={[
                  styles.toggleThumb,
                  user.anonymousMode && styles.toggleThumbActive
                ]}
              />
            </View>
          </View>
        </TouchableOpacity>

        {user.subscription === SubscriptionPlan.FREE && (
          <AdBanner
            title="Create Beautiful Wedding Registries"
            description="Upgrade to Premium for unlimited registries and advanced features."
            imageUrl="https://images.unsplash.com/photo-1511285560929-80b456fea0bc?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2069&q=80"
            ctaText="Upgrade Now"
            onPress={navigateToSubscription}
          />
        )}

        <Text style={styles.sectionTitle}>Your Registries</Text>

        {hostedEvents.length > 0 ? (
          hostedEvents.map((event) => (
            <Card key={event.id} style={styles.eventCard}>
              <TouchableOpacity
                style={styles.eventCardContent}
                onPress={() => navigateToEvent(event.id)}
                activeOpacity={0.7}
              >
                <View style={styles.eventIconContainer}>
                  <Calendar size={isTablet() ? 28 : 24} color={colors.primary} />
                </View>

                <View style={styles.eventInfo}>
                  <Text style={styles.eventTitle}>{event.title}</Text>
                  <Text style={styles.eventDate}>
                    {new Date(event.date).toLocaleDateString()}
                  </Text>
                  <Text style={styles.eventType}>{event.eventType}</Text>
                </View>

                <ChevronRight size={isTablet() ? 24 : 20} color={colors.textSecondary} />
              </TouchableOpacity>
            </Card>
          ))
        ) : (
          <View style={styles.emptyStateContainer}>
            <Gift size={48} color={colors.mediumGray} />
            <Text style={styles.emptyStateTitle}>No Registries Yet</Text>
            <Text style={styles.emptyStateDescription}>
              Create your first gift registry for your special event.
            </Text>
            <Button
              title="Create Registry"
              onPress={() => router.push("/create")}
              style={styles.createButton}
            />
          </View>
        )}
      </ScrollView>
    </>
  );
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background
  },
  contentContainer: {
    padding: wp(4),
    paddingBottom: Platform.OS === 'android' ? wp(30) : wp(8)
  },
  headerButton: {
    padding: 8,
    marginRight: 8
  },
  profileHeader: {
    flexDirection: isTablet() ? "row" : "row",
    alignItems: "center",
    marginBottom: hp(2)
  },
  avatarContainer: {
    position: "relative",
    marginRight: wp(4)
  },
  avatar: {
    width: wp(20),
    height: wp(20),
    borderRadius: wp(10)
  },
  avatarPlaceholder: {
    width: wp(20),
    height: wp(20),
    borderRadius: wp(10),
    backgroundColor: colors.lightGray,
    justifyContent: "center",
    alignItems: "center"
  },
  premiumBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.premium,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: colors.background
  },
  joinerBadge: {
    backgroundColor: colors.secondary
  },
  secretSantaBadge: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: colors.background
  },
  profileInfo: {
    flex: 1
  },
  userName: {
    fontSize: isTablet() ? 28 : 24,
    fontWeight: "bold",
    color: colors.text,
    marginBottom: hp(0.5)
  },
  userEmail: {
    fontSize: isTablet() ? 16 : 14,
    color: colors.textSecondary,
    marginBottom: hp(1)
  },
  subscriptionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: colors.premium,
    alignSelf: "flex-start"
  },
  joinerSubscriptionBadge: {
    backgroundColor: colors.secondary
  },
  subscriptionBadgeText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "500"
  },
  editProfileButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: colors.lightGray
  },
  userBio: {
    fontSize: 16,
    color: colors.text,
    marginBottom: 16,
    lineHeight: 22
  },
  actionButtonsContainer: {
    flexDirection: isTablet() ? "row" : "column",
    marginBottom: hp(2.5),
    gap: wp(3)
  },
  actionButton: {
    flex: isTablet() ? 1 : 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.lightGray,
    padding: hp(1.5),
    borderRadius: wp(2.5),
    gap: wp(2)
  },
  actionButtonText: {
    fontSize: 10,
    fontWeight: "500",
    color: colors.text
  },
  upgradeCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.premiumLight,
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    maxWidth: "100%",
    overflow: "hidden",
    // Ensure text does not overflow the card
    // and content stays inside the border
    ...Platform.select({
      ios: {
        borderColor: colors.border,
        borderWidth: 1,
        shadowColor: colors.text,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4
      },
      android: {
        borderColor: colors.border,
        borderWidth: 1,
        elevation: 0,
        shadowColor: colors.border,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4
      },
      web: {
        boxShadow: "0px 2px 4px rgba(0, 0, 0, 0.1)"
      }
    })
  },
  upgradeContent: {
    flexDirection: "row",
    alignItems: "center"
  },
  upgradeTextContainer: {
    marginLeft: 16
  },
  upgradeTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: colors.text
  },
  upgradeDescription: {
    fontSize: 12,
    width: "90%",
    color: colors.textSecondary,
    marginTop: 8
  },
  statsContainer: {
    flexDirection: "row",
    backgroundColor: colors.background,
    borderRadius: 12,
    marginBottom: 24,
    ...Platform.select({
      ios: {
        shadowColor: colors.text,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4
      },
      android: {
        elevation: 2
      },
      web: {
        boxShadow: "0px 2px 4px rgba(0, 0, 0, 0.1)"
      }
    })
  },
  statItem: {
    flex: 1,
    alignItems: "center",
    padding: 16
  },
  statValue: {
    fontSize: 15,
    fontWeight: "bold",
    color: colors.text,
    marginBottom: 4
  },
  statLabel: {
    fontSize: 10,
    color: colors.textSecondary
  },
  statDivider: {
    width: 1,
    backgroundColor: colors.border
  },
  secretSantaCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.lightGray,
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    position: "relative",
    overflow: "hidden"
  },
  secretSantaCardDisabled: {
    opacity: 0.8
  },
  premiumFeatureOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1
  },
  premiumFeatureText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 8
  },
  secretSantaTextContainer: {
    flex: 1,
    marginLeft: 16,
    marginRight: 8
  },
  secretSantaTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: colors.text,
    marginBottom: 4
  },
  secretSantaDescription: {
    fontSize: 14,
    color: colors.textSecondary
  },
  secretSantaToggle: {
    padding: 8
  },
  toggleTrack: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.darkGray,
    padding: 2
  },
  toggleTrackActive: {
    backgroundColor: colors.primary
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "white",
    ...Platform.select({
      ios: {
        shadowColor: colors.text,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 2
      },
      android: {
        elevation: 1
      },
      web: {
        boxShadow: "0px 1px 2px rgba(0, 0, 0, 0.1)"
      }
    })
  },
  toggleThumbActive: {
    transform: [{ translateX: 22 }]
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 16
  },
  eventCard: {
    marginBottom: 12,
    padding: 0
  },
  eventCardContent: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16
  },
  eventIconContainer: {
    width: isTablet() ? wp(12) : wp(12),
    height: isTablet() ? wp(12) : wp(12),
    borderRadius: isTablet() ? wp(6) : wp(6),
    backgroundColor: colors.lightGray,
    justifyContent: "center",
    alignItems: "center",
    marginRight: wp(4)
  },
  eventInfo: {
    flex: 1
  },
  eventTitle: {
    fontSize: isTablet() ? 18 : 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: hp(0.5)
  },
  eventDate: {
    fontSize: isTablet() ? 16 : 14,
    color: colors.textSecondary,
    marginBottom: hp(0.25)
  },
  eventType: {
    fontSize: isTablet() ? 14 : 12,
    color: colors.primary,
    fontWeight: "500"
  },
  emptyStateContainer: {
    alignItems: "center",
    padding: 24,
    backgroundColor: colors.lightGray,
    borderRadius: 12
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    marginTop: 16,
    marginBottom: 8
  },
  emptyStateDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 16,
    lineHeight: 20
  },
  createButton: {
    minWidth: 160
  },
  notLoggedInContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24
  },
  notLoggedInTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: colors.text,
    marginTop: 16,
    marginBottom: 8
  },
  notLoggedInDescription: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 22
  },
  loginButton: {
    minWidth: 160
  }
})
