import React, { useState } from "react"
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
  Platform,
  Linking,
  Alert,
  Pressable
} from "react-native"
import { useRouter } from "expo-router"
import { Card } from "./Card"
import { colors } from "@/constants/colors"
import { Gift } from "@/types"
import { formatPrice, triggerHaptic } from "@/utils/helpers"
import {
  ExternalLink,
  Check,
  ShoppingBag,
  Users,
  DollarSign,
  UserX,
  Lock,
  MessageCircle,
  Star
} from "lucide-react-native"
import { useUserStore } from "@/store/userStore"
import { useEventsStore } from "@/store/eventsStore"

interface GiftCardProps {
  gift: Gift
  showActions?: boolean
}

export const GiftCard: React.FC<GiftCardProps> = ({ gift, showActions = true }) => {
  const router = useRouter()
  const { user, canUseMultipleClaims, canUseCollaborativeBuying } = useUserStore()
  const { claimGift, unclaimGift, getGiftCollaborators } = useEventsStore()

  const [isPressedButton, setIsPressedButton] = useState(false) // ✅ hook at top level

  const claims = gift.claims || []
  const totalClaims = claims.length
  const totalPurchased = claims.filter((claim) => claim.purchased).length

  const userClaim = user ? claims.find((claim) => claim.userId === user.id) : undefined
  const isClaimedByCurrentUser = !!userClaim || (user && gift.claimedBy === user.id)
  const isClaimedByOther =
    !gift.allowMultipleClaims &&
    ((gift.claimedBy && gift.claimedBy !== user?.id) || (claims.length > 0 && !userClaim))

  const totalContributions =
    gift.contributions?.reduce((sum, contribution) => sum + contribution.amount, 0) || 0
  const contributionPercentage = gift.price
    ? Math.min(100, (totalContributions / gift.price) * 100)
    : 0
  const hasUserContributed = user
    ? gift.contributions?.some((contribution) => contribution.userId === user.id)
    : false
  const hasAnonymousClaims = claims.some((claim) => claim.anonymous === true)
  const isMultipleClaimsFeature = gift.allowMultipleClaims === true
  const isCollaborativeBuyingFeature = gift.allowCollaborativeBuying === true
  const canUseMultipleClaimsFeature = canUseMultipleClaims()
  const canUseCollaborativeBuyingFeature = canUseCollaborativeBuying()
  const collaborators = getGiftCollaborators(gift.id)
  const hasMultipleCollaborators = collaborators.length > 1

  const handleClaim = async () => {
    if (!user) {
      router.push("/login")
      return
    }

    try {
      if (Platform.OS !== "web") triggerHaptic()
    } catch (error) {
      console.error("Error triggering haptic:", error)
    }

    if (isMultipleClaimsFeature && !canUseMultipleClaimsFeature && !isClaimedByCurrentUser) {
      Alert.alert(
        "Premium Feature",
        "Multiple claims is a premium feature. Would you like to upgrade?",
        [
          { text: "Not Now", style: "cancel" },
          { text: "View Plans", onPress: () => router.push("/profile/subscription") }
        ]
      )
      return
    }

    if (isClaimedByCurrentUser) {
      try {
        await unclaimGift(gift.id, user.id)
      } catch (error) {
        console.error('Unclaim error:', error)
        Alert.alert("Error", "Failed to unclaim gift. Please try again.")
      }
      return
    }

    if (!isClaimedByOther || gift.allowMultipleClaims) {
      if (gift.allowMultipleClaims || gift.allowCollaborativeBuying) {
        Alert.alert(
          "Join Collaboration",
          "Would you like other collaborators to contact you?",
          [
            {
              text: "No Contact",
              onPress: async () => {
                try {
                  await claimGift(gift.id, user.id, { allowContact: false })
                } catch (error) {
                  console.error('Claim error:', error)
                  Alert.alert("Error", "Failed to claim gift. Please try again.")
                }
              }
            },
            {
              text: "Allow Contact",
              onPress: async () => {
                try {
                  await claimGift(gift.id, user.id, {
                    allowContact: true,
                    contactMethod: user.preferredContactMethod
                  })
                } catch (error) {
                  console.error('Claim error:', error)
                  Alert.alert("Error", "Failed to claim gift. Please try again.")
                }
              }
            }
          ]
        )
      } else {
        try {
          await claimGift(gift.id, user.id)
        } catch (error) {
          console.error('Claim error:', error)
          Alert.alert("Error", "Failed to claim gift. Please try again.")
        }
      }
    }
  }

  const navigateToGiftDetails = () => {
    if (gift?.id) router.push(`/gift/${gift.id}`)
    else console.warn("Gift ID is missing!")
  }

  const openExternalLink = () => {
    if (gift.url) {
      Linking.openURL(gift.url).catch((err) => {
        console.error("Error opening link:", err)
        Alert.alert("Error", "Could not open the link.")
      })
    }
  }

  const handleContribute = () => {
    if (!user) {
      router.push("/login")
      return
    }

    if (!canUseCollaborativeBuyingFeature) {
      Alert.alert(
        "Premium Feature",
        "Collaborative buying is premium. Upgrade?",
        [
          { text: "Not Now", style: "cancel" },
          { text: "View Plans", onPress: () => router.push("/profile/subscription") }
        ]
      )
      return
    }

    navigateToGiftDetails()
  }

  const renderActionButton = (
    buttonStyle: any,
    textStyle: any,
    text: string,
    onPress: () => void,
    disabled: boolean = false,
    icon?: React.ReactNode
  ) => {
    if (Platform.OS === "android") {
      return (
        <Pressable
          style={({ pressed }) => [
            buttonStyle,
            pressed && !disabled ? styles.buttonPressed : null
          ]}
          onPress={onPress}
          android_ripple={{ color: "rgba(255, 255, 255, 0.2)" }}
          disabled={disabled}
        >
          {({ pressed }) => (
            <>
              {icon}
              <Text style={[textStyle, pressed && !disabled ? { color: "white" } : null]}>
                {text}
              </Text>
            </>
          )}
        </Pressable>
      )
    } else {
      return (
        <TouchableOpacity
          style={[buttonStyle, isPressedButton && !disabled ? styles.buttonPressed : null]}
          onPress={onPress}
          onPressIn={() => setIsPressedButton(true)}
          onPressOut={() => setIsPressedButton(false)}
          activeOpacity={0.7}
          disabled={disabled}
        >
          {icon}
          <Text style={[textStyle, isPressedButton && !disabled ? { color: "white" } : null]}>
            {text}
          </Text>
        </TouchableOpacity>
      )
    }
  }

  // --- The rest of your render remains the same ---
  return (
    <Card
      style={[styles.card, !!gift.purchased && !gift.allowMultipleClaims && styles.purchasedCard]}
    >
      <Pressable
        style={styles.cardContent}
        onPress={navigateToGiftDetails}
        disabled={!!gift.purchased && !gift.allowMultipleClaims}
      >
        <View style={styles.imageContainer}>
          {gift.imageUrl || gift.image ? (
            <Image 
              source={{ uri: (gift.imageUrl || gift.image)?.startsWith('http') ? (gift.imageUrl || gift.image) : `https://hynejcpugcdaolbyrwhy.supabase.co/storage/v1/object/public/giftregistry/${gift.imageUrl || gift.image}` }} 
              style={styles.image} 
              resizeMode="cover" 
              key={`${gift.id}-${gift.imageUrl || gift.image}-${Date.now()}`}
            />
          ) : (
            <View style={[styles.image, styles.placeholderImage]}>
              <ShoppingBag size={32} color={colors.mediumGray} />
            </View>
          )}
          
          {/* Status Badges */}
          <View style={styles.badgeContainer}>
            {gift.purchased && (
              <View style={styles.purchasedBadge}>
                <Check size={12} color="white" />
                <Text style={styles.badgeText}>Purchased</Text>
              </View>
            )}
            {isClaimedByCurrentUser && !gift.purchased && (
              <View style={styles.claimedBadge}>
                <Check size={12} color="white" />
                <Text style={styles.badgeText}>Claimed</Text>
              </View>
            )}
            {gift.allowMultipleClaims && totalClaims > 0 && (
              <View style={styles.multipleClaimsBadge}>
                <Users size={12} color="white" />
                <Text style={styles.badgeText}>{totalClaims}</Text>
              </View>
            )}
            {gift.allowCollaborativeBuying && totalContributions > 0 && (
              <View style={styles.contributionBadge}>
                <DollarSign size={12} color="white" />
                <Text style={styles.badgeText}>{Math.round(contributionPercentage)}%</Text>
              </View>
            )}
            {hasAnonymousClaims && (
              <View style={styles.anonymousBadge}>
                <UserX size={12} color="white" />
                <Text style={styles.badgeText}>Secret</Text>
              </View>
            )}
            {(gift.allowMultipleClaims || gift.allowCollaborativeBuying) && (
              <View style={styles.premiumBadge}>
                <Star size={12} color="white" />
                <Text style={styles.badgeText}>Premium</Text>
              </View>
            )}
          </View>
          
          {/* Priority Badge */}
          {gift.priority && gift.priority !== 'medium' && (
            <View style={styles.priorityBadge}>
              <Text style={styles.priorityText}>{gift.priority.toUpperCase()}</Text>
            </View>
          )}
        </View>

        <View style={styles.contentContainer}>
          <Text style={styles.title}>{gift.name}</Text>
          {gift.description && <Text style={styles.description}>{gift.description}</Text>}
          {gift.price && <Text style={styles.price}>{formatPrice(gift.price)}</Text>}

          {showActions && (!gift.purchased || gift.allowMultipleClaims) && (
            <View style={styles.actionsContainer}>
              {gift.url &&
                renderActionButton(
                  styles.linkButton,
                  styles.linkText,
                  "View",
                  openExternalLink,
                  false,
                  <ExternalLink size={16} color={colors.primary} />
                )}
              {gift.allowCollaborativeBuying
                ? renderActionButton(
                    [styles.contributeButton, hasUserContributed && styles.updateContributeButton],
                    styles.contributeText,
                    hasUserContributed ? "View Contributions" : "Contribute",
                    handleContribute
                  )
                : renderActionButton(
                    [
                      styles.claimButton,
                      isClaimedByCurrentUser && styles.unclaimButton,
                      isClaimedByOther && !gift.allowMultipleClaims && styles.disabledButton
                    ],
                    [styles.claimText, isClaimedByCurrentUser && styles.unclaimText],
                    isClaimedByCurrentUser
                      ? "Unclaim"
                      : isClaimedByOther && !gift.allowMultipleClaims
                      ? "Claimed"
                      : "Claim",
                    handleClaim,
                    (isClaimedByOther && !gift.allowMultipleClaims)
                  )}
            </View>
          )}
        </View>
      </Pressable>
    </Card>
  )
}

const styles = StyleSheet.create({
  card: { padding: 0, overflow: "hidden", marginBottom: 15, borderRadius: 10, borderWidth: 2, borderColor: colors.lightGray, backgroundColor: "#fff", flexDirection: "row" },
  purchasedCard: { opacity: 0.7 },
  cardContent: { flex: 1, flexDirection: "row", alignItems: "stretch", minHeight: Platform.OS === 'android' ? 120 : 140 },
  cardPressed: { backgroundColor: "rgba(0,0,0,0.02)" },
  imageContainer: { position: "relative", width: "45%", minWidth: 100, maxWidth: 220, height: Platform.OS === 'android' ? 120 : 140, borderRightWidth: 1, borderColor: colors.lightGray },
  image: { width: "100%", height: "100%", borderTopLeftRadius: 8, borderBottomLeftRadius: 8 },
  placeholderImage: { backgroundColor: colors.lightGray, justifyContent: "center", alignItems: "center", borderTopLeftRadius: 8, borderBottomLeftRadius: 8 },
  contentContainer: { flex: 1, paddingVertical: Platform.OS === 'android' ? 10 : 14, paddingHorizontal: 16, justifyContent: "space-between" },
  title: { fontSize: Platform.OS === 'android' ? 16 : 17, fontWeight: "bold", color: colors.text, marginBottom: 4 },
  description: { fontSize: Platform.OS === 'android' ? 12 : 13, color: colors.textSecondary, marginBottom: 8 },
  price: { fontSize: Platform.OS === 'android' ? 15 : 16, fontWeight: "700", color: colors.primary, marginBottom: 8 },
  actionsContainer: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", marginTop: 0 },
  claimButton: { backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, minWidth: 70, minHeight: 32, flexDirection: "row", alignItems: "center", justifyContent: "center" },
  claimText: { color: "#fff", fontSize: 14, fontWeight: "700", textAlign: "center" },
  unclaimButton: { backgroundColor: colors.lightGray },
  unclaimText: { color: colors.textSecondary },
  contributeButton: { backgroundColor: colors.accent, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6, flexDirection: "row", alignItems: "center", justifyContent: "center" },
  updateContributeButton: { backgroundColor: colors.secondary },
  linkButton: { flexDirection: "row", alignItems: "center", padding: 8, borderRadius: 4 },
  linkText: { fontSize: 14, color: colors.primary },
  buttonPressed: { backgroundColor: "white", opacity: 0.8, transform: [{ scale: 0.98 }] },
  contributeText: { color: "white", fontSize: 14, fontWeight: "600" },
  badgeContainer: { position: "absolute", top: 8, left: 8, flexDirection: "column", gap: 4 },
  purchasedBadge: { flexDirection: "row", alignItems: "center", backgroundColor: colors.success, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, gap: 2 },
  claimedBadge: { flexDirection: "row", alignItems: "center", backgroundColor: colors.primary, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, gap: 2 },
  multipleClaimsBadge: { flexDirection: "row", alignItems: "center", backgroundColor: colors.secondary, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, gap: 2 },
  contributionBadge: { flexDirection: "row", alignItems: "center", backgroundColor: colors.accent, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, gap: 2 },
  anonymousBadge: { flexDirection: "row", alignItems: "center", backgroundColor: colors.darkGray, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, gap: 2 },
  premiumBadge: { flexDirection: "row", alignItems: "center", backgroundColor: colors.premium, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, gap: 2 },
  badgeText: { color: "white", fontSize: 10, fontWeight: "600" },
  priorityBadge: { position: "absolute", top: 8, right: 8, backgroundColor: colors.error, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  priorityText: { color: "white", fontSize: 10, fontWeight: "700" }
})
