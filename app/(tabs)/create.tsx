import React, { useState, useEffect, useRef } from "react"
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  Platform,
  KeyboardAvoidingView,
  Modal,
  Alert,
  Switch,
  ActivityIndicator,
  FlatList
} from "react-native"
import { useRouter } from "expo-router"
import { Input } from "@/components/Input"
import { Button } from "@/components/Button"
import { colors } from "@/constants/colors"
import { useUserStore } from "@/store/userStore"
import { useEventsStore } from "@/store/eventsStore"
import { EventType, SubscriptionPlan } from "@/types"
import { generateId, generateEventCode } from "@/utils/helpers"
import {
  Calendar as CalendarIcon,
  Camera,
  MapPin,
  Lock,
  Key,
  Clock,
  Crown,
  X as XIcon,
  Check as CheckIcon,
  RefreshCw
} from "lucide-react-native"
import * as ImagePicker from "expo-image-picker"
import { supabase } from "@/lib/supabase"
import DateTimePicker from "@react-native-community/datetimepicker"

const LOCATION_API_URL = "https://nominatim.openstreetmap.org/search"

export default function CreateScreen() {
  const router = useRouter()
  const { user, canCreateRegistries } = useUserStore()
  const {
    addEvent,
    events,
    getHostedEvents,
    syncWithSupabase,
    ensureTablesExist
  } = useEventsStore()

  const [title, setTitle] = useState("")
  // Set initial date to today in MM/DD/YYYY format
  const getTodayString = () => {
    const today = new Date()
    const month = (today.getMonth() + 1).toString().padStart(2, "0")
    const day = today.getDate().toString().padStart(2, "0")
    const year = today.getFullYear()
    return `${month}/${day}/${year}`
  }
  const [date, setDate] = useState(getTodayString())
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [type, setType] = useState<EventType | "">("")
  const [description, setDescription] = useState("")
  const [location, setLocation] = useState("")
  const [coverImage, setCoverImage] = useState<string | undefined>(undefined)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [showPremiumModal, setShowPremiumModal] = useState(false)

  // New fields for security
  const [customCode, setCustomCode] = useState("")
  const [useCustomCode, setUseCustomCode] = useState(false)
  const [requirePassword, setRequirePassword] = useState(false)
  const [password, setPassword] = useState("")
  const [codeError, setCodeError] = useState("")

  // Location auto-suggest
  const [locationSuggestions, setLocationSuggestions] = useState<any[]>([])
  const [showLocationDropdown, setShowLocationDropdown] = useState(false)
  const [isFetchingLocations, setIsFetchingLocations] = useState(false)
  const locationFetchTimeout = useRef<NodeJS.Timeout | null>(null)

  const eventTypes = Object.values(EventType)

  // Reset form when component mounts
  useEffect(() => {
    resetForm()
    checkRegistryLimit()

    // Initialize database and sync when component mounts
    const initializeApp = async () => {
      try {
        // First ensure database tables exist
        console.log("Ensuring database tables exist...")
        const tablesExist = await ensureTablesExist()

        if (tablesExist) {
          console.log("Database tables ready, starting sync...")
          setIsSyncing(true)
          await syncWithSupabase()
          console.log("Sync completed successfully")
        } else {
          console.warn(
            "Database tables could not be created, app will work in offline mode"
          )
        }
      } catch (error) {
        console.error("Error initializing app:", error)
      } finally {
        setIsSyncing(false)
      }
    }

    initializeApp()
  }, [])

  const resetForm = () => {
    setTitle("")
    setDate(getTodayString())
    setSelectedDate(new Date())
    setType("")
    setDescription("")
    setLocation("")
    setCoverImage(undefined)
    setCustomCode("")
    setUseCustomCode(false)
    setRequirePassword(false)
    setPassword("")
    setErrors({})
    setCodeError("")
    setLocationSuggestions([])
    setShowLocationDropdown(false)
  }

  const checkRegistryLimit = () => {
    if (!user) return

    // Check if user has reached registry limit (for free and joiner users)
    if (!canCreateRegistries()) {
      const hostedEvents = getHostedEvents(user.id)
      if (hostedEvents.length >= 3) {
        setShowPremiumModal(true)
      }
    }
  }

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.7
      })

      if (!result.canceled) {
        const asset = result.assets[0]
        const fileName = `${user.id}-event-${Date.now()}.jpg`
        
        const response = await fetch(asset.uri)
        const arrayBuffer = await response.arrayBuffer()

        const { error } = await supabase.storage
          .from('event-images')
          .upload(fileName, arrayBuffer, {
            upsert: true,
            contentType: 'image/jpeg'
          })

        if (!error) {
          const publicUrl = `https://hynejcpugcdaolbyrwhy.supabase.co/storage/v1/object/public/event-images/${fileName}`
          setCoverImage(publicUrl)
        } else {
          Alert.alert('Upload failed', error.message)
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to upload image')
    }
  }

  const onDateChange = (event: any, selected?: Date) => {
    if (Platform.OS === "android") {
      setShowDatePicker(false)
    }

    if (selected) {
      setSelectedDate(selected)
      const month = (selected.getMonth() + 1).toString().padStart(2, "0")
      const day = selected.getDate().toString().padStart(2, "0")
      const year = selected.getFullYear()
      setDate(`${month}/${day}/${year}`)
    }
  }

  const showDatePickerModal = () => {
    setShowDatePicker(true)
  }

  // Location fetch logic
  const fetchLocationSuggestions = async (query: string) => {
    if (!query || query.length < 2) {
      setLocationSuggestions([])
      setShowLocationDropdown(false)
      return
    }
    setIsFetchingLocations(true)
    try {
      const url = `${LOCATION_API_URL}?q=${encodeURIComponent(
        query
      )}&format=json&addressdetails=1&limit=5`
      const response = await fetch(url, {
        headers: {
          "User-Agent": "GiftRegistryApp/1.0 (your@email.com)"
        }
      })
      const data = await response.json()
      setLocationSuggestions(data)
      setShowLocationDropdown(true)
    } catch (err) {
      setLocationSuggestions([])
      setShowLocationDropdown(false)
    } finally {
      setIsFetchingLocations(false)
    }
  }

  // Debounced location fetch
  const onLocationInputChange = (text: string) => {
    setLocation(text)
    setErrors((prev) => ({ ...prev, location: undefined }))
    if (locationFetchTimeout.current) {
      clearTimeout(locationFetchTimeout.current)
    }
    if (!text || text.length < 2) {
      setLocationSuggestions([])
      setShowLocationDropdown(false)
      return
    }
    locationFetchTimeout.current = setTimeout(() => {
      fetchLocationSuggestions(text)
    }, 400)
  }

  // Hide dropdown when location is selected
  const handleLocationSelect = (item: any) => {
    // Prefer display_name, fallback to name
    setLocation(item.display_name || item.name || "")
    setShowLocationDropdown(false)
    setLocationSuggestions([])
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!title.trim()) {
      newErrors.title = "Title is required"
    }

    if (!date.trim()) {
      newErrors.date = "Date is required"
    }

    if (!type) {
      newErrors.type = "Event type is required"
    }

    if (!description.trim()) {
      newErrors.description = "Description is required"
    }

    // Validate custom code if enabled
    if (useCustomCode) {
      if (!customCode.trim()) {
        newErrors.customCode = "Custom code is required"
      } else if (customCode.length < 4) {
        newErrors.customCode = "Code must be at least 4 characters"
      } else if (!/^[A-Za-z0-9]+$/.test(customCode)) {
        newErrors.customCode = "Code can only contain letters and numbers"
      } else {
        // Check if code is already in use (case-insensitive)
        const codeExists = events.some(
          (event) =>
            event.code && event.code.toLowerCase() === customCode.toLowerCase()
        )

        if (codeExists) {
          newErrors.customCode =
            "This code is already in use. Please choose another."
        }
      }
    }

    // Validate password if required
    if (requirePassword && !password.trim()) {
      newErrors.password = "Password is required when protection is enabled"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!user) {
      router.push("/login")
      return
    }

    // Check if user has reached registry limit (for free and joiner users)
    if (!canCreateRegistries()) {
      const hostedEvents = getHostedEvents(user.id)
      if (hostedEvents.length >= 3) {
        setShowPremiumModal(true)
        return
      }
    }

    if (!validateForm()) {
      return
    }

    setIsSubmitting(true)

    try {
      console.log("Starting event creation process...")

      // Ensure database tables exist before creating event
      console.log("Ensuring database tables exist...")
      const tablesExist = await ensureTablesExist()

      if (!tablesExist) {
        console.warn(
          "Database tables don't exist, but continuing with local creation"
        )
      }

      // Try to sync with Supabase first to get the latest events
      try {
        console.log("Syncing with Supabase to get latest data...")
        await syncWithSupabase()
      } catch (syncError) {
        console.error(
          "Error syncing with Supabase before creating event:",
          syncError
        )
        // Continue with event creation even if sync fails
      }

      // Validate again after sync to ensure code is still unique
      if (useCustomCode) {
        const codeExists = events.some(
          (event) =>
            event.code && event.code.toLowerCase() === customCode.toLowerCase()
        )

        if (codeExists) {
          setErrors({
            customCode: "This code is already in use. Please choose another."
          })
          setIsSubmitting(false)
          return
        }
      }

      // Convert MM/DD/YYYY to ISO date string
      const [month, day, year] = date.split("/")
      const isoDate = `${year}-${month}-${day}T00:00:00Z`

      // Generate or use custom code
      const eventCode = useCustomCode
        ? customCode.toUpperCase()
        : generateEventCode()

      const newEvent = {
        id: generateId(),
        hostId: user.id,
        title,
        date: isoDate,
        type: type as EventType,
        eventType: type as EventType,
        description,
        location: location || undefined,
        coverImage: coverImage || undefined,
        coverImageUrl: coverImage || undefined,
        code: eventCode,
        createdAt: new Date().toISOString(),
        passwordProtected: requirePassword,
        password: requirePassword ? password : undefined,
        isPrivate: false
      }

      console.log("Creating event:", newEvent.title)

      // Add event (this will handle both local storage and Supabase sync)
      await addEvent(newEvent)

      console.log("Event created successfully:", newEvent.title)

      // Reset form after successful submission
      resetForm()

      // Show success message
      Alert.alert("Success", "Registry created successfully!", [
        {
          text: "OK",
          onPress: () => {
            // Navigate to the event details page
            // router.push(`/event/${newEvent.id}`)
            router.replace("/")
          }
        }
      ])
    } catch (error) {
      console.error("Error creating event:", error)

      Alert.alert("Error", "Failed to create registry. Please try again.", [
        { text: "OK" }
      ])

      setErrors({ submit: "Failed to create event. Please try again." })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!user) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Please log in to create an event.</Text>
        <Button
          title="Log In"
          onPress={() => router.push("/login")}
          style={styles.loginButton}
        />
      </View>
    )
  }

  // Check if user has a free or joiner account
  const isFreeOrJoinerUser =
    user.subscription === SubscriptionPlan.FREE ||
    user.subscription === SubscriptionPlan.JOINER

  return (
    <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={100}
      >
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
        <Text style={styles.title}>Create New Registry</Text>
        <Text style={styles.subtitle}>
          Set up a gift registry for your special event
        </Text>



        {isFreeOrJoinerUser && (
          <View style={styles.limitWarning}>
            <Clock size={24} color={colors.text} />
            <Text style={styles.limitWarningTitle}>
              Free/Joiner Plan Limitations
            </Text>
            <Text style={styles.limitWarningText}>
              On the free and joiner plans, your registry will be active for 5
              days only. Upgrade to Premium for unlimited duration and unlimited
              registries.
            </Text>
            <Button
              title="View Plans"
              onPress={() => router.push("/profile/subscription")}
              style={styles.upgradeButton}
            />
          </View>
        )}

        <TouchableOpacity
          style={styles.imagePickerContainer}
          onPress={pickImage}
          activeOpacity={0.8}
        >
          {coverImage ? (
            <Image source={{ uri: coverImage }} style={styles.coverImage} />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Camera size={32} color={colors.mediumGray} />
              <Text style={styles.imagePlaceholderText}>Add Cover Image</Text>
            </View>
          )}
        </TouchableOpacity>

        <Input
          label="Event Title"
          placeholder="Enter event title"
          value={title}
          onChangeText={setTitle}
          error={errors.title}
        />

        {/* Custom Date Input Box with Black Text */}
        <TouchableOpacity
          onPress={showDatePickerModal}
          style={{
            elevation: 0, // Android shadow
            shadowColor: "transparent", // iOS shadow
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0,
            shadowRadius: 0
          }}
          activeOpacity={0.8}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: "#fff",
              borderRadius: 8,
              borderWidth: 1,
              borderColor: errors.date ? colors.error : colors.inputBorder,
              paddingHorizontal: 12,
              paddingVertical: 14,
              marginBottom: errors.date ? 0 : 16,
              minHeight: 56
            }}
          >
            <CalendarIcon size={20} color={colors.textSecondary} style={{ marginRight: 8 }} />
            <Text
              style={{
                color: "#000",
                fontSize: 16,
                flex: 1
              }}
            >
              {date}
            </Text>
          </View>
          {errors.date && (
            <Text style={[styles.errorText, { marginBottom: 16 }]}>{errors.date}</Text>
          )}
        </TouchableOpacity>

        {showDatePicker &&
          (Platform.OS === "ios" ? (
            <Modal
              animationType="slide"
              transparent={true}
              visible={showDatePicker}
            >
              <View style={styles.centeredView}>
                <View style={styles.modalView}>
                  {/* Custom iOS Date Picker with visible month/year wheels */}
                  <DateTimePicker
                    value={selectedDate}
                    mode="date"
                    display="spinner"
                    onChange={onDateChange}
                    minimumDate={new Date()}
                    textColor="#000"
                    style={{
                      backgroundColor: "#fff",
                      width: "100%",
                      color: "#000"
                    }}
                  />
                  <Button
                    title="Done"
                    onPress={() => setShowDatePicker(false)}
                    style={[
                      styles.doneButton,
                      {
                        elevation: 0
                      }
                    ]}
                  />
                </View>
              </View>
            </Modal>
          ) : (
            showDatePicker && (
              <DateTimePicker
                value={selectedDate}
                mode="date"
                display="default"
                onChange={onDateChange}
                minimumDate={new Date()}
                style={{ elevation: 0, backgroundColor: "#fff", color: "#000" }}
                textColor="#000"
              />
            )
          ))}

        <Text style={styles.label}>Event Type</Text>
        <View style={styles.typeContainer}>
          {eventTypes.map((eventType) => (
            <TouchableOpacity
              key={eventType}
              style={[
                styles.typeButton,
                type === eventType && styles.typeButtonSelected
              ]}
              onPress={() => setType(eventType)}
            >
              <Text
                style={[
                  styles.typeButtonText,
                  type === eventType && styles.typeButtonTextSelected
                ]}
              >
                {eventType}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {errors.type && <Text style={styles.errorText}>{errors.type}</Text>}

        {/* Location Input with Auto Suggest Dropdown */}
        <View style={{ marginBottom: 16 }}>
          <Input
            label="Location (Optional)"
            placeholder="Enter event location"
            value={location}
            onChangeText={onLocationInputChange}
            leftIcon={<MapPin size={20} color={colors.textSecondary} />}
            error={errors.location}
            autoCorrect={false}
            autoCapitalize="words"
            onFocus={() => {
              if (location && location.length > 1 && locationSuggestions.length > 0) {
                setShowLocationDropdown(true)
              }
            }}
            onBlur={() => {
              // Delay hiding dropdown to allow click
              setTimeout(() => setShowLocationDropdown(false), 200)
            }}
          />
          {isFetchingLocations && (
            <View style={styles.locationDropdownLoading}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          )}
          {showLocationDropdown && locationSuggestions.length > 0 && (
            <View style={styles.locationDropdown}>
              <FlatList
                data={locationSuggestions}
                keyExtractor={(item, idx) => item.place_id?.toString() || idx.toString()}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.locationDropdownItem}
                    onPress={() => handleLocationSelect(item)}
                  >
                    <Text style={styles.locationDropdownText} numberOfLines={2}>
                      {item.display_name}
                    </Text>
                  </TouchableOpacity>
                )}
                keyboardShouldPersistTaps="handled"
              />
            </View>
          )}
        </View>

        <Input
          label="Description"
          placeholder="Describe your event"
          value={description}
          onChangeText={setDescription}
          error={errors.description}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          style={styles.textArea}
        />

        {/* Custom Registry Code Section */}
        <View style={styles.securitySection}>
          <View style={styles.securityHeaderContainer}>
            <Text style={styles.securityTitle}>Registry Access Settings</Text>
            <TouchableOpacity
              style={styles.refreshButton}
              onPress={async () => {
                setIsSyncing(true)
                try {
                  await syncWithSupabase()
                } catch (error) {
                  console.error("Error syncing with Supabase:", error)
                } finally {
                  setIsSyncing(false)
                }
              }}
              disabled={isSyncing}
            >
              <RefreshCw size={16} color={colors.primary} />
              <Text style={styles.refreshButtonText}>Sync Codes</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.toggleContainer}>
            <View style={styles.toggleTextContainer}>
              <Text style={styles.toggleLabel}>Use Custom Registry Code</Text>
              <Text style={styles.toggleDescription}>
                Create a memorable code for your registry
              </Text>
            </View>
            <Switch
              value={useCustomCode}
              onValueChange={setUseCustomCode}
              trackColor={{
                false: colors.darkGray,
                true: colors.primaryLight
              }}
              thumbColor={useCustomCode ? colors.primary : colors.mediumGray}
            />
          </View>

          {useCustomCode && (
            <Input
              label="Custom Registry Code"
              placeholder="Enter a unique code (e.g. WEDDING2025)"
              value={customCode}
              onChangeText={(text) => setCustomCode(text.replace(/\s/g, ""))}
              error={errors.customCode}
              leftIcon={<Key size={20} color={colors.textSecondary} />}
              autoCapitalize="characters"
              maxLength={12}
            />
          )}

          <View style={styles.toggleContainer}>
            <View style={styles.toggleTextContainer}>
              <Text style={styles.toggleLabel}>Password Protection</Text>
              <Text style={styles.toggleDescription}>
                Add an extra layer of security with a password
              </Text>
            </View>
            <Switch
              value={requirePassword}
              onValueChange={setRequirePassword}
              trackColor={{
                false: colors.darkGray,
                true: colors.primaryLight
              }}
              thumbColor={requirePassword ? colors.primary : colors.mediumGray}
            />
          </View>

          {requirePassword && (
            <Input
              label="Registry Password"
              placeholder="Enter a password"
              value={password}
              onChangeText={setPassword}
              error={errors.password}
              leftIcon={<Lock size={20} color={colors.textSecondary} />}
              secureTextEntry
            />
          )}
        </View>

        {errors.submit && (
          <Text style={styles.submitError}>{errors.submit}</Text>
        )}

        <Button
          title="Create Registry"
          onPress={handleSubmit}
          loading={isSubmitting}
          disabled={isSubmitting}
          style={styles.submitButton}
        />
        </ScrollView>

        {/* Premium Modal */}
      <Modal
        visible={showPremiumModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPremiumModal(false)}
      >
        <View style={styles.premiumModalOverlay}>
          <View style={styles.premiumModalContent}>
            <View style={styles.premiumModalHeader}>
              <Crown size={32} color={colors.premium} />
              <Text style={styles.premiumModalTitle}>
                Registry Limit Reached
              </Text>
              <TouchableOpacity
                onPress={() => setShowPremiumModal(false)}
                style={styles.closeButton}
              >
                <XIcon size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.premiumModalDescription}>
              You've reached the limit of 3 registries on the Free/Joiner plan.
              Upgrade to Premium for unlimited registries and more features.
            </Text>

            <Text style={styles.premiumModalBenefits}>
              Premium benefits include:
            </Text>

            <View style={styles.premiumFeaturesList}>
              <View style={styles.premiumFeatureItem}>
                <CheckIcon size={16} color={colors.premium} />
                <Text style={styles.premiumFeatureItemText}>
                  Unlimited registries
                </Text>
              </View>
              <View style={styles.premiumFeatureItem}>
                <CheckIcon size={16} color={colors.premium} />
                <Text style={styles.premiumFeatureItemText}>
                  Unlimited registry duration
                </Text>
              </View>
              <View style={styles.premiumFeatureItem}>
                <CheckIcon size={16} color={colors.premium} />
                <Text style={styles.premiumFeatureItemText}>
                  Multiple claims per gift
                </Text>
              </View>
              <View style={styles.premiumFeatureItem}>
                <CheckIcon size={16} color={colors.premium} />
                <Text style={styles.premiumFeatureItemText}>
                  Collaborative gift buying
                </Text>
              </View>
              <View style={styles.premiumFeatureItem}>
                <CheckIcon size={16} color={colors.premium} />
                <Text style={styles.premiumFeatureItemText}>
                  Secret Santa mode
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
                title="Upgrade to Premium"
                onPress={() => {
                  setShowPremiumModal(false)
                  router.push("/profile/subscription")
                }}
                style={styles.premiumModalUpgradeButton}
              />
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background
  },
  scrollContent: {
    padding: 16,
    paddingBottom: Platform.OS === 'android' ? 120 : 32
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.text,
    marginBottom: 8
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    marginBottom: 16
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
  imagePickerContainer: {
    width: "100%",
    height: 200,
    borderRadius: 12,
    marginBottom: 24,
    overflow: "hidden"
  },
  coverImage: {
    width: "100%",
    height: "100%"
  },
  imagePlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: colors.lightGray,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: "dashed"
  },
  imagePlaceholderText: {
    marginTop: 8,
    fontSize: 16,
    color: colors.textSecondary
  },
  label: {
    fontSize: 16,
    fontWeight: "500",
    color: colors.text,
    marginBottom: 8
  },
  typeContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 16,
    gap: 8
  },
  typeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.lightGray,
    marginRight: 8,
    marginBottom: 8
  },
  typeButtonSelected: {
    backgroundColor: colors.primary
  },
  typeButtonText: {
    fontSize: 14,
    color: colors.textSecondary
  },
  typeButtonTextSelected: {
    color: "white",
    fontWeight: "500"
  },
  textArea: {
    height: 100,
    textAlignVertical: "top",
    paddingTop: 12
  },
  errorText: {
    color: colors.error,
    fontSize: 14,
    marginBottom: 16
  },
  submitError: {
    color: colors.error,
    fontSize: 14,
    textAlign: "center",
    marginBottom: 16
  },
  submitButton: {
    marginTop: 16,
    marginBottom: 32
  },
  loginButton: {
    marginTop: 16,
    alignSelf: "center",
    width: 200
  },
  centeredView: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.5)"
  },
  modalView: {
    backgroundColor: "white",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: -2
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5
  },
  doneButton: {
    marginTop: 16,
    width: 200
    // backgroundColor: "red"
  },
  securitySection: {
    marginTop: 24,
    marginBottom: 16,
    backgroundColor: colors.lightGray,
    borderRadius: 12,
    padding: 16
  },
  securityHeaderContainer: {
    // flexDirection: "row",
    justifyContent: "space-between",
    // alignItems: "center",
    marginBottom: 16
  },
  securityTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text
  },
  refreshButton: {
    flexDirection: "row",
    alignItems: "center",
    // padding: 8,
    paddingTop: 10
  },
  refreshButtonText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "500",
    marginLeft: 4
  },
  toggleContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16
  },
  toggleTextContainer: {
    flex: 1,
    marginRight: 16
  },
  toggleLabel: {
    fontSize: 16,
    fontWeight: "500",
    color: colors.text
  },
  toggleDescription: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4
  },
  limitWarning: {
    backgroundColor: colors.lightGray,
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center"
  },
  limitWarningTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: colors.text,
    marginTop: 8,
    marginBottom: 8
  },
  limitWarningText: {
    fontSize: 14,
    color: colors.text,
    marginBottom: 16,
    lineHeight: 20,
    textAlign: "center"
  },
  upgradeButton: {
    backgroundColor: colors.primary,
    minWidth: 150
  },
  // Premium Modal Styles
  premiumModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center"
  },
  premiumModalContent: {
    backgroundColor: colors.background,
    borderRadius: 20,
    padding: 20,
    width: "90%",
    maxWidth: 400
  },
  premiumModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    position: "relative"
  },
  premiumModalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: colors.text,
    marginLeft: 12,
    flex: 1
  },
  closeButton: {
    padding: 4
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
  },
  // Location dropdown styles
  locationDropdown: {
    position: "absolute",
    top: 60,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 8,
    zIndex: 100,
    maxHeight: 180,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4
  },
  locationDropdownItem: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomColor: colors.border,
    borderBottomWidth: 1
  },
  locationDropdownText: {
    fontSize: 15,
    color: colors.text
  },
  locationDropdownLoading: {
    position: "absolute",
    top: 60,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 8,
    zIndex: 101,
    alignItems: "center",
    paddingVertical: 10
  }
})
