import React, { useState } from "react"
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
import {
  Shield,
  Eye,
  EyeOff,
  UserX,
  Bell,
  BellOff,
  Lock,
  Trash2,
  Info
} from "lucide-react-native"
import { triggerHaptic } from "@/utils/helpers"

export default function PrivacyScreen() {
  const router = useRouter()
  const { user, updateUser, toggleAnonymousMode } = useUserStore()

  const [showPrivacyInfo, setShowPrivacyInfo] = useState(false)
  const [showSecretSantaInfo, setShowSecretSantaInfo] = useState(false)

  if (!user) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>
          You need to be logged in to access privacy settings.
        </Text>
        <Button
          title="Go to Login"
          onPress={() => router.replace("/login")}
          style={styles.loginButton}
        />
      </View>
    )
  }

  const handleToggleAnonymousMode = () => {
    triggerHaptic()
    toggleAnonymousMode()

    Alert.alert(
      user.anonymousMode
        ? "Secret Santa Mode Disabled"
        : "Secret Santa Mode Enabled",
      user.anonymousMode
        ? "Your name will now be visible when you claim gifts or contribute to group gifts."
        : 'Your name will be hidden when you claim gifts or contribute to group gifts. You will appear as "Secret Santa".',
      [{ text: "OK" }]
    )
  }

  const handleSavePrivacySettings = () => {
    Alert.alert(
      "Settings Saved",
      "Your privacy settings have been updated successfully.",
      [{ text: "OK" }]
    )
  }

  return (
    <>
      <Stack.Screen options={{ title: "Privacy Settings" }} />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
      >
        <Card style={styles.infoCard}>
          <View style={styles.infoCardHeader}>
            <Shield size={24} color={colors.primary} />
            <Text style={styles.infoCardTitle}>Privacy Settings</Text>
          </View>
          <Text style={styles.infoCardText}>
            Control how your information is shared and displayed to others.
          </Text>
        </Card>

        <Card style={styles.settingsCard}>
          <TouchableOpacity
            style={styles.settingHeader}
            onPress={() => setShowSecretSantaInfo(!showSecretSantaInfo)}
          >
            <View style={styles.settingTitleContainer}>
              <UserX size={24} color={colors.primary} />
              <Text style={styles.settingTitle}>Secret Santa Mode</Text>
            </View>
            <Info size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          {showSecretSantaInfo && (
            <View style={styles.infoBox}>
              <Text style={styles.infoBoxText}>
                When enabled, your name will be hidden when you claim gifts or
                contribute to group gifts. You will appear as "Secret Santa" to
                other users.
              </Text>
            </View>
          )}

          <View style={styles.settingRow}>
            <View style={styles.settingTextContainer}>
              <Text style={styles.settingLabel}>
                Hide my identity when claiming gifts
              </Text>
              <Text style={styles.settingDescription}>
                Appear as "Secret Santa" instead of your name
              </Text>
            </View>
            <Switch
              value={user.anonymousMode || false}
              onValueChange={handleToggleAnonymousMode}
              trackColor={{
                false: colors.lightGray,
                true: colors.primaryLight
              }}
              thumbColor={
                user.anonymousMode ? colors.primary : colors.mediumGray
              }
            />
          </View>

          {user.anonymousMode && (
            <View style={styles.activeIndicator}>
              <UserX size={16} color={colors.primary} />
              <Text style={styles.activeIndicatorText}>
                Secret Santa Mode is active
              </Text>
            </View>
          )}
        </Card>

        <Card style={styles.settingsCard}>
          <View style={styles.settingHeader}>
            <View style={styles.settingTitleContainer}>
              <Eye size={24} color={colors.secondary} />
              <Text style={styles.settingTitle}>Profile Visibility</Text>
            </View>
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingTextContainer}>
              <Text style={styles.settingLabel}>
                Show my profile to other users
              </Text>
              <Text style={styles.settingDescription}>
                Allow others to see your profile information
              </Text>
            </View>
            <Switch
              value={user.profileVisible !== false}
              onValueChange={(value) => {
                updateUser({
                  ...user,
                  profileVisible: value
                })
              }}
              trackColor={{
                false: colors.lightGray,
                true: colors.primaryLight
              }}
              thumbColor={
                user.profileVisible !== false
                  ? colors.primary
                  : colors.mediumGray
              }
            />
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingTextContainer}>
              <Text style={styles.settingLabel}>
                Show my registries to others
              </Text>
              <Text style={styles.settingDescription}>
                Allow others to discover your public registries
              </Text>
            </View>
            <Switch
              value={user.registriesVisible !== false}
              onValueChange={(value) => {
                updateUser({
                  ...user,
                  registriesVisible: value
                })
              }}
              trackColor={{
                false: colors.lightGray,
                true: colors.primaryLight
              }}
              thumbColor={
                user.registriesVisible !== false
                  ? colors.primary
                  : colors.mediumGray
              }
            />
          </View>
        </Card>

        <Card style={styles.settingsCard}>
          <TouchableOpacity
            style={styles.settingHeader}
            onPress={() => setShowPrivacyInfo(!showPrivacyInfo)}
          >
            <View style={styles.settingTitleContainer}>
              <Bell size={24} color={colors.warning} />
              <Text style={styles.settingTitle}>Activity Privacy</Text>
            </View>
            <Info size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          {showPrivacyInfo && (
            <View style={styles.infoBox}>
              <Text style={styles.infoBoxText}>
                Control how your activity is shared with others. These settings
                work together with Secret Santa mode. When Secret Santa mode is
                enabled, your activities will be anonymous regardless of these
                settings.
              </Text>
            </View>
          )}

          <View style={styles.settingRow}>
            <View style={styles.settingTextContainer}>
              <Text style={styles.settingLabel}>
                Notify hosts when I claim gifts
              </Text>
              <Text style={styles.settingDescription}>
                Send notifications to registry owners
              </Text>
            </View>
            <Switch
              value={user.notifyOnClaim !== false}
              onValueChange={(value) => {
                updateUser({
                  ...user,
                  notifyOnClaim: value
                })
              }}
              trackColor={{
                false: colors.lightGray,
                true: colors.primaryLight
              }}
              thumbColor={
                user.notifyOnClaim !== false
                  ? colors.primary
                  : colors.mediumGray
              }
            />
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingTextContainer}>
              <Text style={styles.settingLabel}>Show my activity in feeds</Text>
              <Text style={styles.settingDescription}>
                Display your actions in activity feeds
              </Text>
            </View>
            <Switch
              value={user.showActivity !== false}
              onValueChange={(value) => {
                updateUser({
                  ...user,
                  showActivity: value
                })
              }}
              trackColor={{
                false: colors.lightGray,
                true: colors.primaryLight
              }}
              thumbColor={
                user.showActivity !== false ? colors.primary : colors.mediumGray
              }
            />
          </View>
        </Card>

        <Button
          title="Save Privacy Settings"
          onPress={handleSavePrivacySettings}
          style={styles.saveButton}
        />

        <Card style={styles.dangerCard}>
          <View style={styles.settingHeader}>
            <View style={styles.settingTitleContainer}>
              <Trash2 size={24} color={colors.error} />
              <Text style={[styles.settingTitle, { color: colors.error }]}>
                Data Management
              </Text>
            </View>
          </View>

          <Text style={styles.dangerText}>
            Permanently delete your account and all associated data. This action
            cannot be undone.
          </Text>

          <Button
            title="Delete My Account"
            onPress={() => {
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
                      // In a real app, this would make an API call to delete the account
                      router.replace("/")
                    },
                    style: "destructive"
                  }
                ]
              )
            }}
            variant="outline"
            style={[
              styles.deleteButton,
              {
                elevation: 0
              }
            ]}
            textStyle={{ color: colors.error }}
          />
        </Card>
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
  infoBox: {
    backgroundColor: colors.lightGray,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16
  },
  infoBoxText: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20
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
  activeIndicator: {
    backgroundColor: colors.primaryLight,
    borderRadius: 8,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center"
  },
  activeIndicatorText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.primary,
    marginLeft: 8
  },
  dangerCard: {
    marginBottom: 16,
    borderColor: colors.error,
    borderWidth: 1
  },
  dangerText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
    lineHeight: 20
  },
  deleteButton: {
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
  saveButton: {
    marginBottom: 24
  }
})
