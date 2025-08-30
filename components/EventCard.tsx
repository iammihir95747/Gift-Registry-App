import React from "react"
import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  ViewStyle,
  Platform,
  Pressable,
  Alert
} from "react-native"
import { useRouter } from "expo-router"
import { colors } from "@/constants/colors"
import { Event } from "@/types"
import { formatDate, isDatePast, getTimeRemaining } from "@/utils/helpers"
import { Calendar, MapPin, Lock, Gift, Trash2 } from "lucide-react-native"

interface EventCardProps {
  event: Event
  style?: ViewStyle
  onPress?: () => void
  showRemoveButton?: boolean
  onRemove?: () => void
}

export function EventCard({ event, style, onPress, showRemoveButton, onRemove }: EventCardProps) {
  const router = useRouter()

  const handlePress = () => {
    if (onPress) {
      onPress()
    } else {
      router.push(`/event/${event.id}`)
    }
  }

  const isPast = isDatePast(event.date)
  const timeRemaining = getTimeRemaining(event.date)

  // Use Pressable on Android for better touch feedback
  const TouchableComponent =
    Platform.OS === "android" ? Pressable : TouchableOpacity

  return (
    <TouchableComponent
      style={({ pressed }) => [
        styles.container,
        style,
        Platform.OS === "android" && pressed ? styles.containerPressed : null
      ]}
      onPress={handlePress}
      android_ripple={
        Platform.OS === "android" ? { color: "rgba(0, 0, 0, 0.05)" } : undefined
      }
    >
      <View style={styles.imageWrapper}>
        {event.coverImageUrl ? (
          <Image
            source={{ uri: event.coverImageUrl.startsWith('http') ? event.coverImageUrl : `https://hynejcpugcdaolbyrwhy.supabase.co/storage/v1/object/public/event-images/${event.coverImageUrl}` }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Gift size={48} color={colors.mediumGray} />
          </View>
        )}
      </View>

      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title} numberOfLines={1}>
            {event.title}
          </Text>
          {event.isPrivate && <Lock size={16} color={colors.textSecondary} />}
        </View>

        <View style={styles.detailsContainer}>
          <View style={styles.detail}>
            <Calendar
              size={14}
              color={colors.textSecondary}
              style={styles.icon}
            />
            <Text style={styles.detailText} numberOfLines={1}>
              {formatDate(event.date)}
            </Text>
          </View>

          {event.location && (
            <View style={styles.detail}>
              <MapPin
                size={14}
                color={colors.textSecondary}
                style={styles.icon}
              />
              <Text style={styles.detailText} numberOfLines={1}>
                {event.location}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.footer}>
          <View style={styles.badgeContainer}>
            <View
              style={[
                styles.badge,
                isPast ? styles.badgePast : styles.badgeUpcoming
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  isPast ? styles.badgeTextPast : styles.badgeTextUpcoming
                ]}
              >
                {isPast ? "Past" : timeRemaining}
              </Text>
            </View>

            <View style={[styles.badge, styles.badgeType]}>
              <Text style={styles.badgeTextType}>{event.eventType}</Text>
            </View>
          </View>

          {showRemoveButton && onRemove && (
            <TouchableOpacity
              style={styles.removeButton}
              onPress={() => {
                Alert.alert(
                  'Remove Registry',
                  `Are you sure you want to stop participating in "${event.title}"?`,
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Remove', style: 'destructive', onPress: onRemove }
                  ]
                )
              }}
            >
              <Trash2 size={16} color={colors.error} />
              <Text style={styles.removeButtonText}>Remove</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </TouchableComponent>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.white,
    borderRadius: 12,
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: colors.secondary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8
      },
      android: {
        elevation: 3,
        shadowColor: colors.text,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 3
      },
      web: {
        boxShadow: "0px 2px 8px rgba(0, 0, 0, 0.1)"
      }
    }),
    marginBottom: 16
  },
  containerPressed: {
    opacity: 0.95
  },
  imageWrapper: {
    width: "100%",
    height: 227, // Increased height for a larger image
    backgroundColor: colors.lightGray,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden"
  },
  image: {
    width: "100%",
    height: "100%",
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  imagePlaceholder: {
    backgroundColor: colors.lightGray,
    justifyContent: "center",
    alignItems: "center"
  },
  content: {
    padding: 16
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    flex: 1
  },
  detailsContainer: {
    marginBottom: 12
  },
  detail: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4
  },
  icon: {
    marginRight: 6
  },
  detailText: {
    fontSize: 14,
    color: colors.textSecondary,
    flex: 1
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  badgeContainer: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    flex: 1
  },
  removeButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: colors.lightGray,
    gap: 4
  },
  removeButtonText: {
    fontSize: 12,
    color: colors.error,
    fontWeight: "500"
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4
  },
  badgeUpcoming: {
    backgroundColor: colors.success
  },
  badgePast: {
    backgroundColor: colors.lightGray
  },
  badgeType: {
    backgroundColor: colors.primaryLight
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "500"
  },
  badgeTextUpcoming: {
    color: colors.white
  },
  badgeTextPast: {
    color: colors.textSecondary
  },
  badgeTextType: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "500"
  }
})
