import React from "react"
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  Platform
} from "react-native"
import { useRouter } from "expo-router"
import { Button } from "@/components/Button"
import { Card } from "@/components/Card"
import { Stack } from "expo-router";
import { colors } from "@/constants/colors"
import { useUserStore } from "@/store/userStore"
import { useSettingsStore } from "@/store/settingsStore"

import {
  Bell,
  Shield,
  Eye,
  LogOut,
  Trash2,
  ChevronRight,
  HelpCircle,
  Languages,
  CreditCard,
  Crown,
  UserX,
  Clock,
  ArrowLeft,
  Gift
} from "lucide-react-native"
import { triggerHaptic } from "@/utils/helpers"
import { SubscriptionPlan } from "@/types"
import { SafeAreaView } from "react-native-safe-area-context"

export default function SettingsScreen() {
  const router = useRouter()
  const { user, logout, deleteAccount, toggleAnonymousMode, getDaysRemaining } =
    useUserStore()
  const {
    notificationsEnabled,
    toggleNotifications,
    profileVisibility,
    setProfileVisibility
  } = useSettingsStore()


  const handleLogout = () => {
    triggerHaptic()

    Alert.alert("Confirm Logout", "Are you sure you want to log out?", [
      {
        text: "Cancel",
        style: "cancel"
      },
      {
        text: "Logout",
        onPress: () => {
          logout()
          router.replace("/")
        },
        style: "destructive"
      }
    ])
  }

  const handleDeleteAccount = () => {
    triggerHaptic()

    Alert.alert(
      "Delete Account",
      "Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently lost.",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Delete",
          onPress: () => {
            deleteAccount()
            router.replace("/")
          },
          style: "destructive"
        }
      ]
    )
  }

  const handleChangePassword = () => {
    router.push("/profile/change-password")
  }

  const handleNotificationSettings = () => {
    router.push("/profile/notifications")
  }

  const handlePrivacySettings = () => {
    router.push("/profile/privacy")
  }

  const handlePaymentMethods = () => {
    Alert.alert(
      "Coming Soon",
      "Payment methods will be available in the next update!"
    )
  }

  const handleLanguageSettings = () => {
    Alert.alert(
      "Coming Soon",
      "Language settings will be available in the next update!"
    )
  }

  const handleHelpSupport = () => {
    Alert.alert(
      "Help & Support",
      "Need assistance? Contact us at support@giftregistry.com"
    )
  }

  const handleSubscription = () => {
    router.push("/profile/subscription")
  }

  const handleToggleSecretSanta = () => {
    triggerHaptic()

    if (
      user?.subscription !== SubscriptionPlan.PREMIUM &&
      user?.subscription !== SubscriptionPlan.JOINER
    ) {
      Alert.alert(
        "Premium Feature",
        "Secret Santa mode is only available for Premium or Joiner subscribers. Would you like to upgrade?",
        [
          {
            text: "Not Now",
            style: "cancel"
          },
          {
            text: "View Plans",
            onPress: handleSubscription
          }
        ]
      )
      return
    }

    toggleAnonymousMode()

    Alert.alert(
      user?.anonymousMode
        ? "Secret Santa Mode Disabled"
        : "Secret Santa Mode Enabled",
      user?.anonymousMode
        ? "Your name will now be visible when you claim gifts or contribute to group gifts."
        : 'Your name will be hidden when you claim gifts or contribute to group gifts. You will appear as "Secret Santa".',
      [{ text: "OK" }]
    )
  }

  if (!user) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>
          You need to be logged in to access settings.
        </Text>
        <Button
          title="Go to Login"
          onPress={() => router.replace("/login")}
          style={styles.loginButton}
        />
      </View>
    )
  }

  const daysRemaining = getDaysRemaining()
  const isFreeUser = user.subscription === SubscriptionPlan.FREE
  const subscriptionName =
    user.subscription === SubscriptionPlan.PREMIUM
      ? "Premium"
      : user.subscription === SubscriptionPlan.JOINER
      ? "Joiner"
      : "Free"

  return (
    <>


      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
      >
        {/* App Logo */}
        <View style={styles.logoContainer}>
          <Gift size={48} color={colors.primary} />
          <Text style={styles.appName}>Gift Registry</Text>
        </View>

        {/* Subscription Banner */}
        {isFreeUser ? (
          <TouchableOpacity
            style={styles.subscriptionBanner}
            onPress={handleSubscription}
            activeOpacity={0.8}
          >
            <View style={styles.subscriptionBannerContent}>
              <Clock size={24} color={colors.text} />
              <View style={styles.subscriptionTextContainer}>
                <Text style={styles.subscriptionTitle}>
                  Free Plan Limitations
                </Text>
                <Text style={styles.subscriptionDescription}>
                  Your registries expire after 5 days. Upgrade for premium
                  features.
                </Text>
              </View>
            </View>
            <ChevronRight size={20} color={colors.text} />
          </TouchableOpacity>
        ) : (
          <View
            style={[
              styles.premiumBadge,
              user.subscription === SubscriptionPlan.JOINER &&
                styles.joinerBadge
            ]}
          >
            <Crown
              size={18}
              color={
                user.subscription === SubscriptionPlan.PREMIUM
                  ? colors.premium
                  : colors.secondary
              }
            />
            <Text style={styles.premiumText}>
              {subscriptionName} Member
              {daysRemaining > 0 ? ` • ${daysRemaining} days remaining` : ""}
            </Text>
          </View>
        )}

        <Text style={styles.sectionTitle}>Preferences</Text>

        <Card style={styles.settingsCard}>
          <View style={styles.settingItem}>
            <View style={styles.settingIconContainer}>
              <Bell size={20} color={colors.textSecondary} />
            </View>
            <View style={styles.settingContent}>
              <Text style={styles.settingText}>Notifications</Text>
              <Text style={styles.settingDescription}>
                Enable or disable push notifications
              </Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={toggleNotifications}
              trackColor={{
                false: colors.lightGray,
                true: colors.primaryLight
              }}
              thumbColor={
                notificationsEnabled ? colors.primary : colors.mediumGray
              }
            />
          </View>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.settingItem}
            onPress={handleNotificationSettings}
          >
            <View style={styles.settingIconContainer}>
              <Bell size={20} color={colors.textSecondary} />
            </View>
            <View style={styles.settingContent}>
              <Text style={styles.settingText}>Notification Preferences</Text>
              <Text style={styles.settingDescription}>
                Customize which notifications you receive
              </Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.settingItem}
            onPress={handleLanguageSettings}
          >
            <View style={styles.settingIconContainer}>
              <Languages size={20} color={colors.textSecondary} />
            </View>
            <View style={styles.settingContent}>
              <Text style={styles.settingText}>Language</Text>
              <Text style={styles.settingDescription}>Change app language</Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </Card>

        <Text style={styles.sectionTitle}>Account</Text>

        <Card style={styles.settingsCard}>
          <TouchableOpacity
            style={styles.settingItem}
            onPress={handleSubscription}
          >
            <View style={styles.settingIconContainer}>
              <Crown size={20} color={colors.premium} />
            </View>
            <View style={styles.settingContent}>
              <Text style={styles.settingText}>Subscription</Text>
              <Text style={styles.settingDescription}>
                {!isFreeUser
                  ? `You're on the ${subscriptionName} plan`
                  : "Upgrade to premium for more features"}
              </Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.settingItem}
            onPress={handlePrivacySettings}
          >
            <View style={styles.settingIconContainer}>
              <Shield size={20} color={colors.textSecondary} />
            </View>
            <View style={styles.settingContent}>
              <Text style={styles.settingText}>Privacy & Security</Text>
              <Text style={styles.settingDescription}>
                Manage your account security settings
              </Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <View style={styles.settingItem}>
            <View style={styles.settingIconContainer}>
              <Eye size={20} color={colors.textSecondary} />
            </View>
            <View style={styles.settingContent}>
              <Text style={styles.settingText}>Profile Visibility</Text>
              <Text style={styles.settingDescription}>
                Control who can see your profile
              </Text>
            </View>
            <TouchableOpacity
              style={styles.visibilitySelector}
              onPress={() => {
                const options = ["public", "friends", "private"]
                const currentIndex = options.indexOf(profileVisibility)
                const nextIndex = (currentIndex + 1) % options.length
                setProfileVisibility(
                  options[nextIndex] as "public" | "friends" | "private"
                )
              }}
            >
              <Text style={styles.visibilityText}>
                {profileVisibility.charAt(0).toUpperCase() +
                  profileVisibility.slice(1)}
              </Text>
              <ChevronRight size={16} color={colors.primary} />
            </TouchableOpacity>
          </View>

          <View style={styles.divider} />

          <View style={styles.settingItem}>
            <View style={styles.settingIconContainer}>
              <UserX size={20} color={colors.textSecondary} />
            </View>
            <View style={styles.settingContent}>
              <Text style={styles.settingText}>Secret Santa Mode</Text>
              <Text style={styles.settingDescription}>
                Hide your identity when claiming gifts
              </Text>
            </View>
            <Switch
              value={user.anonymousMode || false}
              onValueChange={handleToggleSecretSanta}
              trackColor={{
                false: colors.lightGray,
                true: colors.primaryLight
              }}
              thumbColor={
                user.anonymousMode ? colors.primary : colors.mediumGray
              }
            />
          </View>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.settingItem}
            onPress={handleChangePassword}
          >
            <View style={styles.settingIconContainer}>
              <Shield size={20} color={colors.textSecondary} />
            </View>
            <View style={styles.settingContent}>
              <Text style={styles.settingText}>Change Password</Text>
              <Text style={styles.settingDescription}>
                Update your account password
              </Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.settingItem}
            onPress={handlePaymentMethods}
          >
            <View style={styles.settingIconContainer}>
              <CreditCard size={20} color={colors.textSecondary} />
            </View>
            <View style={styles.settingContent}>
              <Text style={styles.settingText}>Payment Methods</Text>
              <Text style={styles.settingDescription}>
                Manage your payment options
              </Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </Card>

        <Text style={styles.sectionTitle}>Support</Text>

        <Card style={styles.settingsCard}>
          <TouchableOpacity
            style={styles.settingItem}
            onPress={handleHelpSupport}
          >
            <View style={styles.settingIconContainer}>
              <HelpCircle size={20} color={colors.textSecondary} />
            </View>
            <View style={styles.settingContent}>
              <Text style={styles.settingText}>Help & Support</Text>
              <Text style={styles.settingDescription}>
                Get help or contact support
              </Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </Card>

        <Text style={styles.sectionTitle}>Actions</Text>

        <Button
          title="Log Out"
          onPress={handleLogout}
          variant="outline"
          icon={<LogOut size={18} color={colors.error} />}
          style={[
            styles.logoutButton,
            {
              elevation: 0
            }
          ]}
          textStyle={{ color: colors.error }}
        />

        <Button
          title="Delete Account"
          onPress={handleDeleteAccount}
          variant="outline"
          icon={<Trash2 size={18} color={colors.error} />}
          style={[
            styles.deleteButton,
            {
              elevation: 0
            }
          ]}
          textStyle={{ color: colors.error }}
        />
      </ScrollView>
    </>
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
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    // Remove paddingTop, SafeAreaView will handle it
    paddingBottom: 12,
    paddingHorizontal: 16,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    zIndex: 10
  },
  backButton: {
    padding: 8,
    marginRight: 8
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: colors.text
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 40
  },
  subscriptionBanner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.lightGray,
    padding: 16,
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
  subscriptionBannerContent: {
    flexDirection: "row",
    alignItems: "center"
  },
  subscriptionTextContainer: {
    marginLeft: 16
  },
  subscriptionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: colors.text
  },
  subscriptionDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4
  },
  premiumBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.premiumLight,
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 24
  },
  joinerBadge: {
    backgroundColor: colors.secondaryLight
  },
  premiumText: {
    color: colors.text,
    fontWeight: "bold",
    fontSize: 14,
    marginLeft: 6
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    marginTop: 16,
    marginBottom: 12
  },
  settingsCard: {
    padding: 0,
    marginBottom: 16
  },
  settingItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16
  },
  settingIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.lightGray,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12
  },
  settingContent: {
    flex: 1
  },
  settingText: {
    fontSize: 16,
    color: colors.text,
    marginBottom: 2
  },
  settingDescription: {
    fontSize: 12,
    color: colors.textSecondary
  },
  divider: {
    height: 1,
    backgroundColor: colors.border
  },
  visibilitySelector: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.lightGray,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16
  },
  visibilityText: {
    fontSize: 14,
    color: colors.primary,
    marginRight: 4
  },
  logoutButton: {
    marginBottom: 16,
    borderColor: colors.error
  },
  deleteButton: {
    marginBottom: 32,
    borderColor: colors.error
  },
  errorText: {
    fontSize: 16,
    color: colors.error,
    textAlign: "center",
    marginTop: 24,
    marginBottom: 16
  },
  loginButton: {
    alignSelf: "center",
    width: 200
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 24
  },
  appName: {
    fontSize: 20,
    fontWeight: "bold",
    color: colors.text,
    marginTop: 8
  }
})
