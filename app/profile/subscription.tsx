import React, { useState, useEffect } from "react"
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
  Modal,
  TextInput,
  ActivityIndicator
} from "react-native"
import { Stack, useRouter } from "expo-router"
import { Button } from "@/components/Button"
import { Card } from "@/components/Card"
import { colors } from "@/constants/colors"
import { useUserStore } from "@/store/userStore"
import { SubscriptionPlan, SubscriptionTier } from "@/types"
import {
  Check,
  X,
  Crown,
  Clock,
  Gift,
  Bell,
  Shield,
  Users,
  DollarSign,
  Calendar,
  UserX,
  CreditCard,
  Lock,
  ArrowLeft
} from "lucide-react-native"

const subscriptionTiers: SubscriptionTier[] = [
  {
    id: SubscriptionPlan.FREE,
    name: "Free",
    price: 0,
    billingPeriod: "monthly",
    description: "Basic features with time limitations",
    features: [
      "Create gift registries",
      "Invite friends and family",
      "Registries expire after 5 days",
      "Basic gift management",
      "Limited to 3 registries"
    ],
    color: colors.mediumGray,
    registryDuration: 5 // 5 days
  },
  {
    id: SubscriptionPlan.JOINER,
    name: "Joiner",
    price: 3.99,
    billingPeriod: "monthly",
    description: "Premium features for joining registries",
    features: [
      "Multiple claims per gift",
      "Collaborative gift buying",
      "Secret Santa mode",
      "Ad-free experience",
      "Limited to 3 registries"
    ],
    color: colors.secondary,
    registryDuration: 5 // 5 days (same as free for registry creation)
  },
  {
    id: SubscriptionPlan.PREMIUM,
    name: "Premium",
    price: 6.99,
    billingPeriod: "monthly",
    description: "All features for power users",
    features: [
      "Unlimited registry duration",
      "Multiple claims per gift",
      "Collaborative gift buying",
      "Secret Santa mode",
      "Ad-free experience",
      "Priority support",
      "Unlimited registries"
    ],
    color: colors.premium,
    recommended: true,
    registryDuration: 365 // 1 year
  }
]

export default function SubscriptionScreen() {
  const router = useRouter()
  const { user, upgradeSubscription, cancelSubscription, getDaysRemaining } =
    useUserStore()

  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [cardNumber, setCardNumber] = useState("")
  const [cardExpiry, setCardExpiry] = useState("")
  const [cardCVC, setCardCVC] = useState("")
  const [cardName, setCardName] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(
    null
  )
  const [paymentError, setPaymentError] = useState("")
  const [paymentSuccess, setPaymentSuccess] = useState(false)

  useEffect(() => {
    if (paymentSuccess) {
      const timer = setTimeout(() => {
        setPaymentSuccess(false)
        setShowPaymentModal(false)
      }, 2000)

      return () => clearTimeout(timer)
    }
  }, [paymentSuccess])

  const handleUpgrade = (plan: SubscriptionPlan) => {
    if (!user) {
      router.push("/login")
      return
    }

    // Skip payment for free plan
    if (plan === SubscriptionPlan.FREE) {
      Alert.alert(
        "Downgrade to Free",
        "Are you sure you want to downgrade to the Free plan? Your registries will expire after 5 days.",
        [
          {
            text: "Cancel",
            style: "cancel"
          },
          {
            text: "Downgrade",
            onPress: () => {
              cancelSubscription()
              Alert.alert(
                "Subscription Updated",
                "You have successfully downgraded to the Free plan.",
                [{ text: "OK" }]
              )
            }
          }
        ]
      )
      return
    }

    // For paid plans, show payment modal
    setSelectedPlan(plan)
    setShowPaymentModal(true)
    setPaymentError("")
  }

  const handleCancel = () => {
    if (!user) return

    Alert.alert(
      "Cancel Subscription",
      "Are you sure you want to cancel your subscription? Your registries will expire after 5 days.",
      [
        {
          text: "No, Keep Subscription",
          style: "cancel"
        },
        {
          text: "Yes, Cancel",
          onPress: () => {
            cancelSubscription()
            Alert.alert(
              "Subscription Cancelled",
              "Your subscription has been cancelled. You have been downgraded to the FREE plan.",
              [{ text: "OK" }]
            )
          },
          style: "destructive"
        }
      ]
    )
  }

  const processPayment = () => {
    // Reset error
    setPaymentError("")

    // Validate card details
    if (
      !cardNumber.trim() ||
      !cardExpiry.trim() ||
      !cardCVC.trim() ||
      !cardName.trim()
    ) {
      setPaymentError("Please fill in all card details.")
      return
    }

    if (cardNumber.replace(/\s/g, "").length !== 16) {
      setPaymentError("Please enter a valid 16-digit card number.")
      return
    }

    if (cardCVC.length < 3) {
      setPaymentError("Please enter a valid CVC code.")
      return
    }

    if (!cardExpiry.includes("/") || cardExpiry.length !== 5) {
      setPaymentError("Please enter a valid expiry date (MM/YY).")
      return
    }

    // Simulate payment processing
    setIsProcessing(true)

    setTimeout(() => {
      setIsProcessing(false)
      setPaymentSuccess(true)

      // Reset form
      setCardNumber("")
      setCardExpiry("")
      setCardCVC("")
      setCardName("")

      if (selectedPlan) {
        upgradeSubscription(selectedPlan)

        setTimeout(() => {
          Alert.alert(
            "Subscription Updated",
            `You have successfully upgraded to the ${
              selectedPlan === SubscriptionPlan.PREMIUM
                ? "Premium"
                : selectedPlan === SubscriptionPlan.JOINER
                ? "Joiner"
                : "Free"
            } plan!`,
            [{ text: "OK" }]
          )
        }, 500)
      }
    }, 2000)
  }

  const formatCardNumber = (text: string) => {
    // Remove all non-digit characters
    const cleaned = text.replace(/\D/g, "")

    // Add space after every 4 digits
    const formatted = cleaned.replace(/(\d{4})(?=\d)/g, "$1 ")

    // Limit to 19 characters (16 digits + 3 spaces)
    return formatted.slice(0, 19)
  }

  const formatExpiry = (text: string) => {
    // Remove all non-digit characters
    const cleaned = text.replace(/\D/g, "")

    // Add slash after first 2 digits
    if (cleaned.length > 2) {
      return `${cleaned.slice(0, 2)}/${cleaned.slice(2, 4)}`
    }

    return cleaned
  }

  const currentPlan = user?.subscription || SubscriptionPlan.FREE
  const daysRemaining = getDaysRemaining()

  return (
    <>
      <Stack.Screen
        options={{
          title: "Subscription Plans",
          headerShown: true,
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.headerBackButton}
              hitSlop={{ top: 10, left: 10, right: 10, bottom: 10 }}
            >
              <ArrowLeft size={22} color={colors.primary} />
              <Text style={styles.headerBackText}>Back</Text>
            </TouchableOpacity>
          ),
          headerRight: () => <></>
        }}
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
      >
        {/* Removed CustomHeader back button */}

        <View style={styles.headerContainer}>
          <Text style={styles.headerTitle}>Choose Your Plan</Text>
          <Text style={styles.headerDescription}>
            Select the plan that best fits your needs. Upgrade anytime to unlock
            more features.
          </Text>
        </View>

        {user &&
          (user.subscription === SubscriptionPlan.PREMIUM ||
            user.subscription === SubscriptionPlan.JOINER) && (
            <Card style={styles.currentPlanCard}>
              <View style={styles.currentPlanHeader}>
                <Crown
                  size={24}
                  color={
                    user.subscription === SubscriptionPlan.PREMIUM
                      ? colors.premium
                      : colors.secondary
                  }
                />
                <Text style={styles.currentPlanTitle}>
                  Current Plan:{" "}
                  {user.subscription === SubscriptionPlan.PREMIUM
                    ? "Premium"
                    : "Joiner"}
                </Text>
              </View>

              <View style={styles.currentPlanInfo}>
                <Clock size={18} color={colors.textSecondary} />
                <Text style={styles.currentPlanText}>
                  {daysRemaining > 0
                    ? `${daysRemaining} days remaining on your subscription`
                    : "Your subscription has expired"}
                </Text>
              </View>

              <Button
                title="Cancel Subscription"
                onPress={handleCancel}
                variant="outline"
                style={[
                  styles.cancelButton,
                  {
                    elevation: 0
                  }
                ]}
                textStyle={{ color: colors.error }}
              />
            </Card>
          )}

        <View style={styles.plansContainer}>
          {subscriptionTiers.map((tier) => (
            <Card
              key={tier.id}
              style={[
                styles.planCard,
                tier.recommended && styles.recommendedCard,
                currentPlan === tier.id && styles.currentCard
              ]}
            >
              {tier.recommended && (
                <View style={styles.recommendedBadge}>
                  <Text style={styles.recommendedText}>Recommended</Text>
                </View>
              )}

              <View style={styles.planHeader}>
                <Text style={styles.planName}>{tier.name}</Text>
                <View style={styles.priceContainer}>
                  <Text style={styles.planPrice}>${tier.price.toFixed(2)}</Text>
                  <Text style={styles.billingPeriod}>
                    /{tier.billingPeriod}
                  </Text>
                </View>
              </View>

              <Text style={styles.planDescription}>{tier.description}</Text>

              <View style={styles.featuresContainer}>
                {tier.features.map((feature, index) => (
                  <View key={index} style={styles.featureItem}>
                    <Check size={16} color={tier.color} />
                    <Text style={styles.featureText}>{feature}</Text>
                  </View>
                ))}
              </View>

              {currentPlan === tier.id ? (
                <View
                  style={[
                    styles.currentPlanButton,
                    { backgroundColor: tier.color }
                  ]}
                >
                  <Text style={styles.currentPlanButtonText}>Current Plan</Text>
                </View>
              ) : (
                <Button
                  title={
                    tier.id === SubscriptionPlan.FREE ? "Downgrade" : "Upgrade"
                  }
                  onPress={() => handleUpgrade(tier.id)}
                  style={[styles.planButton, { backgroundColor: tier.color }]}
                />
              )}
            </Card>
          ))}
        </View>

        <View style={styles.featuresComparisonContainer}>
          <Text style={styles.comparisonTitle}>Features Comparison</Text>

          <Card style={styles.comparisonCard}>
            <View style={styles.comparisonHeader}>
              <Text style={styles.featureColumnHeader}>Feature</Text>
              <Text style={styles.planColumnHeader}>Free</Text>
              <Text style={styles.planColumnHeader}>Joiner</Text>
              <Text style={styles.planColumnHeader}>Premium</Text>
            </View>

            <View style={styles.comparisonRow}>
              <View style={styles.featureColumn}>
                <Calendar size={16} color={colors.textSecondary} />
                <Text style={styles.featureColumnText}>Registry Duration</Text>
              </View>
              <View style={styles.planColumn}>
                <Text style={styles.planColumnText}>5 days</Text>
              </View>
              <View style={styles.planColumn}>
                <Text style={styles.planColumnText}>5 days</Text>
              </View>
              <View style={styles.planColumn}>
                <Text style={styles.planColumnText}>Unlimited</Text>
              </View>
            </View>

            <View style={styles.comparisonRow}>
              <View style={styles.featureColumn}>
                <Gift size={16} color={colors.textSecondary} />
                <Text style={styles.featureColumnText}>Multiple Claims</Text>
              </View>
              <View style={styles.planColumn}>
                <X size={16} color={colors.error} />
              </View>
              <View style={styles.planColumn}>
                <Check size={16} color={colors.success} />
              </View>
              <View style={styles.planColumn}>
                <Check size={16} color={colors.success} />
              </View>
            </View>

            <View style={styles.comparisonRow}>
              <View style={styles.featureColumn}>
                <DollarSign size={16} color={colors.textSecondary} />
                <Text style={styles.featureColumnText}>Group Gifts</Text>
              </View>
              <View style={styles.planColumn}>
                <X size={16} color={colors.error} />
              </View>
              <View style={styles.planColumn}>
                <Check size={16} color={colors.success} />
              </View>
              <View style={styles.planColumn}>
                <Check size={16} color={colors.success} />
              </View>
            </View>

            <View style={styles.comparisonRow}>
              <View style={styles.featureColumn}>
                <UserX size={16} color={colors.textSecondary} />
                <Text style={styles.featureColumnText}>Secret Santa Mode</Text>
              </View>
              <View style={styles.planColumn}>
                <X size={16} color={colors.error} />
              </View>
              <View style={styles.planColumn}>
                <Check size={16} color={colors.success} />
              </View>
              <View style={styles.planColumn}>
                <Check size={16} color={colors.success} />
              </View>
            </View>

            <View style={styles.comparisonRow}>
              <View style={styles.featureColumn}>
                <Bell size={16} color={colors.textSecondary} />
                <Text style={styles.featureColumnText}>Ad-Free Experience</Text>
              </View>
              <View style={styles.planColumn}>
                <X size={16} color={colors.error} />
              </View>
              <View style={styles.planColumn}>
                <Check size={16} color={colors.success} />
              </View>
              <View style={styles.planColumn}>
                <Check size={16} color={colors.success} />
              </View>
            </View>

            <View style={styles.comparisonRow}>
              <View style={styles.featureColumn}>
                <Shield size={16} color={colors.textSecondary} />
                <Text style={styles.featureColumnText}>Priority Support</Text>
              </View>
              <View style={styles.planColumn}>
                <X size={16} color={colors.error} />
              </View>
              <View style={styles.planColumn}>
                <X size={16} color={colors.error} />
              </View>
              <View style={styles.planColumn}>
                <Check size={16} color={colors.success} />
              </View>
            </View>

            <View style={styles.comparisonRow}>
              <View style={styles.featureColumn}>
                <Users size={16} color={colors.textSecondary} />
                <Text style={styles.featureColumnText}>Registry Limit</Text>
              </View>
              <View style={styles.planColumn}>
                <Text style={styles.planColumnText}>3</Text>
              </View>
              <View style={styles.planColumn}>
                <Text style={styles.planColumnText}>3</Text>
              </View>
              <View style={styles.planColumn}>
                <Text style={styles.planColumnText}>Unlimited</Text>
              </View>
            </View>
          </Card>
        </View>

        <View style={styles.faqContainer}>
          <Text style={styles.faqTitle}>Frequently Asked Questions</Text>

          <Card style={styles.faqCard}>
            <Text style={styles.faqQuestion}>
              What's the difference between Joiner and Premium?
            </Text>
            <Text style={styles.faqAnswer}>
              The Joiner plan ($3.99/month) gives you premium features for
              joining and claiming gifts in registries, but has the same
              registry creation limits as the Free plan. The Premium plan
              ($6.99/month) includes all features with unlimited registry
              creation and duration.
            </Text>
          </Card>

          <Card style={styles.faqCard}>
            <Text style={styles.faqQuestion}>
              What happens when my registry expires?
            </Text>
            <Text style={styles.faqAnswer}>
              On the Free and Joiner plans, registries expire after 5 days.
              After expiration, they will still be visible but cannot be edited
              or receive new gifts. Upgrade to Premium for unlimited duration.
            </Text>
          </Card>

          <Card style={styles.faqCard}>
            <Text style={styles.faqQuestion}>
              Can I cancel my subscription anytime?
            </Text>
            <Text style={styles.faqAnswer}>
              Yes, you can cancel your subscription at any time. Your paid
              features will remain active until the end of your current billing
              period.
            </Text>
          </Card>

          <Card style={styles.faqCard}>
            <Text style={styles.faqQuestion}>What is Secret Santa mode?</Text>
            <Text style={styles.faqAnswer}>
              Secret Santa mode allows you to claim gifts anonymously. When
              enabled, your name will be hidden from the gift registry owner and
              other participants. This feature is available on both the Joiner
              and Premium plans.
            </Text>
          </Card>

          <Card style={styles.faqCard}>
            <Text style={styles.faqQuestion}>What are Group Gifts?</Text>
            <Text style={styles.faqAnswer}>
              Group Gifts (collaborative buying) allows multiple people to
              contribute money towards a single gift. This is perfect for
              expensive items that might be beyond one person's budget. This
              feature is available on both the Joiner and Premium plans.
            </Text>
          </Card>
        </View>
      </ScrollView>

      {/* Payment Modal */}
      <Modal
        visible={showPaymentModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPaymentModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {paymentSuccess ? (
              <View style={styles.successContainer}>
                <View style={styles.successIconContainer}>
                  <Check size={40} color="white" />
                </View>
                <Text style={styles.successTitle}>Payment Successful!</Text>
                <Text style={styles.successMessage}>
                  Your subscription has been updated to{" "}
                  {selectedPlan === SubscriptionPlan.PREMIUM
                    ? "Premium"
                    : "Joiner"}
                  .
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Payment Details</Text>
                  <TouchableOpacity
                    onPress={() => setShowPaymentModal(false)}
                    style={styles.closeButton}
                  >
                    <X size={24} color={colors.text} />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.modalScrollContent}>
                  <View style={styles.planSummary}>
                    <Text style={styles.planSummaryTitle}>
                      {selectedPlan === SubscriptionPlan.PREMIUM
                        ? "Premium"
                        : "Joiner"}{" "}
                      Plan
                    </Text>
                    <Text style={styles.planSummaryPrice}>
                      $
                      {selectedPlan === SubscriptionPlan.PREMIUM
                        ? "6.99"
                        : "3.99"}
                      /month
                    </Text>
                  </View>

                  <View style={styles.securePaymentInfo}>
                    <Lock size={16} color={colors.success} />
                    <Text style={styles.securePaymentText}>Secure Payment</Text>
                  </View>

                  {paymentError ? (
                    <View style={styles.paymentErrorContainer}>
                      <Text style={styles.paymentErrorText}>
                        {paymentError}
                      </Text>
                    </View>
                  ) : null}

                  <View style={styles.cardInputContainer}>
                    <Text style={styles.inputLabel}>Card Number</Text>
                    <View style={styles.cardNumberContainer}>
                      <CreditCard
                        size={20}
                        color={colors.textSecondary}
                        style={styles.cardIcon}
                      />
                      <TextInput
                        style={styles.cardNumberInput}
                        placeholder="1234 5678 9012 3456"
                        value={cardNumber}
                        onChangeText={(text) =>
                          setCardNumber(formatCardNumber(text))
                        }
                        keyboardType="number-pad"
                        maxLength={19}
                        placeholderTextColor={colors.mediumGray}
                      />
                    </View>
                  </View>

                  <View style={styles.cardDetailsRow}>
                    <View style={styles.expiryContainer}>
                      <Text style={styles.inputLabel}>Expiry Date</Text>
                      <TextInput
                        style={styles.expiryInput}
                        placeholder="MM/YY"
                        value={cardExpiry}
                        onChangeText={(text) =>
                          setCardExpiry(formatExpiry(text))
                        }
                        keyboardType="number-pad"
                        maxLength={5}
                        placeholderTextColor={colors.mediumGray}
                      />
                    </View>

                    <View style={styles.cvcContainer}>
                      <Text style={styles.inputLabel}>CVC</Text>
                      <TextInput
                        style={styles.cvcInput}
                        placeholder="123"
                        value={cardCVC}
                        onChangeText={setCardCVC}
                        keyboardType="number-pad"
                        maxLength={4}
                        secureTextEntry
                        placeholderTextColor={colors.mediumGray}
                      />
                    </View>
                  </View>

                  <View style={styles.cardInputContainer}>
                    <Text style={styles.inputLabel}>Cardholder Name</Text>
                    <TextInput
                      style={styles.cardNameInput}
                      placeholder="John Doe"
                      value={cardName}
                      onChangeText={setCardName}
                      autoCapitalize="words"
                      placeholderTextColor={colors.mediumGray}
                    />
                  </View>

                  <Text style={styles.termsText}>
                    By proceeding, you agree to our Terms of Service and
                    authorize us to charge your card monthly until you cancel.
                  </Text>
                </ScrollView>

                <Button
                  title={
                    isProcessing
                      ? "Processing..."
                      : `Pay $${
                          selectedPlan === SubscriptionPlan.PREMIUM
                            ? "6.99"
                            : "3.99"
                        } and Subscribe`
                  }
                  onPress={processPayment}
                  loading={isProcessing}
                  disabled={isProcessing}
                  style={[
                    styles.payButton,
                    {
                      backgroundColor:
                        selectedPlan === SubscriptionPlan.PREMIUM
                          ? colors.premium
                          : colors.secondary
                    }
                  ]}
                />
              </>
            )}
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
    padding: 16,
    paddingBottom: 40
  },
  headerContainer: {
    marginBottom: 24
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.text,
    marginBottom: 8
  },
  headerDescription: {
    fontSize: 16,
    color: colors.textSecondary,
    lineHeight: 22
  },
  currentPlanCard: {
    marginBottom: 24,
    borderColor: colors.premium,
    borderWidth: 1
  },
  currentPlanHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12
  },
  currentPlanTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: colors.text,
    marginLeft: 8
  },
  currentPlanInfo: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16
  },
  currentPlanText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginLeft: 8
  },
  cancelButton: {
    borderColor: colors.error
  },
  plansContainer: {
    marginBottom: 32
  },
  planCard: {
    marginBottom: 16,
    padding: 20
  },
  recommendedCard: {
    borderColor: colors.premium,
    borderWidth: 2
  },
  currentCard: {
    backgroundColor: colors.lightGray
  },
  recommendedBadge: {
    position: "absolute",
    top: -12,
    right: 16,
    backgroundColor: colors.premium,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16
  },
  recommendedText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "bold"
  },
  planHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12
  },
  planName: {
    fontSize: 20,
    fontWeight: "bold",
    color: colors.text
  },
  priceContainer: {
    flexDirection: "row",
    alignItems: "baseline"
  },
  planPrice: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.text
  },
  billingPeriod: {
    fontSize: 14,
    color: colors.textSecondary
  },
  planDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16
  },
  featuresContainer: {
    marginBottom: 20
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8
  },
  featureText: {
    fontSize: 14,
    color: colors.text,
    marginLeft: 8
  },
  planButton: {
    marginTop: 8
  },
  currentPlanButton: {
    marginTop: 8,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center"
  },
  currentPlanButtonText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "bold"
  },
  featuresComparisonContainer: {
    marginBottom: 32
  },
  comparisonTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: colors.text,
    marginBottom: 16
  },
  comparisonCard: {
    padding: 0,
    overflow: "hidden"
  },
  comparisonHeader: {
    flexDirection: "row",
    backgroundColor: colors.lightGray,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border
  },
  featureColumnHeader: {
    flex: 2,
    fontSize: 16,
    fontWeight: "bold",
    color: colors.text
  },
  planColumnHeader: {
    flex: 1,
    fontSize: 16,
    fontWeight: "bold",
    color: colors.text,
    textAlign: "center"
  },
  comparisonRow: {
    flexDirection: "row",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border
  },
  featureColumn: {
    flex: 2,
    flexDirection: "row",
    alignItems: "center"
  },
  featureColumnText: {
    fontSize: 14,
    color: colors.text,
    marginLeft: 8
  },
  planColumn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  planColumnText: {
    fontSize: 14,
    color: colors.text,
    textAlign: "center"
  },
  faqContainer: {
    marginBottom: 32
  },
  faqTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: colors.text,
    marginBottom: 16
  },
  faqCard: {
    marginBottom: 12
  },
  faqQuestion: {
    fontSize: 16,
    fontWeight: "bold",
    color: colors.text,
    marginBottom: 8
  },
  faqAnswer: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20
  },
  // Payment Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.32)",
    justifyContent: "flex-end"
  },
  modalContent: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "90%"
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: colors.text
  },
  closeButton: {
    padding: 4
  },
  modalScrollContent: {
    padding: 20
  },
  planSummary: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border
  },
  planSummaryTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text
  },
  planSummaryPrice: {
    fontSize: 18,
    fontWeight: "bold",
    color: colors.premium
  },
  securePaymentInfo: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24
  },
  securePaymentText: {
    fontSize: 14,
    color: colors.success,
    marginLeft: 8
  },
  paymentErrorContainer: {
    backgroundColor: colors.error + "20", // 20% opacity
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.error
  },
  paymentErrorText: {
    color: colors.error,
    fontSize: 14
  },
  cardInputContainer: {
    marginBottom: 16
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
    marginBottom: 8
  },
  cardNumberContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12
  },
  cardIcon: {
    marginRight: 8
  },
  cardNumberInput: {
    flex: 1,
    height: 48,
    fontSize: 16,
    color: colors.text
  },
  cardDetailsRow: {
    flexDirection: "row",
    marginBottom: 16,
    gap: 12
  },
  expiryContainer: {
    flex: 1
  },
  expiryInput: {
    height: 48,
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12
  },
  cvcContainer: {
    flex: 1
  },
  cvcInput: {
    height: 48,
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12
  },
  cardNameInput: {
    height: 48,
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12
  },
  termsText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 16,
    marginBottom: 24,
    lineHeight: 18
  },
  payButton: {
    margin: 20,
    backgroundColor: colors.premium
  },
  // Success state
  successContainer: {
    padding: 40,
    alignItems: "center",
    justifyContent: "center"
  },
  successIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.success,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24
  },
  successTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.text,
    marginBottom: 16,
    textAlign: "center"
  },
  successMessage: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 24
  },
  headerBackButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 8,
    marginLeft: -10
  },
  headerBackText: {
    color: colors.primary,
    fontSize: 16,
    marginLeft: 0,
    fontWeight: "500"
  }
})
