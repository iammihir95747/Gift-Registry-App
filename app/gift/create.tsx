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
  Alert,
  StatusBar
} from "react-native"
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRouter, useLocalSearchParams, Stack } from "expo-router"
import { Input } from "@/components/Input"
import { Button } from "@/components/Button"
import { CustomHeader } from "@/components/CustomHeader"
import { colors } from "@/constants/colors"
import { useUserStore } from "@/store/userStore"
import { useEventsStore } from "@/store/eventsStore"
import { generateId } from "@/utils/helpers"
import { Camera, DollarSign } from "lucide-react-native"
import * as ImagePicker from "expo-image-picker"
import { supabase } from "@/lib/supabase"

export default function CreateGiftScreen() {
  const router = useRouter()
  const { eventId } = useLocalSearchParams<{ eventId: string }>()
  const { user } = useUserStore()
  const { addGift, events } = useEventsStore()

  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [price, setPrice] = useState("")
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const event = events.find(e => e.id === eventId)

  useEffect(() => {
    if (!eventId || !event) {
      Alert.alert("Error", "Event not found", [
        { text: "OK", onPress: () => router.back() }
      ])
    }
  }, [eventId, event])

  const resetForm = () => {
    setName("")
    setDescription("")
    setPrice("")
    setImageUrl(undefined)
    setErrors({})
  }

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7
      })

      if (!result.canceled) {
        const asset = result.assets[0]
        const fileName = `${user.id}-gift-${Date.now()}.jpg`
        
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
          setImageUrl(publicUrl)
        } else {
          Alert.alert('Upload failed', error.message)
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to upload image')
    }
  }



  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!name.trim()) {
      newErrors.name = "Gift name is required"
    }

    if (!description.trim()) {
      newErrors.description = "Description is required"
    }

    if (!price.trim()) {
      newErrors.price = "Price is required"
    } else if (isNaN(parseFloat(price)) || parseFloat(price) <= 0) {
      newErrors.price = "Please enter a valid price"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!user || !eventId || !event) {
      Alert.alert("Error", "Missing required information")
      return
    }

    if (!validateForm()) {
      return
    }

    setIsSubmitting(true)

    try {
      const newGift = {
        id: generateId(),
        eventId,
        name,
        description,
        price: parseFloat(price),
        imageUrl: imageUrl || undefined,
        image: imageUrl || undefined,
        createdAt: new Date().toISOString(),
        claimedBy: null,
        purchased: false,
        allowMultipleClaims: false,
        claims: [],
        contributions: []
      }

      await addGift(newGift)
      
      Alert.alert("Success", "Gift added successfully!", [
        {
          text: "OK",
          onPress: () => router.back()
        }
      ])
    } catch (error) {
      console.error("Error creating gift:", error)
      Alert.alert("Error", "Failed to create gift. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!user) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Please log in to add a gift.</Text>
        <Button
          title="Log In"
          onPress={() => router.push("/login")}
          style={styles.loginButton}
        />
      </View>
    )
  }

  if (!event) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Event not found.</Text>
        <Button
          title="Go Back"
          onPress={() => router.back()}
          style={styles.loginButton}
        />
      </View>
    )
  }

  return (
    <>
      <Stack.Screen
        options={{
          ...CustomHeader({ 
            title: "Add Gift", 
            onBack: () => router.canGoBack() ? router.back() : router.replace('/') 
          }),
          headerShown: true
        }}
      />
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
        <Text style={styles.title}>Add New Gift</Text>
        <Text style={styles.subtitle}>
          Add a gift to {event.title}
        </Text>

        <TouchableOpacity
          style={styles.imagePickerContainer}
          onPress={pickImage}
          activeOpacity={0.8}
        >
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.coverImage} />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Camera size={32} color={colors.mediumGray} />
              <Text style={styles.imagePlaceholderText}>Add Gift Image</Text>
            </View>
          )}
        </TouchableOpacity>

        <Input
          label="Gift Name"
          placeholder="Enter gift name"
          value={name}
          onChangeText={setName}
          error={errors.name}
        />

        <Input
          label="Price"
          placeholder="Enter price (e.g. 25.99)"
          value={price}
          onChangeText={setPrice}
          error={errors.price}
          keyboardType="decimal-pad"
          leftIcon={<DollarSign size={20} color={colors.textSecondary} />}
        />

        <Input
          label="Description"
          placeholder="Describe the gift"
          value={description}
          onChangeText={setDescription}
          error={errors.description}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          style={styles.textArea}
        />

        <Button
          title="Add Gift"
          onPress={handleSubmit}
          loading={isSubmitting}
          disabled={isSubmitting}
          style={styles.submitButton}
        />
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
    paddingBottom: 32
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
  textArea: {
    height: 100,
    textAlignVertical: "top",
    paddingTop: 12
  },
  errorText: {
    color: colors.error,
    fontSize: 18,
    textAlign: "center",
    marginTop: 24,
    marginBottom: 16
  },
  submitButton: {
    marginTop: 24,
    marginBottom: 32
  },
  loginButton: {
    marginTop: 16,
    alignSelf: "center",
    width: 200
  }
})
