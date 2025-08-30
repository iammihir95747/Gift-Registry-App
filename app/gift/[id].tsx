import React, { useState, useMemo } from "react";
import {
  StyleSheet,
  Text,
  View,                 
  ScrollView,
  Image,
  TouchableOpacity,
  Linking,
  Alert,
  Platform,
  TextInput,
  Modal,
  FlatList
} from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { colors } from "@/constants/colors";
import { useUserStore } from "@/store/userStore";
import { useEventsStore } from "@/store/eventsStore";
import { formatPrice, triggerHaptic } from "@/utils/helpers";
import {
  ExternalLink,
  Edit,
  Trash,
  Check,
  ShoppingBag,
  Tag,
  Info,
  Users,
  DollarSign,
  X,
  UserX,
  SlidersHorizontal,
  Clock,
  Lock,
  Crown,
  MessageCircle,
  Send,
  Phone,
  Mail,
  User
} from "lucide-react-native";
import { Input } from "@/components/Input";


// --- FULLY FIX: Remove references to undefined fetchGiftById, updateGiftInStore, refetchGifts. Use store actions and state for updates. Remove unnecessary refreshGiftData. Fix hooks/early return issues. ---

export default function GiftDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const {
    user,
    canUseSecretSanta,
    canUseMultipleClaims,
    canUseCollaborativeBuying,
    canReceiveDirectMessages,
    canShareContactInfo
  } = useUserStore();
  const {
    events,
    gifts,
    claimGift,
    unclaimGift,
    updateGift,
    deleteGift,
    markGiftAsPurchased,
    contributeToGift,
    sendMessage,
    shareContactInfo,
    requestContactInfo,
    getGiftMessages,
    getGiftCollaborators,
    refetchGifts // <-- If your store provides this, use it, else ignore
  } = useEventsStore();

  const [contributionAmount, setContributionAmount] = useState("");
  const [contributionMessage, setContributionMessage] = useState("");
  const [contributionError, setContributionError] = useState("");
  const [showContributionModal, setShowContributionModal] = useState(false);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [premiumFeatureType, setPremiumFeatureType] = useState<string>("");

  // Chat functionality
  const [showChatModal, setShowChatModal] = useState(false);
  const [chatMessage, setChatMessage] = useState("");
  const [showCollaboratorsModal, setShowCollaboratorsModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Use useMemo to always get the latest gift state from the store
  const gift = useMemo(
    () => gifts.find((g) => g.id === id),
    [gifts, id]
  );

  // Use useMemo for event as well
  const event = useMemo(
    () => gift ? events.find((e) => e.id === gift.eventId) : null,
    [events, gift]
  );
  const isHost = user && event && user.id === event.hostId;

  if (!gift || isDeleting) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>{isDeleting ? "Deleting gift..." : "Gift not found"}</Text>
        {!isDeleting && (
          <Button
            title="Go Back"
            onPress={() => router.back()}
            variant="outline"
            style={styles.backButton}
          />
        )}
      </View>
    );
  }

  // Always use the latest claims from the store
  const claims = gift.claims || [];
  const totalClaims = claims.length;
  const totalPurchased = claims.filter((claim) => claim.purchased).length;

  // Check if current user has claimed this gift
  const userClaim = user
    ? claims.find((claim) => claim.userId === user.id)
    : undefined;
  const isClaimedByCurrentUser =
    !!userClaim || (user && gift.claimedBy === user.id);

  // For single-claim gifts, check if someone else claimed it
  const isClaimedByOther =
    !gift.allowMultipleClaims &&
    ((gift.claimedBy && gift.claimedBy !== user?.id) ||
      (claims.length > 0 && !userClaim));

  // For collaborative buying
  const contributions = gift.contributions || [];
  const totalContributions = contributions.reduce(
    (sum, contribution) => sum + contribution.amount,
    0
  );
  const contributionPercentage = gift.price
    ? Math.min(100, (totalContributions / gift.price) * 100)
    : 0;
  const hasUserContributed = user
    ? contributions.some((contribution) => contribution.userId === user.id)
    : false;
  const userContribution = user
    ? contributions.find((contribution) => contribution.userId === user.id)
    : undefined;
  const remainingAmount = gift.price
    ? Math.max(0, gift.price - totalContributions)
    : 0;
  const isFullyFunded = gift.price ? totalContributions >= gift.price : false;

  // Check if premium features are being used
  const isMultipleClaimsFeature = gift.allowMultipleClaims === true;
  const isCollaborativeBuyingFeature = gift.allowCollaborativeBuying === true;

  // Communication features
  const messages = getGiftMessages(gift.id);
  const collaborators = getGiftCollaborators(gift.id);
  const hasMultipleCollaborators = collaborators.length > 1;
  const canUseChat =
    (gift.allowMultipleClaims || gift.allowCollaborativeBuying) &&
    hasMultipleCollaborators;

  const showPremiumFeatureModal = (featureType: string) => {
    setPremiumFeatureType(featureType);
    setShowPremiumModal(true);
  };

  // --- FIX: Remove refreshGiftData, just rely on store state. ---
  const handleClaim = async () => {
    if (!user) {
      router.push("/login");
      return;
    }

    try {
      if (Platform.OS !== "web") {
        triggerHaptic();
      }
    } catch (error) {
      console.error("Error triggering haptic:", error);
    }

    // Premium check
    if (
      isMultipleClaimsFeature &&
      !canUseMultipleClaims() &&
      !isClaimedByCurrentUser
    ) {
      showPremiumFeatureModal("multipleClaims");
      return;
    }

    // Handle unclaim and exit
    if (isClaimedByCurrentUser) {
      try {
        await unclaimGift(gift.id, user.id);
        // Optionally, refetch gifts if your store supports it
        if (typeof refetchGifts === "function") await refetchGifts();
      } catch (err) {
        console.error("Error unclaiming gift:", err);
        Alert.alert("Error", "Could not unclaim the gift. Please try again.");
      }
      return;
    }

    // Handle claiming
    if (!isClaimedByOther || gift.allowMultipleClaims) {
      if (gift.allowMultipleClaims || gift.allowCollaborativeBuying) {
        Alert.alert(
          "Join Collaboration",
          "Would you like other collaborators to be able to contact you about this gift?",
          [
            {
              text: "No Contact",
              onPress: async () => {
                try {
                  await claimGift(gift.id, user.id, { allowContact: false });
                  if (typeof refetchGifts === "function") await refetchGifts();
                } catch (err) {
                  console.error("Error claiming gift:", err);
                  Alert.alert("Error", "Could not claim the gift. Please try again.");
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
                  });
                  if (typeof refetchGifts === "function") await refetchGifts();
                } catch (err) {
                  console.error("Error claiming gift:", err);
                  Alert.alert("Error", "Could not claim the gift. Please try again.");
                }
              }
            }
          ]
        );
      } else {
        try {
          await claimGift(gift.id, user.id);
          if (typeof refetchGifts === "function") await refetchGifts();
        } catch (err) {
          console.error("Error claiming gift:", err);
          Alert.alert("Error", "Could not claim the gift. Please try again.");
        }
      }
    }
  };

  const handleMarkAsPurchased = () => {
    if (!isClaimedByCurrentUser && !gift.allowCollaborativeBuying) {
      Alert.alert(
        "Action Required",
        "You need to claim this gift before marking it as purchased."
      );
      return;
    }

    if (gift.allowCollaborativeBuying && !isFullyFunded) {
      Alert.alert(
        "Not Fully Funded",
        "This gift is not fully funded yet. It needs more contributions before it can be marked as purchased."
      );
      return;
    }

    Alert.alert(
      "Mark as Purchased",
      "Are you sure you want to mark this gift as purchased?",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Confirm",
          onPress: async () => {
            if (user) {
              try {
                await markGiftAsPurchased(gift.id, user.id);
                if (typeof refetchGifts === "function") await refetchGifts();
              } catch (err) {
                Alert.alert("Error", "Could not mark as purchased. Please try again.");
              }
            }
          }
        }
      ]
    );
  };

  const handleOpenLink = () => {
    const linkUrl = gift.url || gift.link;
    if (linkUrl) {
      Linking.openURL(linkUrl).catch((err) => {
        console.error("Error opening link:", err);
        Alert.alert("Error", "Could not open the link. Please try again later.");
      });
    }
  };

  const handleEditGift = () => {
    router.push(`/gift/${gift.id}/edit`);
  };

  const handleDeleteGift = () => {
    Alert.alert(
      "Delete Gift",
      "Are you sure you want to delete this gift? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              setIsDeleting(true);
              await deleteGift(gift.id);
              // Navigate back immediately after deletion
              router.replace(event ? `/event/${event.id}` : '/');
            } catch (err) {
              setIsDeleting(false);
              Alert.alert("Error", "Could not delete the gift. Please try again.");
            }
          }
        }
      ]
    );
  };

  const openContributionModal = () => {
    if (!user) {
      router.push("/login");
      return;
    }

    // Check if this is a premium feature and user doesn't have premium
    if (!canUseCollaborativeBuying()) {
      showPremiumFeatureModal("collaborativeBuying");
      return;
    }

    setContributionAmount(
      userContribution ? userContribution.amount.toString() : ""
    );
    setContributionMessage(userContribution?.message || "");
    setContributionError("");
    setShowContributionModal(true);
  };

  const handleContribute = async () => {
    if (!user || !gift) return;

    // Validate amount
    const amount = parseFloat(contributionAmount);
    if (isNaN(amount) || amount <= 0) {
      setContributionError("Please enter a valid amount greater than 0");
      return;
    }

    // If updating an existing contribution
    if (userContribution) {
      // Calculate the difference between new and old contribution
      const difference = amount - userContribution.amount;

      // Check if the new total would exceed the gift price
      if (totalContributions + difference > (gift.price || 0)) {
        setContributionError(
          `Your contribution would exceed the gift price. Maximum allowed: ${formatPrice(
            remainingAmount + userContribution.amount
          )}`
        );
        return;
      }
    } else {
      // For new contributions, check if it exceeds remaining amount
      if (amount > remainingAmount) {
        setContributionError(
          `Your contribution exceeds the remaining amount needed. Maximum allowed: ${formatPrice(
            remainingAmount
          )}`
        );
        return;
      }
    }

    // Show communication preferences dialog
    Alert.alert(
      "Contribution Preferences",
      "Would you like other collaborators to be able to contact you about this gift?",
      [
        {
          text: "No Contact",
          onPress: async () => {
            try {
              await contributeToGift(gift.id, user.id, amount, contributionMessage, {
                allowContact: false
              });
              setShowContributionModal(false);
              if (typeof refetchGifts === "function") await refetchGifts();
              Alert.alert(
                "Contribution Successful",
                `You've contributed ${formatPrice(
                  amount
                )} to this gift. Thank you!`
              );
            } catch (err) {
              setContributionError("Could not contribute. Please try again.");
            }
          }
        },
        {
          text: "Allow Contact",
          onPress: async () => {
            try {
              await contributeToGift(gift.id, user.id, amount, contributionMessage, {
                allowContact: true,
                contactMethod: user.preferredContactMethod
              });
              setShowContributionModal(false);
              if (typeof refetchGifts === "function") await refetchGifts();
              Alert.alert(
                "Contribution Successful",
                `You've contributed ${formatPrice(
                  amount
                )} to this gift. Thank you!`
              );
            } catch (err) {
              setContributionError("Could not contribute. Please try again.");
            }
          }
        }
      ]
    );
  };

  const handleSendMessage = () => {
    if (!user || !chatMessage.trim()) return;

    const isAnonymous = user.anonymousMode && canUseSecretSanta();
    sendMessage(gift.id, user.id, chatMessage.trim(), isAnonymous);
    setChatMessage("");
  };

  const handleRequestContact = (collaboratorUserId: string) => {
    if (!user) return;

    if (Platform.OS === "web") {
      const message = prompt(
        "Send a message with your contact request:",
        "Hi! I would like to coordinate about this gift. Could you share your contact information?"
      );
      if (message) {
        requestContactInfo(user.id, collaboratorUserId, gift.id, message);
        Alert.alert("Request Sent", "Your contact request has been sent.");
      }
    } else {
      Alert.prompt(
        "Request Contact Information",
        "Send a message with your contact request:",
        [
          {
            text: "Cancel",
            style: "cancel"
          },
          {
            text: "Send Request",
            onPress: (message) => {
              if (message) {
                requestContactInfo(
                  user.id,
                  collaboratorUserId,
                  gift.id,
                  message
                );
                Alert.alert(
                  "Request Sent",
                  "Your contact request has been sent."
                );
              }
            }
          }
        ],
        "plain-text",
        "Hi! I would like to coordinate about this gift. Could you share your contact information?"
      );
    }
  };

  const handleShareContact = () => {
    if (!user || !canShareContactInfo()) return;

    const contactOptions: any[] = [];

    if (user.email) {
      contactOptions.push({
        text: "Share Email",
        onPress: () => {
          const collaboratorIds = collaborators
            .map((c) => c.userId)
            .filter((id) => id !== user.id);
          shareContactInfo(
            gift.id,
            user.id,
            "email",
            user.email,
            collaboratorIds
          );
          Alert.alert(
            "Contact Shared",
            "Your email has been shared with collaborators."
          );
        }
      });
    }

    if (user.phoneNumber) {
      contactOptions.push({
        text: "Share Phone",
        onPress: () => {
          const collaboratorIds = collaborators
            .map((c) => c.userId)
            .filter((id) => id !== user.id);
          shareContactInfo(
            gift.id,
            user.id,
            "phone",
            user.phoneNumber!,
            collaboratorIds
          );
          Alert.alert(
            "Contact Shared",
            "Your phone number has been shared with collaborators."
          );
        }
      });
    }

    contactOptions.push({ text: "Cancel", style: "cancel" as const });

    Alert.alert(
      "Share Contact Information",
      "Choose what to share:",
      contactOptions
    );
  };

  // Helper function to display user name based on anonymous mode
  const displayUserName = (userId: string, anonymous: boolean = false) => {
    if (userId === user?.id) {
      return "You";
    }

    if (anonymous) {
      return "Secret Santa";
    }

    return "Someone";
  };

  const renderMessage = ({ item }: { item: any }) => {
    const isOwnMessage = item.userId === user?.id;
    const isSystemMessage = item.userId === "system";

    return (
      <View
        style={[
          styles.messageContainer,
          isOwnMessage && styles.ownMessage,
          isSystemMessage && styles.systemMessage
        ]}
      >
        {!isSystemMessage && !isOwnMessage && (
          <Text style={styles.messageSender}>
            {displayUserName(item.userId, item.anonymous)}
          </Text>
        )}
        <Text
          style={[
            styles.messageText,
            isOwnMessage && styles.ownMessageText,
            isSystemMessage && styles.systemMessageText
          ]}
        >
          {item.message}
        </Text>
        <Text
          style={[styles.messageTime, isOwnMessage && styles.ownMessageTime]}
        >
          {new Date(item.createdAt).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
          })}
        </Text>

        {item.messageType === "contact_share" && item.contactInfo && (
          <View style={styles.contactInfoContainer}>
            <Text style={styles.contactInfoText}>
              {item.contactInfo.method === "email" ? "Email" : "Phone"}:{" "}
              {item.contactInfo.value}
            </Text>
          </View>
        )}
      </View>
    );
  };

  const renderCollaborator = ({ item }: { item: any }) => {
    const isCurrentUser = item.userId === user?.id;
    const canContact = item.allowContact && !isCurrentUser;

    return (
      <View style={styles.collaboratorItem}>
        <View style={styles.collaboratorInfo}>
          <User size={20} color={colors.primary} />
          <View style={styles.collaboratorDetails}>
            <Text style={styles.collaboratorName}>
              {displayUserName(item.userId, item.anonymous)}
            </Text>
            <Text style={styles.collaboratorRole}>
              {item.role === "contributor"
                ? `Contributed ${formatPrice(item.contribution || 0)}`
                : item.role === "claimer"
                ? "Claimed gift"
                : item.role === "contributor_claimer"
                ? `Claimed & contributed ${formatPrice(item.contribution || 0)}`
                : "Organizer"}
            </Text>
            {item.purchased && (
              <Text style={styles.collaboratorStatus}>✓ Purchased</Text>
            )}
          </View>
        </View>

        {canContact && (
          <TouchableOpacity
            style={styles.contactButton}
            onPress={() => handleRequestContact(item.userId)}
          >
            <MessageCircle size={16} color={colors.primary} />
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: gift.name,
          headerShown: true,
          headerRight: () =>
            isHost ? (
              <TouchableOpacity
                onPress={handleEditGift}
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
          <View style={styles.imageContainer}>
            {gift.imageUrl || gift.image ? (
              <Image
                source={{ uri: gift.imageUrl || gift.image }}
                style={styles.image}
                resizeMode="cover"
                key={`gift-image-${gift.id}-${gift.updatedAt || Date.now()}`}
              />
            ) : (
              <View style={[styles.image, styles.imagePlaceholder]}>
                <ShoppingBag size={64} color={colors.mediumGray} />
              </View>
            )}

            <View
              style={[
                styles.priorityBadge,
                gift.priority === "high" && styles.highPriorityBadge,
                gift.priority === "medium" && styles.mediumPriorityBadge,
                gift.priority === "low" && styles.lowPriorityBadge
              ]}
            >
              <Text style={styles.priorityText}>
                {gift.priority.charAt(0).toUpperCase() + gift.priority.slice(1)}{" "}
                Priority
              </Text>
            </View>
          </View>

          <View style={styles.detailsContainer}>
            <Text style={styles.title}>{gift.name}</Text>

            {gift.price !== undefined && gift.price > 0 && (
              <View style={styles.priceCard}>
                <Text style={styles.priceLabel}>Price</Text>
                <View style={styles.priceContainer}>
                  <Tag size={20} color={colors.primary} />
                  <Text style={styles.price}>{formatPrice(gift.price)}</Text>
                </View>
              </View>
            )}

            {gift.description && (
              <View style={styles.descriptionContainer}>
                <Text style={styles.descriptionLabel}>Description</Text>
                <Text style={styles.description}>{gift.description}</Text>
              </View>
            )}

            {/* Communication Section */}
            {canUseChat && (
              <Card style={styles.communicationCard}>
                <View style={styles.communicationHeader}>
                  <MessageCircle size={20} color={colors.secondary} />
                  <Text style={styles.communicationTitle}>
                    Collaboration Chat
                  </Text>
                  <TouchableOpacity
                    style={styles.chatButton}
                    onPress={() => setShowChatModal(true)}
                  >
                    <Text style={styles.chatButtonText}>Open Chat</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.collaboratorsButton}
                  onPress={() => setShowCollaboratorsModal(true)}
                >
                  <Users size={16} color={colors.primary} />
                  <Text style={styles.collaboratorsButtonText}>
                    View Collaborators ({collaborators.length})
                  </Text>
                </TouchableOpacity>

                {canShareContactInfo() && (
                  <TouchableOpacity
                    style={styles.shareContactButton}
                    onPress={handleShareContact}
                  >
                    <Text style={styles.shareContactText}>
                      Share Contact Info
                    </Text>
                  </TouchableOpacity>
                )}
              </Card>
            )}

            {gift.allowCollaborativeBuying && (
              <Card style={styles.collaborativeCard}>
                <View style={styles.featureHeaderContainer}>
                  <View style={styles.collaborativeHeader}>
                    <DollarSign size={20} color={colors.secondary} />
                    <Text style={styles.collaborativeTitle}>Group Gift</Text>
                  </View>

                  {!canUseCollaborativeBuying() && (
                    <View style={styles.premiumFeatureBadge}>
                      <Crown size={14} color="white" />
                      <Text style={styles.premiumFeatureText}>
                        Premium/Joiner
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.progressContainer}>
                  <View style={styles.progressBar}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${contributionPercentage}%` },
                        isFullyFunded ? styles.progressFillComplete : undefined
                      ]}
                    />
                  </View>
                  <Text style={styles.progressText}>
                    {formatPrice(totalContributions)} of{" "}
                    {formatPrice(gift.price || 0)} (
                    {Math.round(contributionPercentage)}%)
                  </Text>
                </View>

                {isFullyFunded ? (
                  <View style={styles.fundedBadge}>
                    <Check size={16} color="white" />
                    <Text style={styles.fundedText}>Fully Funded!</Text>
                  </View>
                ) : (
                  <Text style={styles.remainingText}>
                    {formatPrice(remainingAmount)} still needed
                  </Text>
                )}

                {contributions.length > 0 && (
                  <View style={styles.contributionsContainer}>
                    <Text style={styles.contributionsTitle}>Contributors:</Text>
                    {contributions.map((contribution, index) => (
                      <View key={index} style={styles.contributionItem}>
                        <Text style={styles.contributorName}>
                          {contribution.anonymous === true
                            ? "Secret Santa"
                            : contribution.userId === user?.id
                            ? "You"
                            : "Anonymous"}
                        </Text>
                        <Text style={styles.contributionAmount}>
                          {formatPrice(contribution.amount)}
                        </Text>
                        {contribution.message && (
                          <Text style={styles.contributionMessage}>
                            "{contribution.message}"
                          </Text>
                        )}
                      </View>
                    ))}
                  </View>
                )}

                {!gift.purchased && (
                  <Button
                    title={
                      hasUserContributed ? "Update Contribution" : "Contribute"
                    }
                    onPress={openContributionModal}
                    variant="primary"
                    style={[
                      styles.contributeButton,
                      hasUserContributed && styles.updateContributeButton,
                      !canUseCollaborativeBuying() && styles.premiumButton
                    ]}
                    icon={
                      !canUseCollaborativeBuying() ? (
                        <Lock size={16} color="white" />
                      ) : undefined
                    }
                  />
                )}
              </Card>
            )}

            {gift.allowMultipleClaims && (
              <View style={styles.multiClaimContainer}>
                <View style={styles.featureHeaderContainer}>
                  <View style={styles.multiClaimHeader}>
                    <Users size={20} color={colors.secondary} />
                    <Text style={styles.multiClaimTitle}>
                      Multiple Claims Allowed
                    </Text>
                  </View>

                  {!canUseMultipleClaims() && (
                    <View style={styles.premiumFeatureBadge}>
                      <Crown size={14} color="white" />
                      <Text style={styles.premiumFeatureText}>
                        Premium/Joiner
                      </Text>
                    </View>
                  )}
                </View>

                {gift.maxClaims != null && (
                  <Text style={styles.multiClaimInfo}>
                    Maximum {gift.maxClaims} claims allowed ({totalClaims}{" "}
                    claimed so far)
                  </Text>
                )}

                {totalClaims > 0 && (
                  <View style={styles.claimsContainer}>
                    <Text style={styles.claimsTitle}>Current Claims:</Text>
                    {claims.map((claim, index) => (
                      <View key={index} style={styles.claimItem}>
                        <View style={styles.claimDot} />
                        <Text style={styles.claimText}>
                          {claim.anonymous === true
                            ? "Secret Santa"
                            : displayUserName(claim.userId)}
                          {claim.purchased
                            ? " (Purchased)"
                            : " (Not purchased yet)"}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}

            {!!gift.purchased &&
            !gift.allowMultipleClaims &&
            !gift.allowCollaborativeBuying ? (
              <View style={styles.purchasedContainer}>
                <View style={styles.purchasedBadge}>
                  <Check size={18} color="white" />
                  <Text style={styles.purchasedText}>Purchased</Text>
                </View>
                <Text style={styles.purchasedInfo}>
                  This gift has already been purchased.
                </Text>
              </View>
            ) : !!gift.purchased && gift.allowCollaborativeBuying ? (
              <View style={styles.purchasedContainer}>
                <View style={styles.purchasedBadge}>
                  <Check size={18} color="white" />
                  <Text style={styles.purchasedText}>Purchased</Text>
                </View>
                <Text style={styles.purchasedInfo}>
                  This group gift has been purchased. Thank you to all
                  contributors!
                </Text>
              </View>
            ) : (
              <View style={styles.actionsContainer}>
                {(gift.url || gift.link) && (
                  <Button
                    title="View Product"
                    onPress={handleOpenLink}
                    variant="outline"
                    icon={<ExternalLink size={18} color={colors.primary} />}
                    style={styles.linkButton}
                  />
                )}

                {!gift.allowCollaborativeBuying && (
                  <Button
                    title={
                      isClaimedByCurrentUser
                        ? "Unclaim Gift"
                        : isClaimedByOther && !gift.allowMultipleClaims
                        ? "Already Claimed"
                        : gift.maxClaims != null &&
                          totalClaims >= gift.maxClaims &&
                          !isClaimedByCurrentUser
                        ? "Max Claims Reached"
                        : "Claim Gift"
                    }
                    onPress={handleClaim}
                    variant={isClaimedByCurrentUser ? "outline" : "primary"}
                    disabled={
                      (isClaimedByOther && !gift.allowMultipleClaims) ||
                      (gift.maxClaims != null &&
                        totalClaims >= gift.maxClaims &&
                        !isClaimedByCurrentUser)
                    }
                    style={[
                      styles.claimButton,
                      isClaimedByOther &&
                        !gift.allowMultipleClaims &&
                        styles.disabledButton,
                      gift.maxClaims != null &&
                        totalClaims >= gift.maxClaims &&
                        !isClaimedByCurrentUser &&
                        styles.disabledButton,
                      isMultipleClaimsFeature &&
                        !canUseMultipleClaims() &&
                        !isClaimedByCurrentUser &&
                        styles.premiumButton
                    ]}
                    icon={
                      isMultipleClaimsFeature &&
                      !canUseMultipleClaims() &&
                      !isClaimedByCurrentUser ? (
                        <Lock size={16} color="white" />
                      ) : undefined
                    }
                  />
                )}
              </View>
            )}

            {((isClaimedByCurrentUser &&
              (!gift.purchased || gift.allowMultipleClaims)) ||
              (gift.allowCollaborativeBuying &&
                isFullyFunded &&
                !gift.purchased)) && (
              <Button
                title="Mark as Purchased"
                onPress={handleMarkAsPurchased}
                variant="primary"
                icon={<Check size={18} color="white" />}
                style={styles.purchaseButton}
              />
            )}

            {isHost && (
              <Button
                title="Delete Gift"
                onPress={handleDeleteGift}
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
            )}

            {event && (
              <View style={styles.eventInfoContainer}>
                <Text style={styles.eventInfoTitle}>From Registry:</Text>
                <TouchableOpacity
                  onPress={() => router.push(`/event/${event.id}`)}
                  style={styles.eventInfoLink}
                >
                  <Text style={styles.eventInfoText}>{event.title}</Text>
                  <Info size={16} color={colors.primary} />
                </TouchableOpacity>
              </View>
            )}
          </View>
      </ScrollView>
      {/* Chat Modal */}
      <Modal
        visible={showChatModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowChatModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.chatModalContent}>
            <View style={styles.chatModalHeader}>
              <Text style={styles.chatModalTitle}>Collaboration Chat</Text>
              <TouchableOpacity
                onPress={() => setShowChatModal(false)}
                style={styles.closeButton}
              >
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <FlatList
              data={messages}
              renderItem={renderMessage}
              keyExtractor={(item) => item.id}
              style={styles.messagesList}
              contentContainerStyle={styles.messagesContainer}
            />

            <View style={styles.chatInputContainer}>
              <TextInput
                style={styles.chatInput}
                value={chatMessage}
                onChangeText={setChatMessage}
                placeholder="Type a message..."
                multiline
                maxLength={500}
              />
              <TouchableOpacity
                style={[
                  styles.sendButton,
                  !chatMessage.trim() && styles.sendButtonDisabled
                ]}
                onPress={handleSendMessage}
                disabled={!chatMessage.trim()}
              >
                <Send
                  size={20}
                  color={
                    chatMessage.trim() ? colors.primary : colors.mediumGray
                  }
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Collaborators Modal */}
      <Modal
        visible={showCollaboratorsModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowCollaboratorsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.collaboratorsModalContent}>
            <View style={styles.collaboratorsModalHeader}>
              <Text style={styles.collaboratorsModalTitle}>Collaborators</Text>
              <TouchableOpacity
                onPress={() => setShowCollaboratorsModal(false)}
                style={styles.closeButton}
              >
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <FlatList
              data={collaborators}
              renderItem={renderCollaborator}
              keyExtractor={(item) => item.userId}
              style={styles.collaboratorsList}
            />
          </View>
        </View>
      </Modal>

      {/* Contribution Modal */}
      <Modal
        visible={showContributionModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowContributionModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {hasUserContributed
                  ? "Update Your Contribution"
                  : "Contribute to This Gift"}
              </Text>
              <TouchableOpacity
                onPress={() => setShowContributionModal(false)}
                style={styles.closeButton}
              >
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>
              {gift.name} - {formatPrice(gift.price || 0)}
            </Text>

            <Text style={styles.modalInfo}>
              {hasUserContributed
                ? `You've already contributed ${formatPrice(
                    userContribution?.amount || 0
                  )}. You can update your contribution below.`
                : `This gift needs ${formatPrice(
                    remainingAmount
                  )} more to be fully funded.`}
            </Text>

            <Input
              label="Your Contribution Amount"
              placeholder="0.00"
              value={contributionAmount}
              onChangeText={setContributionAmount}
              keyboardType="decimal-pad"
              error={contributionError}
              leftIcon={<DollarSign size={20} color={colors.textSecondary} />}
            />

            <Input
              label="Add a Message (Optional)"
              placeholder="Write a short message..."
              value={contributionMessage}
              onChangeText={setContributionMessage}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              style={styles.messageInput}
            />

            {!!user?.anonymousMode && canUseSecretSanta() && (
              <View style={styles.anonymousContainer}>
                <UserX size={20} color={colors.primary} />
                <Text style={styles.anonymousText}>
                  You're in Secret Santa mode. Your contribution will be
                  anonymous.
                </Text>
              </View>
            )}

            <Button
              title={hasUserContributed ? "Update Contribution" : "Contribute"}
              onPress={handleContribute}
              style={styles.modalButton}
            />
          </View>
        </View>
      </Modal>

      {/* Premium Feature Modal */}
      <Modal
        visible={showPremiumModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPremiumModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.premiumModalContent}>
            <View style={styles.premiumModalHeader}>
              <Crown size={32} color={colors.premium} />
              <Text style={styles.premiumModalTitle}>Premium Feature</Text>
              <TouchableOpacity
                onPress={() => setShowPremiumModal(false)}
                style={styles.closeButton}
              >
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.premiumModalDescription}>
              {premiumFeatureType === "multipleClaims"
                ? "Multiple claims is a premium feature that allows multiple people to claim the same gift."
                : premiumFeatureType === "collaborativeBuying"
                ? "Group gifts is a premium feature that allows multiple people to contribute money towards a single gift."
                : "This is a premium feature."}
            </Text>

            <Text style={styles.premiumModalDescription}>
              You can upgrade to either the Joiner plan ($3.99/month) for
              premium claiming features, or the Premium plan ($6.99/month) for
              all features including unlimited registry creation.
            </Text>

            <Text style={styles.premiumModalBenefits}>Available plans:</Text>

            <View style={styles.premiumFeaturesList}>
              <View style={styles.premiumPlanItem}>
                <Text style={styles.premiumPlanTitle}>
                  Joiner Plan - $3.99/month
                </Text>
                <Text style={styles.premiumPlanDescription}>
                  All premium features for joining and claiming gifts, but with
                  the same registry creation limits as the Free plan.
                </Text>
              </View>

              <View style={styles.premiumPlanItem}>
                <Text style={styles.premiumPlanTitle}>
                  Premium Plan - $6.99/month
                </Text>
                <Text style={styles.premiumPlanDescription}>
                  All premium features plus unlimited registry creation and
                  duration.
                </Text>
              </View>
            </View>

            <View style={styles.premiumModalActions}>
              <Button
                title="Not Now"
                onPress={() => setShowPremiumModal(false)}
                variant="outline"
                style={styles.premiumModalCancelButton}
              />
              <Button
                title="View Plans"
                onPress={() => {
                  setShowPremiumModal(false);
                  router.push("/profile/subscription");
                }}
                style={styles.premiumModalUpgradeButton}
              />
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background
  },
  contentContainer: {
    paddingBottom: Platform.OS === 'android' ? 140 : 40
  },
  imageContainer: {
    position: "relative"
  },
  image: {
    width: "100%",
    height: Platform.OS === 'android' ? 250 : 300
  },
  imagePlaceholder: {
    backgroundColor: colors.lightGray,
    justifyContent: "center",
    alignItems: "center"
  },
  priorityBadge: {
    position: "absolute",
    top: 16,
    right: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: colors.mediumGray
  },
  highPriorityBadge: {
    backgroundColor: colors.error
  },
  mediumPriorityBadge: {
    backgroundColor: colors.warning
  },
  lowPriorityBadge: {
    backgroundColor: colors.success
  },
  priorityText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 12
  },
  detailsContainer: {
    padding: 16
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.text,
    marginBottom: 8
  },
  priceCard: {
    backgroundColor: colors.lightGray,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16
  },
  priceLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.primary,
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5
  },
  priceContainer: {
    flexDirection: "row",
    alignItems: "center"
  },
  price: {
    fontSize: 20,
    fontWeight: "600",
    color: colors.primary,
    marginLeft: 8
  },
  descriptionContainer: {
    backgroundColor: colors.lightGray,
    borderRadius: 12,
    padding: 16,
    marginBottom: 24
  },
  descriptionLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.primary,
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5
  },
  description: {
    fontSize: 16,
    color: colors.text,
    lineHeight: 24
  },
  // Communication styles
  communicationCard: {
    marginBottom: 24,
    backgroundColor: colors.lightGray
  },
  communicationHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12
  },
  communicationTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    flex: 1,
    marginLeft: 8
  },
  chatButton: {
    backgroundColor: colors.secondary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6
  },
  chatButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "500"
  },
  collaboratorsButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 8,
    backgroundColor: colors.background,
    borderRadius: 6,
    marginBottom: 8
  },
  collaboratorsButtonText: {
    color: colors.primary,
    fontSize: 14,
    marginLeft: 6
  },
  shareContactButton: {
    padding: 8,
    backgroundColor: colors.primary,
    borderRadius: 6,
    alignItems: "center"
  },
  shareContactText: {
    color: "white",
    fontSize: 14,
    fontWeight: "500"
  },
  featureHeaderContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12
  },
  collaborativeCard: {
    marginBottom: 24
  },
  collaborativeHeader: {
    flexDirection: "row",
    alignItems: "center"
  },
  collaborativeTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    marginLeft: 8
  },
  premiumFeatureBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.premium,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12
  },
  premiumFeatureText: {
    color: "white",
    fontSize: 12,
    fontWeight: "bold",
    marginLeft: 4
  },
  progressContainer: {
    marginBottom: 8
  },
  progressBar: {
    height: 8,
    backgroundColor: colors.lightGray,
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 4
  },
  progressFill: {
    height: "100%",
    backgroundColor: colors.accent
  },
  progressFillComplete: {
    backgroundColor: colors.success
  },
  progressText: {
    fontSize: 14,
    color: colors.textSecondary
  },
  remainingText: {
    fontSize: 16,
    fontWeight: "500",
    color: colors.text,
    marginBottom: 16
  },
  fundedBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.success,
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 16
  },
  fundedText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 14,
    marginLeft: 4
  },
  contributionsContainer: {
    marginTop: 16,
    marginBottom: 16
  },
  contributionsTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 8
  },
  contributionItem: {
    backgroundColor: colors.lightGray,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8
  },
  contributorName: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text
  },
  contributionAmount: {
    fontSize: 16,
    fontWeight: "500",
    color: colors.accent,
    marginVertical: 4
  },
  contributionMessage: {
    fontSize: 14,
    fontStyle: "italic",
    color: colors.textSecondary,
    marginTop: 4
  },
  contributeButton: {
    marginTop: 8,
    backgroundColor: colors.accent
  },
  updateContributeButton: {
    backgroundColor: colors.secondary
  },
  premiumButton: {
    backgroundColor: colors.premium
  },
  multiClaimContainer: {
    backgroundColor: colors.lightGray,
    borderRadius: 12,
    padding: 16,
    marginBottom: 24
  },
  multiClaimHeader: {
    flexDirection: "row",
    alignItems: "center"
  },
  multiClaimTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginLeft: 8
  },
  multiClaimInfo: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 12
  },
  claimsContainer: {
    marginTop: 8
  },
  claimsTitle: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
    marginBottom: 8
  },
  claimItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6
  },
  claimDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginRight: 8
  },
  claimText: {
    fontSize: 14,
    color: colors.textSecondary
  },
  purchasedContainer: {
    marginBottom: 24
  },
  purchasedBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.success,
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 8
  },
  purchasedText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 14,
    marginLeft: 4
  },
  purchasedInfo: {
    fontSize: 16,
    color: colors.textSecondary
  },
  actionsContainer: {
    flexDirection: "row",
    marginBottom: 16,
    gap: 12
  },
  linkButton: {
    flex: 1,
    backgroundColor: "white"
  },
  claimButton: {
    flex: 1,
    elevation: 0
  },
  disabledButton: {
    opacity: 0.5
  },
  purchaseButton: {
    marginBottom: 16
  },
  deleteButton: {
    marginTop: 8,
    borderColor: colors.error
  },
  eventInfoContainer: {
    marginTop: 24,
    padding: 16,
    backgroundColor: colors.lightGray,
    borderRadius: 12
  },
  eventInfoTitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8
  },
  eventInfoLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  eventInfoText: {
    fontSize: 16,
    fontWeight: "500",
    color: colors.text
  },
  headerButton: {
    padding: 8,
    marginRight: 8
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
    maxHeight: Platform.OS === 'android' ? "85%" : "80%"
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
    fontWeight: "500",
    color: colors.text,
    marginBottom: 8
  },
  modalInfo: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16
  },
  messageInput: {
    height: 80,
    textAlignVertical: "top",
    paddingTop: 12,
    marginBottom: 16
  },
  anonymousContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.lightGray,
    padding: 12,
    borderRadius: 8,
    marginBottom: 16
  },
  anonymousText: {
    fontSize: 14,
    color: colors.text,
    marginLeft: 8,
    flex: 1
  },
  modalButton: {
    marginTop: 8,
    marginBottom: Platform.OS === "ios" ? 24 : 8
  },
  // Chat Modal Styles
  chatModalContent: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    height: Platform.OS === 'android' ? "85%" : "80%",
    display: "flex",
    flexDirection: "column"
  },
  chatModalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border
  },
  chatModalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: colors.text
  },
  messagesList: {
    flex: 1,
    paddingHorizontal: 16
  },
  messagesContainer: {
    paddingVertical: 16
  },
  messageContainer: {
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.lightGray,
    alignSelf: "flex-start",
    maxWidth: "80%"
  },
  ownMessage: {
    backgroundColor: colors.primary,
    alignSelf: "flex-end"
  },
  systemMessage: {
    backgroundColor: colors.mediumGray,
    alignSelf: "center",
    maxWidth: "90%"
  },
  messageSender: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textSecondary,
    marginBottom: 4
  },
  messageText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20
  },
  ownMessageText: {
    color: "white"
  },
  systemMessageText: {
    color: "white",
    textAlign: "center",
    fontStyle: "italic"
  },
  messageTime: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 4
  },
  ownMessageTime: {
    color: "rgba(255, 255, 255, 0.7)"
  },
  contactInfoContainer: {
    marginTop: 8,
    padding: 8,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 6
  },
  contactInfoText: {
    fontSize: 12,
    color: colors.text,
    fontWeight: "500"
  },
  chatInputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border
  },
  chatInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginRight: 12,
    maxHeight: 100,
    fontSize: 16,
    color: colors.text
  },
  sendButton: {
    padding: 12,
    borderRadius: 20,
    backgroundColor: colors.lightGray
  },
  sendButtonDisabled: {
    opacity: 0.5
  },
  // Collaborators Modal Styles
  collaboratorsModalContent: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    height: "70%",
    display: "flex",
    flexDirection: "column"
  },
  collaboratorsModalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border
  },
  collaboratorsModalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: colors.text
  },
  collaboratorsList: {
    flex: 1,
    paddingHorizontal: 16
  },
  collaboratorItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border
  },
  collaboratorInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1
  },
  collaboratorDetails: {
    marginLeft: 12,
    flex: 1
  },
  collaboratorName: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text
  },
  collaboratorRole: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2
  },
  collaboratorStatus: {
    fontSize: 12,
    color: colors.success,
    marginTop: 2,
    fontWeight: "500"
  },
  contactButton: {
    padding: 8,
    borderRadius: 6,
    backgroundColor: colors.lightGray
  },
  // Premium Modal Styles
  premiumModalContent: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20
  },
  premiumModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    position: "relative"
  },
  premiumModalTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: colors.text,
    marginLeft: 12
  },
  premiumModalDescription: {
    fontSize: 16,
    color: colors.text,
    marginBottom: 20,
    lineHeight: 22
  },
  premiumModalBenefits: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 12
  },
  premiumFeaturesList: {
    marginBottom: 24
  },
  premiumFeatureItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10
  },
  premiumFeatureItemText: {
    fontSize: 16,
    color: colors.text,
    marginLeft: 10
  },
  premiumPlanItem: {
    marginBottom: 16,
    backgroundColor: colors.lightGray,
    padding: 12,
    borderRadius: 8
  },
  premiumPlanTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: colors.text,
    marginBottom: 4
  },
  premiumPlanDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20
  },
  premiumModalActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12
  },
  premiumModalCancelButton: {
    flex: 1
  },
  premiumModalUpgradeButton: {
    flex: 1,
    backgroundColor: colors.premium
  }
})
