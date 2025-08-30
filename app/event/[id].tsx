import React, { useState } from "react"
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  Share,
  Alert,
  Platform,
  Linking,
  Modal,
  TextInput,
  StatusBar
} from "react-native"
import { ScreenWrapper } from "@/components/ScreenWrapper"
import { useLocalSearchParams, useRouter, Stack } from "expo-router"
import { CustomHeader } from "@/components/CustomHeader"
import { Button } from "@/components/Button"
import { Card } from "@/components/Card"
import { colors } from "@/constants/colors"
import { useUserStore } from "@/store/userStore"
import { useEventsStore } from "@/store/eventsStore"
import { formatDate } from "@/utils/helpers"
import {
  Calendar,
  MapPin,
  Gift,
  Share2,
  Edit,
  Trash,
  Users,
  Copy,
  Info,
  Link,
  Key,
  Lock,
  Check,
  X,
  Clock,
  ArrowLeft
} from "lucide-react-native"
import { triggerHaptic } from "@/utils/helpers"
import * as Clipboard from "expo-clipboard"
import { Input } from "@/components/Input"

export default function EventDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { user } = useUserStore()
  const { events, gifts, deleteEvent, updateEvent, isEventExpired, removeParticipation } =
    useEventsStore()

  const [showCode, setShowCode] = useState(false)
  const [showEditCodeModal, setShowEditCodeModal] = useState(false)
  const [newCode, setNewCode] = useState("")
  const [codeError, setCodeError] = useState("")
  const [requirePassword, setRequirePassword] = useState(false)
  const [password, setPassword] = useState("")
  const [passwordError, setPasswordError] = useState("")

  const event = events.find((e) => e.id === id)

  const eventGifts = gifts.filter((gift) => gift.eventId === id)

  const isHost = user && event && user.id === event.hostId
  const isExpired = event ? isEventExpired(event) : false
  
  // Check if user is participating in this event
  const isParticipating = user && eventGifts.some(gift => {
    return gift.claimedBy === user.id || 
           gift.claims?.some(c => c.userId === user.id) ||
           gift.contributions?.some(c => c.userId === user.id)
  })

  // Count claimed and purchased gifts, accounting for multiple claims
  let claimedCount = 0
  let purchasedCount = 0

  eventGifts.forEach((gift) => {
    if (gift.allowMultipleClaims && gift.claims) {
      claimedCount += gift.claims.length
      purchasedCount += gift.claims.filter((claim) => claim.purchased).length
    } else {
      if (gift.claimedBy) claimedCount++
      if (gift.purchased) purchasedCount++
    }
  })

  if (!event) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Event not found</Text>
        <Button
          title="Back"
          onPress={() => router.back()}
          variant="outline"
          style={styles.backButton}
          icon={<ArrowLeft size={18} color={colors.primary} />}
          textStyle={{ color: colors.primary }}
        />
      </View>
    )
  }

  // Generate web fallback link
  const getWebShareableLink = () => {
    return `https://giftregistry.app/event/${event.id}?code=${event.code}`
  }
  
  // Generate app link
  const getAppShareableLink = () => {
    return `giftregistry://event/${event.id}?code=${event.code}`
  }
  
  // --- OPEN IN APP OR FALLBACK TO WEB ---
  const openRegistryLink = async () => {
    const appLink = getAppShareableLink()
    const webLink = getWebShareableLink()
  
    try {
      const supported = await Linking.canOpenURL(appLink)
      if (supported) {
        await Linking.openURL(appLink) // ✅ open in app
      } else {
        Alert.alert(
          "App Not Installed",
          "Opening in browser instead..."
        )
        await Linking.openURL(webLink) // 🌐 fallback
      }
    } catch (error) {
      console.error("Error opening link:", error)
      Alert.alert("Error", "Could not open the registry link. Please try again.")
    }
  }
  
  // --- FIXED SHARE REGISTRY LINK ---
  const handleShare = async () => {
    triggerHaptic()
    const shareableLink = getWebShareableLink()
  
    try {
      await Share.share({
        message: `Join my gift registry for "${event.title}"!\n\nUse this code: ${event.code}`,
        url: shareableLink  // ✅ Makes it clickable
      })
    } catch (error) {
      console.error("Error sharing:", error)
      Alert.alert("Error", "Could not share the registry link. Please try again.")
    }
  }
  
  
  const handleCopyCode = async () => {
    triggerHaptic()
    try {
      await Clipboard.setStringAsync(event.code)
      Alert.alert("Code Copied", `Registry code ${event.code} copied to clipboard!`)
    } catch (error) {
      console.error("Error copying code:", error)
      Alert.alert("Error", "Could not copy the code. Please try again.")
    }
  }
  
  const handleCopyLink = async () => {
    triggerHaptic()
  
    // Always use the universal link (https://...)
    const shareableLink = getWebShareableLink()
  
    try {
      await Clipboard.setStringAsync(shareableLink)
      Alert.alert("Link Copied", `Registry link copied!\n\n${shareableLink}`)
    } catch (error) {
      console.error("Error copying link:", error)
      Alert.alert("Error", "Could not copy the link. Please try again.")
    }
  }
  
  

  const handleViewGifts = () => {
    router.push(`/event/${event.id}/gifts`)
  }

  const handleEditEvent = () => {
    router.push(`/event/${event.id}/edit`)
  }

  const handleDeleteEvent = () => {
    Alert.alert(
      "Delete Registry",
      "Are you sure you want to delete this registry? This action cannot be undone.",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Delete",
          onPress: () => {
            router.replace("/")
            setTimeout(() => deleteEvent(event.id), 50)
          },
          style: "destructive"
        }
      ]
    )
  }

  const openEditCodeModal = () => {
    if (!isHost) return
    setNewCode(event.code)
    setRequirePassword(!!event.passwordProtected)
    setPassword(event.password || "")
    setCodeError("")
    setPasswordError("")
    setShowEditCodeModal(true)
  }

  const validateCodeUpdate = () => {
    let isValid = true
    if (!newCode.trim()) {
      setCodeError("Registry code is required")
      isValid = false
    } else if (newCode.length < 4) {
      setCodeError("Code must be at least 4 characters")
      isValid = false
    } else if (!/^[A-Za-z0-9]+$/.test(newCode)) {
      setCodeError("Code can only contain letters and numbers")
      isValid = false
    } else if (newCode !== event.code) {
      const codeExists = events.some(
        (e) =>
          e.id !== event.id && e.code.toLowerCase() === newCode.toLowerCase()
      )
      if (codeExists) {
        setCodeError("This code is already in use. Please choose another.")
        isValid = false
      }
    }
    if (requirePassword && !password.trim()) {
      setPasswordError("Password is required when protection is enabled")
      isValid = false
    }
    return isValid
  }

  const handleUpdateCode = () => {
    if (!isHost || !event) return
    if (!validateCodeUpdate()) {
      return
    }
    const updatedEvent = {
      ...event,
      code: newCode.toUpperCase(),
      passwordProtected: requirePassword,
      password: requirePassword ? password : undefined
    }
    updateEvent(event.id, updatedEvent)
    setShowEditCodeModal(false)
    Alert.alert(
      "Registry Updated",
      "Your registry access settings have been updated successfully."
    )
    // Redirect to main event page after save
    router.replace(`/event/${event.id}`)
  }

  const handleExtendRegistry = () => {
    if (!isHost) return
    Alert.alert(
      "Extend Registry",
      "To keep your registry active beyond the 5-day free period, you need to upgrade to a paid plan.",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "View Plans",
          onPress: () => {
            router.push("/profile/subscription")
          }
        }
      ]
    )
  }

  const handleLeaveRegistry = () => {
    if (!user || !event) return
    Alert.alert(
      "Leave Registry",
      `Are you sure you want to leave "${event.title}"? This will remove all your claims and contributions.`,
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Leave",
          style: "destructive",
          onPress: async () => {
            try {
              await removeParticipation(event.id, user.id)
              router.replace("/(tabs)/")
            } catch (error) {
              console.error('Error leaving registry:', error)
              Alert.alert("Error", "Failed to leave registry. Please try again.")
            }
          }
        }
      ]
    )
  }

  return (
    <>
      <Stack.Screen
        options={{
          ...CustomHeader({ title: event.title, onBack: () => router.canGoBack() ? router.back() : router.replace('/') }),
          headerShown: true,
          headerRight: () =>
            isHost ? (
              <TouchableOpacity
                onPress={handleEditEvent}
                style={styles.headerButton}
              >
                <Edit size={20} color={colors.primary} />
              </TouchableOpacity>
            ) : null
        }}
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
      >

        {isHost && isExpired && (
          <View style={styles.expiredBanner}>
            <Clock size={20} color="white" />
            <Text style={styles.expiredText}>
              This registry has expired. Upgrade to keep it active.
            </Text>
            <Button
              title="Extend"
              onPress={handleExtendRegistry}
              size="small"
              style={styles.extendButton}
            />
          </View>
        )}

        {event.coverImageUrl ? (
          <Image
            source={{ uri: event.coverImageUrl }}
            style={styles.coverImage}
          />
        ) : (
          <View style={[styles.coverImage, styles.coverPlaceholder]}>
            <Text style={styles.coverPlaceholderText}>
              {event.title.charAt(0)}
            </Text>
          </View>
        )}

        <View style={styles.detailsContainer}>
          <Text style={styles.title}>{event.title}</Text>
          <Text style={styles.type}>{event.type}</Text>

          <View style={styles.infoRow}>
            <Calendar size={18} color={colors.textSecondary} />
            <Text style={styles.infoText}>{formatDate(event.date)}</Text>
          </View>

          {event.location && (
            <View style={styles.infoRow}>
              <MapPin size={18} color={colors.textSecondary} />
              <Text style={styles.infoText}>{event.location}</Text>
            </View>
          )}

          <Text style={styles.description}>{event.description}</Text>

          {isHost && (
            <Card style={styles.codeCard}>
              <View style={styles.codeHeader}>
                <Text style={styles.codeTitle}>Registry Sharing</Text>
                <TouchableOpacity
                  onPress={() => setShowCode(!showCode)}
                  style={styles.toggleButton}
                >
                  <Info size={16} color={colors.primary} />
                  <Text style={styles.toggleText}>
                    {showCode ? "Hide Info" : "Show Info"}
                  </Text>
                </TouchableOpacity>
              </View>

              {showCode && (
                <Text style={styles.codeInfo}>
                  Share this link or code with guests so they can join your
                  registry and view gift options.
                </Text>
              )}

              <View style={styles.sharingSection}>
                <Text style={styles.sharingLabel}>Registry Link:</Text>
                <View style={styles.linkContainer}>
                  <Text
                    style={styles.linkText}
                    numberOfLines={1}
                    ellipsizeMode="middle"
                  >
                    {getWebShareableLink()}
                  </Text>
                  <TouchableOpacity
                    onPress={handleCopyLink}
                    style={styles.copyButton}
                  >
                    <Copy size={18} color={colors.primary} />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.sharingSection}>
                <View style={styles.codeHeaderRow}>
                  <Text style={styles.sharingLabel}>Registry Code:</Text>
                  <TouchableOpacity
                    onPress={openEditCodeModal}
                    style={styles.editCodeButton}
                  >
                    <Edit size={14} color={colors.primary} />
                    <Text style={styles.editCodeText}>Edit</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.codeContainer}>
                  <View style={styles.codeWrapper}>
                    <Text style={styles.code}>{event.code}</Text>
                    {event.passwordProtected && (
                      <View style={styles.passwordProtectedBadge}>
                        <Lock size={12} color="white" />
                        <Text style={styles.passwordProtectedText}>
                          Password Protected
                        </Text>
                      </View>
                    )}
                  </View>
                  <TouchableOpacity
                    onPress={handleCopyCode}
                    style={styles.copyButton}
                  >
                    <Copy size={18} color={colors.primary} />
                  </TouchableOpacity>
                </View>
              </View>

              <Button
                title="Share Registry"
                onPress={handleShare}
                variant="outline"
                icon={<Share2 size={18} color={colors.primary} />}
                style={[
                  styles.shareButton,
                  {
                    elevation: 0
                  }
                ]}
              />
            </Card>
          )}

          <Card style={styles.statsCard}>
            <View style={styles.statItem}>
              <Gift size={24} color={colors.primary} />
              <Text style={styles.statValue}>{eventGifts.length}</Text>
              <Text style={styles.statLabel}>Total Gifts</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statItem}>
              <Users size={24} color={colors.secondary} />
              <Text style={styles.statValue}>{claimedCount}</Text>
              <Text style={styles.statLabel}>Claimed</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statItem}>
              <Gift size={24} color={colors.success} />
              <Text style={styles.statValue}>{purchasedCount}</Text>
              <Text style={styles.statLabel}>Purchased</Text>
            </View>
          </Card>

          <Button
            title="View Gift Registry"
            onPress={handleViewGifts}
            icon={<Gift size={18} color="white" />}
            style={styles.viewGiftsButton}
          />

          {isHost ? (
            <Button
              title="Delete Registry"
              onPress={handleDeleteEvent}
              variant="outline"
              icon={<Trash size={18} color={colors.error} />}
              style={[
                styles.deleteButton,
                {
                  elevation: 0
                }
              ]}
              textStyle={{ color: colors.error }}
            />
          ) : isParticipating ? (
            <Button
              title="Leave Registry"
              onPress={handleLeaveRegistry}
              variant="outline"
              icon={<X size={18} color={colors.error} />}
              style={[
                styles.deleteButton,
                {
                  elevation: 0
                }
              ]}
              textStyle={{ color: colors.error }}
            />
          ) : null}
        </View>
      </ScrollView>

      {/* Edit Registry Code Modal */}
      <Modal
        visible={showEditCodeModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowEditCodeModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Registry Access</Text>
              <TouchableOpacity
                onPress={() => setShowEditCodeModal(false)}
                style={styles.closeButton}
              >
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>
              Update your registry code and security settings
            </Text>

            <Input
              label="Registry Code"
              placeholder="Enter a unique code (e.g. WEDDING2025)"
              value={newCode}
              onChangeText={(text) => setNewCode(text.replace(/\s/g, ""))}
              error={codeError}
              leftIcon={<Key size={20} color={colors.textSecondary} />}
              autoCapitalize="characters"
              maxLength={12}
            />

            <View style={styles.passwordToggleContainer}>
              <View style={styles.passwordToggleTextContainer}>
                <Text style={styles.passwordToggleLabel}>
                  Password Protection
                </Text>
                <Text style={styles.passwordToggleDescription}>
                  Add an extra layer of security with a password
                </Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.toggleSwitch,
                  requirePassword && styles.toggleSwitchActive
                ]}
                onPress={() => setRequirePassword(!requirePassword)}
              >
                <View
                  style={[
                    styles.toggleSwitchThumb,
                    requirePassword && styles.toggleSwitchThumbActive
                  ]}
                />
              </TouchableOpacity>
            </View>

            {requirePassword && (
              <Input
                label="Registry Password"
                placeholder="Enter a password"
                value={password}
                onChangeText={setPassword}
                error={passwordError}
                leftIcon={<Lock size={20} color={colors.textSecondary} />}
                secureTextEntry
              />
            )}

            <Button
              title="Update Registry"
              onPress={handleUpdateCode}
              style={styles.modalButton}
              icon={<Check size={18} color="white" />}
            />
          </View>
        </View>
      </Modal>
    </>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background
  },
  contentContainer: {
    paddingBottom: 60,
    paddingTop: 0
  },
  expiredBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.error,
    padding: 12,
    paddingHorizontal: 16
  },
  expiredText: {
    flex: 1,
    color: "white",
    fontSize: 14,
    fontWeight: "500",
    marginLeft: 8,
    marginRight: 8
  },
  extendButton: {
    backgroundColor: "white",
    minWidth: 80
  },
  coverImage: {
    width: "100%",
    height: 200,
    resizeMode: "cover",
    marginTop: -10
  },
  coverPlaceholder: {
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center"
  },
  coverPlaceholderText: {
    fontSize: 64,
    fontWeight: "bold",
    color: "white"
  },
  detailsContainer: {
    padding: 20,
    marginTop: 0
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: colors.text,
    marginBottom: 8,
    textAlign: "center"
  },
  type: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: "500",
    textAlign: "center",
    marginBottom: 20
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.lightGray,
    padding: 12,
    borderRadius: 8,
    marginBottom: 8
  },
  infoText: {
    fontSize: 16,
    color: colors.text,
    marginLeft: 12,
    flex: 1
  },
  description: {
    fontSize: 16,
    color: colors.text,
    lineHeight: 24,
    backgroundColor: colors.lightGray,
    padding: 16,
    borderRadius: 8,
    marginTop: 8,
    marginBottom: 24
  },
  codeCard: {
    marginBottom: 24
  },
  codeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8
  },
  codeTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text
  },
  toggleButton: {
    flexDirection: "row",
    alignItems: "center"
  },
  toggleText: {
    fontSize: 14,
    color: colors.primary,
    marginLeft: 4
  },
  codeInfo: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16
  },
  sharingSection: {
    marginBottom: 16
  },
  sharingLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textSecondary,
    marginBottom: 4
  },
  codeHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4
  },
  editCodeButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 4
  },
  editCodeText: {
    fontSize: 14,
    color: colors.primary,
    marginLeft: 4
  },
  linkContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.lightGray,
    borderRadius: 8,
    padding: 12
  },
  linkText: {
    flex: 1,
    fontSize: 14,
    color: colors.text
  },
  codeContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.lightGray,
    borderRadius: 8,
    padding: 12
  },
  codeWrapper: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap"
  },
  code: {
    fontSize: 20,
    fontWeight: "bold",
    color: colors.text,
    letterSpacing: 2,
    marginRight: 8
  },
  passwordProtectedBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginTop: 4
  },
  passwordProtectedText: {
    color: "white",
    fontSize: 10,
    fontWeight: "bold",
    marginLeft: 4
  },
  copyButton: {
    padding: 4
  },
  shareButton: {
    width: "100%"
  },
  statsCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 24,
    padding: 16
  },
  statItem: {
    flex: 1,
    alignItems: "center"
  },
  statValue: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.text,
    marginVertical: 4
  },
  statLabel: {
    fontSize: 14,
    color: colors.textSecondary
  },
  statDivider: {
    width: 1,
    backgroundColor: colors.border,
    marginHorizontal: 8
  },
  viewGiftsButton: {
    marginBottom: 16
  },
  deleteButton: {
    borderColor: colors.error
  },
  headerButton: {
    padding: 8,
    marginRight:0
  },
  headerBackButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 8,
    marginLeft: -10,
  },
  headerBackText: {
    color: colors.primary,
    fontSize: 16,
    marginLeft: 8, // Add more space between arrow and back text
    fontWeight: "500"
  },
  errorText: {
    fontSize: 18,
    color: colors.error,
    textAlign: "center",
    marginTop: 24,
    marginBottom: 16
  },
  backButton: {
    alignSelf: "center",
    minWidth: 120
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end"
  },
  modalContent: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: "80%"
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: colors.text
  },
  closeButton: {
    padding: 4
  },
  modalSubtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    marginBottom: 24
  },
  passwordToggleContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16
  },
  passwordToggleTextContainer: {
    flex: 1
  },
  passwordToggleLabel: {
    fontSize: 16,
    fontWeight: "500",
    color: colors.text
  },
  passwordToggleDescription: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4
  },
  toggleSwitch: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.lightGray,
    padding: 2,
    justifyContent: "center"
  },
  toggleSwitchActive: {
    backgroundColor: colors.primaryLight
  },
  toggleSwitchThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.mediumGray
  },
  toggleSwitchThumbActive: {
    backgroundColor: colors.primary,
    alignSelf: "flex-end"
  },
  modalButton: {
    marginTop: 16,
    marginBottom: Platform.OS === "ios" ? 24 : 8
  }
})
