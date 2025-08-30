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
  Alert
} from "react-native"
import { useLocalSearchParams, useRouter, Stack } from "expo-router"
import { CustomHeader } from "@/components/CustomHeader"
import { Input } from "@/components/Input"
import { Button } from "@/components/Button"
import { colors } from "@/constants/colors"
import { useUserStore } from "@/store/userStore"
import { useEventsStore } from "@/store/eventsStore"
import { EventType } from "@/types"
import { Calendar, Camera, MapPin, ArrowLeft } from "lucide-react-native"
import * as ImagePicker from "expo-image-picker"
import { supabase } from "@/lib/supabase"

export default function EditEventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { user } = useUserStore()
  const { events, updateEvent } = useEventsStore()

  const event = events.find((e) => e.id === id)

  const [title, setTitle] = useState("")
  const [date, setDate] = useState("")
  const [type, setType] = useState<EventType | "">("")
  const [description, setDescription] = useState("")
  const [location, setLocation] = useState("")
  const [coverImage, setCoverImage] = useState<string | undefined>(undefined)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const eventTypes = Object.values(EventType)

  useEffect(() => {
    if (event) {
      setTitle(event.title)

      // Convert ISO date to MM/DD/YYYY
      const eventDate = new Date(event.date)
      const month = String(eventDate.getMonth() + 1).padStart(2, "0")
      const day = String(eventDate.getDate()).padStart(2, "0")
      const year = eventDate.getFullYear()
      setDate(`${month}/${day}/${year}`)

      setType(event.type)
      setDescription(event.description)
      setLocation(event.location || "")
      setCoverImage(event.coverImageUrl)
    }
  }, [event])

  if (!event) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Event not found</Text>
        <Button
          title="Go Back"
          onPress={() => router.back()}
          variant="outline"
          style={styles.backButton}
        />
      </View>
    )
  }

  const isHost = user && event.hostId === user.id

  if (!isHost) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>
          You don't have permission to edit this event
        </Text>
        <Button
          title="Go Back"
          onPress={() => router.back()}
          variant="outline"
          style={styles.backButton}
        />
      </View>
    )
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
        // Delete old image if it exists and is from Supabase
        if (coverImage && coverImage.includes('event-images')) {
          const oldFileName = coverImage.split('/').pop()
          if (oldFileName) {
            await supabase.storage.from('event-images').remove([oldFileName])
          }
        }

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

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!title.trim()) {
      newErrors.title = "Title is required"
    }

    if (!date.trim()) {
      newErrors.date = "Date is required"
    } else {
      // Simple date validation (MM/DD/YYYY)
      const dateRegex = /^(0[1-9]|1[0-2])\/(0[1-9]|[12][0-9]|3[01])\/\d{4}$/
      if (!dateRegex.test(date)) {
        newErrors.date = "Please enter a valid date (MM/DD/YYYY)"
      }
    }

    if (!type) {
      newErrors.type = "Event type is required"
    }

    if (!description.trim()) {
      newErrors.description = "Description is required"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = () => {
    if (!validateForm()) {
      return
    }

    setIsSubmitting(true)

    try {
      // Convert MM/DD/YYYY to ISO date string
      const [month, day, year] = date.split("/")
      const isoDate = `${year}-${month}-${day}T00:00:00Z`

      updateEvent(id, {
        title,
        date: isoDate,
        type: type as EventType,
        description,
        location: location || undefined,
        coverImageUrl: coverImage || undefined,
        coverImage: coverImage || undefined
      })

      Alert.alert("Success", "Event updated successfully", [
        {
          text: "OK",
          onPress: () => router.push(`/event/${id}`)
        }
      ])
    } catch (error) {
      console.error("Error updating event:", error)
      setErrors({ submit: "Failed to update event. Please try again." })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <Stack.Screen
        options={{
          ...CustomHeader({ title: "Edit Event", onBack: () => router.back() }),
          headerShown: true
        }}
      />

      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={100}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>

          <Text style={styles.title}>Edit Registry</Text>
          <Text style={styles.subtitle}>
            Update the details of your gift registry
          </Text>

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
                <Text style={styles.imagePlaceholderText}>
                  Change Cover Image
                </Text>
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

          <Input
            label="Event Date"
            placeholder="MM/DD/YYYY"
            value={date}
            onChangeText={setDate}
            error={errors.date}
            leftIcon={<Calendar size={20} color={colors.textSecondary} />}
          />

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

          <Input
            label="Location (Optional)"
            placeholder="Enter event location"
            value={location}
            onChangeText={setLocation}
            leftIcon={<MapPin size={20} color={colors.textSecondary} />}
          />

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
    padding: 20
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
    paddingVertical: 9,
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
    marginLeft: 8,
    fontWeight: "500"
  },
})
