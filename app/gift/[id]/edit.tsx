import React, { useState, useEffect } from "react"
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  Platform,
  KeyboardAvoidingView,
  Switch,
  TextInput,
  Alert
} from "react-native"
import { useLocalSearchParams, useRouter, Stack } from "expo-router"
import { Input } from "@/components/Input"
import { Button } from "@/components/Button"
import { colors } from "@/constants/colors"
import { useUserStore } from "@/store/userStore"
import { useEventsStore } from "@/store/eventsStore"
import {
  Camera,
  DollarSign,
  Link as LinkIcon,
  Tag,
  Info,
  Users
} from "lucide-react-native"
import * as ImagePicker from "expo-image-picker"
import { CustomHeader } from "@/components/CustomHeader"
import { supabase, pickAndUploadImage, getPublicImageUrl } from "@/lib/supabase"

export default function EditGiftScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { user } = useUserStore()
  const { events, gifts, updateGift } = useEventsStore()

  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [price, setPrice] = useState("")
  const [link, setLink] = useState("")
  const [image, setImage] = useState<string | undefined>(undefined)
  const [imageKey, setImageKey] = useState(0)
  const [priority, setPriority] = useState<"high" | "medium" | "low">("medium")
  const [allowMultipleClaims, setAllowMultipleClaims] = useState(false)
  const [maxClaims, setMaxClaims] = useState("")
  const [allowCollaborativeBuying, setAllowCollaborativeBuying] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const gift = gifts.find((g) => g.id === id)
  const event = gift ? events.find((e) => e.id === gift.eventId) : undefined
  const isHost = user && event && user.id === event.hostId

  useEffect(() => {
    if (gift) {
      setName(gift.name ?? "")
      setDescription(gift.description ?? "")
      setPrice(
        gift.price !== undefined && gift.price !== null
          ? gift.price.toString()
          : ""
      )
      setLink(gift.link ?? "")
      setImage(gift.imageUrl || gift.image)
      setPriority(gift.priority ?? "medium")
      setAllowMultipleClaims(Boolean(gift.allowMultipleClaims))
      setMaxClaims(
        gift.maxClaims !== undefined && gift.maxClaims !== null
          ? gift.maxClaims.toString()
          : ""
      )
      setAllowCollaborativeBuying(Boolean(gift.allowCollaborativeBuying))
    }
  }, [gift])

  const pickImage = async () => {
    if (!user) return
    
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5
      })

      if (!result.canceled) {
        const asset = result.assets[0]
        const fileName = `gift-${user.id}-${Date.now()}.jpg`
        
        // Check auth first
        const { data: { session } } = await supabase.auth.getSession()
        if (!session) {
          Alert.alert('Error', 'Please log in again')
          return
        }

        const response = await fetch(asset.uri)
        const arrayBuffer = await response.arrayBuffer()

        const { error } = await supabase.storage
          .from('giftregistry')
          .upload(fileName, arrayBuffer, {
            upsert: true,
            contentType: 'image/jpeg'
          })

        if (!error) {
          const publicUrl = `https://hynejcpugcdaolbyrwhy.supabase.co/storage/v1/object/public/giftregistry/${fileName}`
          setImage(publicUrl)
          setImageKey(prev => prev + 1)
        } else {
          console.error('Upload error:', error)
          Alert.alert('Upload failed', error?.message || 'Please try again')
        }
      }
    } catch (error) {
      console.error('Image error:', error)
      Alert.alert('Error', 'Failed to upload image')
    }
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!name.trim()) {
      newErrors.name = "Gift name is required"
    }

    if (allowCollaborativeBuying && !price.trim()) {
      newErrors.price = "Price is required for collaborative gifts"
    } else if (
      price.trim() &&
      (isNaN(parseFloat(price)) || parseFloat(price) <= 0)
    ) {
      newErrors.price = "Price must be a valid number greater than 0"
    }

    if (allowMultipleClaims && maxClaims.trim() !== "") {
      const maxClaimsNum = parseInt(maxClaims, 10)
      if (isNaN(maxClaimsNum) || maxClaimsNum <= 0) {
        newErrors.maxClaims =
          "Maximum claims must be a valid number greater than 0"
      }
    }

    if (allowMultipleClaims && allowCollaborativeBuying) {
      newErrors.collaborative =
        "A gift cannot allow both multiple claims and collaborative buying"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!user || !gift || !event) {
      router.replace("/")
      return
    }

    if (!isHost) {
      router.replace(`/event/${gift.eventId}`)
      return
    }

    if (!validateForm()) {
      return
    }

    setIsSubmitting(true)

    try {
      // Check for potential data loss warnings before saving
      let proceedWithSave = true;

      if (!allowMultipleClaims && gift.claims && gift.claims.length > 1) {
        const shouldProceed = await new Promise((resolve) => {
          Alert.alert(
            "Warning",
            "This gift has multiple claims. Disabling multiple claims will keep only the first claim. Continue?",
            [
              { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
              { text: "Continue", onPress: () => resolve(true) }
            ]
          )
        })
        proceedWithSave = shouldProceed as boolean;
      }

      if (!allowCollaborativeBuying && gift.contributions && gift.contributions.length > 0) {
        const shouldProceed = await new Promise((resolve) => {
          Alert.alert(
            "Warning",
            "This gift has contributions. Disabling collaborative buying will remove all contributions. Continue?",
            [
              { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
              { text: "Continue", onPress: () => resolve(true) }
            ]
          )
        })
        proceedWithSave = shouldProceed as boolean;
      }

      if (!proceedWithSave) {
        setIsSubmitting(false)
        return
      }

      const updatedGift: any = {
        name,
        description: description.trim() || undefined,
        price: price.trim() ? parseFloat(price) : undefined,
        link: link.trim() || undefined,
        url: link.trim() || undefined,
        imageUrl: image,
        image: image,
        updatedAt: new Date().toISOString(),
        priority,
        allowMultipleClaims,
        maxClaims:
          allowMultipleClaims && maxClaims.trim() !== ""
            ? parseInt(maxClaims, 10)
            : undefined,
        allowCollaborativeBuying
      }

      // Clean up data based on switches
      if (!allowMultipleClaims) {
        if (gift.claims && gift.claims.length > 1) {
          const firstClaim = gift.claims[0]
          updatedGift.claims = [firstClaim]
          updatedGift.claimedBy = firstClaim?.userId
          updatedGift.claimedAt = firstClaim?.claimedAt
          updatedGift.purchased = firstClaim?.purchased || false
        }
        updatedGift.maxClaims = undefined;
      }

      if (!allowCollaborativeBuying) {
        updatedGift.contributions = []
      }

      await updateGift(gift.id, updatedGift)
      
      Alert.alert("Success", "Gift updated successfully", [
        {
          text: "OK",
          onPress: () => router.push(`/gift/${gift.id}`)
        }
      ])
    } catch (error) {
      console.error("Error updating gift:", error)
      setErrors({ submit: "Failed to update gift. Please try again." })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!gift || !event) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Gift not found.</Text>
        <Button title="Go Back" onPress={() => router.back()} />
      </View>
    )
  }

  if (!isHost) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Only the event host can edit gifts.</Text>
        <Button title="Go Back" onPress={() => router.replace(`/event/${gift.eventId}`)} />
      </View>
    )
  }

  return (
    <>
      <Stack.Screen
        options={{
          ...CustomHeader({ title: "Edit Gift", onBack: () => router.canGoBack() ? router.back() : router.replace('/') }),
          headerShown: true
        }}
      />

      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={100}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Text style={styles.title}>Edit Gift</Text>
          <Text style={styles.subtitle}>
            Update the details of your gift for {event.title}
          </Text>

          <TouchableOpacity
            style={styles.imagePickerContainer}
            onPress={pickImage}
            activeOpacity={0.8}
          >
            {image ? (
              <Image 
                source={{ uri: image }} 
                style={styles.coverImage} 
                key={`image-${imageKey}`}
              />
            ) : (
              <View style={styles.imagePlaceholder}>
                <Camera size={32} color={colors.mediumGray} />
                <Text style={styles.imagePlaceholderText}>
                  Change Gift Image
                </Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Inputs */}
          <Input
            label="Gift Name"
            placeholder="Enter gift name"
            value={name}
            onChangeText={setName}
            error={errors.name}
          />

          <Input
            label="Description (Optional)"
            placeholder="Describe the gift"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />

          <Input
            label={allowCollaborativeBuying ? "Price (Required)" : "Price (Optional)"}
            placeholder="0.00"
            value={price}
            onChangeText={setPrice}
            keyboardType="decimal-pad"
            error={errors.price}
            leftIcon={<DollarSign size={20} color={colors.textSecondary} />}
          />

          <Input
            label="Link (Optional)"
            placeholder="Enter product URL"
            value={link}
            onChangeText={setLink}
            autoCapitalize="none"
            keyboardType="url"
            leftIcon={<LinkIcon size={20} color={colors.textSecondary} />}
          />

          {/* Priority */}
          <Text style={styles.label}>Priority</Text>
          <View style={styles.priorityContainer}>
            <TouchableOpacity
              style={[
                styles.priorityButton,
                priority === "high" && styles.highPriorityButton
              ]}
              onPress={() => setPriority("high")}
            >
              <Text style={[styles.priorityButtonText, priority === "high" && styles.priorityButtonTextSelected]}>
                High
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.priorityButton,
                priority === "medium" && styles.mediumPriorityButton
              ]}
              onPress={() => setPriority("medium")}
            >
              <Text style={[styles.priorityButtonText, priority === "medium" && styles.priorityButtonTextSelected]}>
                Medium
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.priorityButton,
                priority === "low" && styles.lowPriorityButton
              ]}
              onPress={() => setPriority("low")}
            >
              <Text style={[styles.priorityButtonText, priority === "low" && styles.priorityButtonTextSelected]}>
                Low
              </Text>
            </TouchableOpacity>
          </View>

          {/* Multiple Claims Switch */}
          <View style={styles.switchContainer}>
            <View style={styles.switchLabelContainer}>
              <Users size={20} color={colors.textSecondary} />
              <Text style={styles.switchLabel}>Allow Multiple Claims</Text>
              <TouchableOpacity
                onPress={() => Alert.alert("Multiple Claims", "Allows multiple people to claim this gift. E.g., for gift cards or group gifts.")}
                style={styles.infoButton}
              >
                <Info size={16} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <Switch
              value={allowMultipleClaims}
              onValueChange={setAllowMultipleClaims}
              trackColor={{ false: colors.lightGray, true: colors.primary }}
              thumbColor={colors.white}
            />
          </View>
          {allowMultipleClaims && (
            <View style={styles.maxClaimsContainer}>
              <Text style={styles.maxClaimsLabel}>Maximum Claims (Optional)</Text>
              <TextInput
                style={styles.maxClaimsInput}
                placeholder="Unlimited"
                keyboardType="numeric"
                value={maxClaims}
                onChangeText={setMaxClaims}
              />
              {errors.maxClaims && <Text style={styles.errorText}>{errors.maxClaims}</Text>}
            </View>
          )}

          {/* Collaborative Buying Switch */}
          <View style={styles.switchContainer}>
            <View style={styles.switchLabelContainer}>
              <Tag size={20} color={colors.textSecondary} />
              <Text style={styles.switchLabel}>Allow Collaborative Buying</Text>
              <TouchableOpacity
                onPress={() => Alert.alert("Collaborative Buying", "Allows multiple people to contribute funds towards a gift with a specified price.")}
                style={styles.infoButton}
              >
                <Info size={16} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <Switch
              value={allowCollaborativeBuying}
              onValueChange={setAllowCollaborativeBuying}
              trackColor={{ false: colors.lightGray, true: colors.primary }}
              thumbColor={colors.white}
            />
          </View>

          {errors.collaborative && (
            <Text style={styles.errorText}>{errors.collaborative}</Text>
          )}

          {errors.submit && (
            <Text style={styles.submitError}>{errors.submit}</Text>
          )}

          <View style={styles.buttonContainer}>
            <Button
              title="Cancel"
              onPress={() => router.back()}
              variant="outline"
              style={[styles.cancelButton, { backgroundColor: 'white' }]}
              textStyle={{ color: 'black' }}
            />

            <Button
              title="Save Changes"
              onPress={handleSubmit}
              loading={isSubmitting}
              disabled={isSubmitting}
              style={styles.saveButton}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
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
    marginBottom: 24
  },
  imagePickerContainer: {
    width: "100%",
    height: Platform.OS === 'android' ? 180 : 200,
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
  textArea: {
    height: 80,
    textAlignVertical: "top",
    paddingTop: 12
  },
  label: {
    fontSize: 16,
    fontWeight: "500",
    color: colors.text,
    marginBottom: 8
  },
  priorityContainer: {
    flexDirection: "row",
    marginBottom: 16,
    gap: 8
  },
  priorityButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: colors.lightGray,
    alignItems: "center"
  },
  priorityButtonSelected: {
    backgroundColor: colors.primary
  },
  highPriorityButton: {
    backgroundColor: colors.error
  },
  mediumPriorityButton: {
    backgroundColor: colors.warning
  },
  lowPriorityButton: {
    backgroundColor: colors.success
  },
  priorityButtonText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: "500"
  },
  priorityButtonTextSelected: {
    color: "white"
  },
  switchContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    paddingVertical: 8
  },
  switchLabelContainer: {
    flexDirection: "row",
    alignItems: "center"
  },
  switchLabel: {
    fontSize: 16,
    fontWeight: "500",
    color: colors.text
  },
  infoButton: {
    marginLeft: 8,
    padding: 4
  },
  maxClaimsContainer: {
    marginBottom: 16
  },
  maxClaimsLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
    marginBottom: 8
  },
  maxClaimsInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.background
  },
  errorText: {
    color: colors.error,
    fontSize: 14,
    marginTop: 4
  },
  submitError: {
    color: colors.error,
    fontSize: 14,
    textAlign: "center",
    marginBottom: 16
  },
  submitError: {
    color: colors.error,
    fontSize: 14,
    textAlign: "center",
    marginBottom: 16
  },
  buttonContainer: {
    flexDirection: "row",
    marginTop: 16,
    marginBottom: 32,
    gap: 12
  },
  cancelButton: {
    flex: 1
  },
  saveButton: {
    flex: 1
  },
  backButton: {
    alignSelf: "center",
    minWidth: 120
  }
});