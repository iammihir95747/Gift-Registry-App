import React from "react"
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
  Platform
} from "react-native"
import { Stack, useRouter } from "expo-router"
import { Button } from "@/components/Button"
import { Card } from "@/components/Card"
import { colors } from "@/constants/colors"
import { useUserStore } from "@/store/userStore"
import { useSettingsStore } from "@/store/settingsStore"
import {
  Bell,
  Mail,
  Gift,
  Calendar,
  MessageSquare,
  Users,
  Info
} from "lucide-react-native"
import { triggerHaptic } from "@/utils/helpers"
import { CustomHeader } from "@/components/backButton"

export default function NotificationsScreen() {
  const router = useRouter()
  const { user } = useUserStore()
  const {
    notificationsEnabled,
    toggleNotifications,
    notificationSettings,
    updateNotificationSetting
  } = useSettingsStore()

  if (!user) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>
          You need to be logged in to access notification settings.
        </Text>
        <Button
          title="Go to Login"
          onPress={() => router.replace("/login")}
          style={styles.loginButton}
        />
      </View>
    )
  }

  const handleSaveSettings = () => {
    triggerHaptic()
    Alert.alert(
      "Settings Saved",
      "Your notification settings have been updated successfully.",
      [{ text: "OK" }]
    )
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: "Notification Settings",
          headerShown: true, // ✅ REQUIRED!
          headerRight: () => (
            // isHost ? (
            <TouchableOpacity
            // onPress={handleAddGift}
            // style={styles.headerButton}
            >
              {/* <PlusCircle size={20} color={colors.primary} /> */}
            </TouchableOpacity>
          )
        }}
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
      >
        <CustomHeader onPress={router.back} style={{ marginTop: 20 }} />

        <Card style={styles.infoCard}>
          <View style={styles.infoCardHeader}>
            <Bell size={24} color={colors.primary} />
            <Text style={styles.infoCardTitle}>Notification Preferences</Text>
          </View>
          <Text style={styles.infoCardText}>
            Control which notifications you receive and how they are delivered.
          </Text>
        </Card>

        <Card style={styles.settingsCard}>
          <View style={styles.settingHeader}>
            <View style={styles.settingTitleContainer}>
              <Bell size={24} color={colors.primary} />
              <Text style={styles.settingTitle}>Push Notifications</Text>
            </View>
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingTextContainer}>
              <Text style={styles.settingLabel}>Enable Push Notifications</Text>
              <Text style={styles.settingDescription}>
                Receive notifications on your device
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

          {!notificationsEnabled && (
            <View style={styles.warningBox}>
              <Info size={16} color={colors.warning} />
              <Text style={styles.warningText}>
                You will not receive any push notifications while this is turned
                off.
              </Text>
            </View>
          )}
        </Card>

        <Card
          style={[
            styles.settingsCard,
            !notificationsEnabled && styles.disabledCard
          ]}
        >
          <View style={styles.settingHeader}>
            <View style={styles.settingTitleContainer}>
              <Gift size={24} color={colors.secondary} />
              <Text style={styles.settingTitle}>Gift Notifications</Text>
            </View>
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingTextContainer}>
              <Text
                style={[
                  styles.settingLabel,
                  !notificationsEnabled && styles.disabledText
                ]}
              >
                Gift Claims
              </Text>
              <Text
                style={[
                  styles.settingDescription,
                  !notificationsEnabled && styles.disabledText
                ]}
              >
                When someone claims a gift from your registry
              </Text>
            </View>
            <Switch
              value={notificationSettings.giftClaims && notificationsEnabled}
              onValueChange={(value) =>
                updateNotificationSetting("giftClaims", value)
              }
              trackColor={{
                false: colors.lightGray,
                true: colors.primaryLight
              }}
              thumbColor={
                notificationSettings.giftClaims && notificationsEnabled
                  ? colors.primary
                  : colors.mediumGray
              }
              disabled={!notificationsEnabled}
            />
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingTextContainer}>
              <Text
                style={[
                  styles.settingLabel,
                  !notificationsEnabled && styles.disabledText
                ]}
              >
                New Invitations
              </Text>
              <Text
                style={[
                  styles.settingDescription,
                  !notificationsEnabled && styles.disabledText
                ]}
              >
                When you are invited to a registry
              </Text>
            </View>
            <Switch
              value={
                notificationSettings.newInvitations && notificationsEnabled
              }
              onValueChange={(value) =>
                updateNotificationSetting("newInvitations", value)
              }
              trackColor={{
                false: colors.lightGray,
                true: colors.primaryLight
              }}
              thumbColor={
                notificationSettings.newInvitations && notificationsEnabled
                  ? colors.primary
                  : colors.mediumGray
              }
              disabled={!notificationsEnabled}
            />
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingTextContainer}>
              <Text
                style={[
                  styles.settingLabel,
                  !notificationsEnabled && styles.disabledText
                ]}
              >
                Comments
              </Text>
              <Text
                style={[
                  styles.settingDescription,
                  !notificationsEnabled && styles.disabledText
                ]}
              >
                When someone comments on your registry or gifts
              </Text>
            </View>
            <Switch
              value={notificationSettings.comments && notificationsEnabled}
              onValueChange={(value) =>
                updateNotificationSetting("comments", value)
              }
              trackColor={{
                false: colors.lightGray,
                true: colors.primaryLight
              }}
              thumbColor={
                notificationSettings.comments && notificationsEnabled
                  ? colors.primary
                  : colors.mediumGray
              }
              disabled={!notificationsEnabled}
            />
          </View>
        </Card>

        <Card
          style={[
            styles.settingsCard,
            !notificationsEnabled && styles.disabledCard
          ]}
        >
          <View style={styles.settingHeader}>
            <View style={styles.settingTitleContainer}>
              <Calendar size={24} color={colors.warning} />
              <Text style={styles.settingTitle}>Event Notifications</Text>
            </View>
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingTextContainer}>
              <Text
                style={[
                  styles.settingLabel,
                  !notificationsEnabled && styles.disabledText
                ]}
              >
                Event Reminders
              </Text>
              <Text
                style={[
                  styles.settingDescription,
                  !notificationsEnabled && styles.disabledText
                ]}
              >
                Reminders about upcoming events
              </Text>
            </View>
            <Switch
              value={
                notificationSettings.eventReminders && notificationsEnabled
              }
              onValueChange={(value) =>
                updateNotificationSetting("eventReminders", value)
              }
              trackColor={{
                false: colors.lightGray,
                true: colors.primaryLight
              }}
              thumbColor={
                notificationSettings.eventReminders && notificationsEnabled
                  ? colors.primary
                  : colors.mediumGray
              }
              disabled={!notificationsEnabled}
            />
          </View>
        </Card>

        <Card style={styles.settingsCard}>
          <View style={styles.settingHeader}>
            <View style={styles.settingTitleContainer}>
              <Mail size={24} color={colors.error} />
              <Text style={styles.settingTitle}>Email Notifications</Text>
            </View>
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingTextContainer}>
              <Text style={styles.settingLabel}>Email Notifications</Text>
              <Text style={styles.settingDescription}>
                Receive notifications via email
              </Text>
            </View>
            <Switch
              value={notificationSettings.emailNotifications}
              onValueChange={(value) =>
                updateNotificationSetting("emailNotifications", value)
              }
              trackColor={{
                false: colors.lightGray,
                true: colors.primaryLight
              }}
              thumbColor={
                notificationSettings.emailNotifications
                  ? colors.primary
                  : colors.mediumGray
              }
            />
          </View>

          {notificationSettings.emailNotifications && (
            <View style={styles.infoBox}>
              <Info size={16} color={colors.textSecondary} />
              <Text style={styles.infoText}>
                Email notifications will be sent to: {user.email}
              </Text>
            </View>
          )}
        </Card>

        <Button
          title="Save Settings"
          onPress={handleSaveSettings}
          style={styles.saveButton}
        />
      </ScrollView>
    </>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 40
  },
  infoCard: {
    marginBottom: 16
  },
  infoCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8
  },
  infoCardTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: colors.text,
    marginLeft: 8
  },
  infoCardText: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20
  },
  settingsCard: {
    marginBottom: 16
  },
  disabledCard: {
    opacity: 0.7
  },
  settingHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16
  },
  settingTitleContainer: {
    flexDirection: "row",
    alignItems: "center"
  },
  settingTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    marginLeft: 8
  },
  settingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16
  },
  settingTextContainer: {
    flex: 1,
    marginRight: 16
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: "500",
    color: colors.text,
    marginBottom: 4
  },
  settingDescription: {
    fontSize: 14,
    color: colors.textSecondary
  },
  disabledText: {
    color: colors.mediumGray
  },
  warningBox: {
    backgroundColor: colors.warningLight,
    borderRadius: 8,
    padding: 12,
    flexDirection: "row",
    alignItems: "flex-start"
  },
  warningText: {
    fontSize: 14,
    color: colors.warning,
    marginLeft: 8,
    flex: 1
  },
  infoBox: {
    backgroundColor: colors.lightGray,
    borderRadius: 8,
    padding: 12,
    flexDirection: "row",
    alignItems: "flex-start"
  },
  infoText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginLeft: 8,
    flex: 1
  },
  saveButton: {
    marginBottom: 24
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
  }
})
