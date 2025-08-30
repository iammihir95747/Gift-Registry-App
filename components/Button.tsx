import React from "react"
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  View,
  Platform
} from "react-native"
import { colors } from "@/constants/colors"

interface ButtonProps {
  title: string
  onPress: () => void
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger"
  size?: "small" | "medium" | "large"
  disabled?: boolean
  loading?: boolean
  icon?: React.ReactNode
  iconPosition?: "left" | "right"
  style?: ViewStyle
  textStyle?: TextStyle
}

export function Button({
  title,
  onPress,
  variant = "primary",
  size = "medium",
  disabled = false,
  loading = false,
  icon,
  iconPosition = "left",
  style,
  textStyle
}: ButtonProps) {
  const getButtonStyle = () => {
    switch (variant) {
      case "secondary":
        return styles.buttonSecondary
      case "outline":
        return styles.buttonOutline
      case "ghost":
        return styles.buttonGhost
      case "danger":
        return styles.buttonDanger
      default:
        return styles.buttonPrimary
    }
  }

  const getTextStyle = () => {
    switch (variant) {
      case "outline":
        return styles.textOutline
      case "ghost":
        return styles.textGhost
      case "secondary":
        return styles.textSecondary
      case "danger":
        return styles.textDanger
      default:
        return styles.textPrimary
    }
  }

  const getSizeStyle = () => {
    switch (size) {
      case "small":
        return styles.buttonSmall
      case "large":
        return styles.buttonLarge
      default:
        return styles.buttonMedium
    }
  }

  const getTextSizeStyle = () => {
    switch (size) {
      case "small":
        return styles.textSmall
      case "large":
        return styles.textLarge
      default:
        return styles.textMedium
    }
  }

  const getDisabledStyle = () => {
    if (variant === "outline") {
      return styles.buttonOutlineDisabled
    } else if (variant === "ghost") {
      return styles.buttonGhostDisabled
    } else {
      return styles.buttonDisabled
    }
  }

  const getDisabledTextStyle = () => {
    if (variant === "outline" || variant === "ghost") {
      return styles.textDisabledOutline
    } else {
      return styles.textDisabled
    }
  }

  const getSpinnerColor = () => {
    if (variant === "outline" || variant === "ghost") {
      return colors.primary
    } else {
      return colors.white
    }
  }

  const renderContent = () => {
    if (loading) {
      return <ActivityIndicator color={getSpinnerColor()} size="small" />
    }

    return (
      <View style={styles.contentContainer}>
        {icon && iconPosition === "left" && (
          <View style={styles.iconLeft}>{icon}</View>
        )}

        <Text
          style={[
            styles.text,
            getTextStyle(),
            getTextSizeStyle(),
            disabled ? getDisabledTextStyle() : null,
            textStyle
          ]}
        >
          {title}
        </Text>

        {icon && iconPosition === "right" && (
          <View style={styles.iconRight}>{icon}</View>
        )}
      </View>
    )
  }

  return (
    <TouchableOpacity
      style={[
        styles.button,
        getButtonStyle(),
        getSizeStyle(),
        disabled || loading ? getDisabledStyle() : null,
        style
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.7}
    >
      {renderContent()}
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    minHeight: 48,
    ...Platform.select({
      ios: {
        shadowColor: colors.text,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4
      },
      android: {
        elevation: 2,
        shadowColor: colors.text,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4
      },
      web: {
        boxShadow: "0px 2px 8px rgba(0, 0, 0, 0.1)",
        cursor: "pointer",
        transition: "all 0.2s ease"
      }
    })
  },
  contentContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center"
  },
  iconLeft: {
    marginRight: 8
  },
  iconRight: {
    marginLeft: 8
  },
  buttonPrimary: {
    backgroundColor: colors.primary
  },
  buttonSecondary: {
    backgroundColor: colors.secondary
  },
  buttonOutline: {
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: colors.primary,
    ...Platform.select({
      ios: {
        shadowOpacity: 0.05,
        shadowRadius: 2
      },
      android: {
        elevation: 1
      },
      web: {
        boxShadow: "0px 1px 4px rgba(0, 0, 0, 0.05)"
      }
    })
  },
  buttonGhost: {
    backgroundColor: "transparent",
    ...Platform.select({
      ios: {
        shadowOpacity: 0
      },
      android: {
        elevation: 0
      },
      web: {
        boxShadow: "none"
      }
    })
  },
  buttonDanger: {
    backgroundColor: colors.error
  },
  buttonDisabled: {
    backgroundColor: colors.mediumGray,
    ...Platform.select({
      ios: {
        shadowOpacity: 0.03
      },
      android: {
        elevation: 1
      },
      web: {
        boxShadow: "0px 1px 2px rgba(0, 0, 0, 0.05)"
      }
    })
  },
  buttonOutlineDisabled: {
    borderColor: colors.mediumGray,
    ...Platform.select({
      ios: {
        shadowOpacity: 0
      },
      android: {
        elevation: 0
      },
      web: {
        boxShadow: "none"
      }
    })
  },
  buttonGhostDisabled: {
    opacity: 0.5,
    ...Platform.select({
      ios: {
        shadowOpacity: 0
      },
      android: {
        elevation: 0
      },
      web: {
        boxShadow: "none"
      }
    })
  },
  buttonSmall: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    minHeight: 36,
    borderRadius: 8
  },
  buttonMedium: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    minHeight: 48,
    borderRadius: 12
  },
  buttonLarge: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    minHeight: 56,
    borderRadius: 16
  },
  text: {
    fontWeight: "600",
    textAlign: "center"
  },
  textPrimary: {
    color: colors.white
  },
  textSecondary: {
    color: colors.white
  },
  textOutline: {
    color: colors.primary
  },
  textGhost: {
    color: colors.primary
  },
  textDanger: {
    color: colors.white
  },
  textDisabled: {
    color: colors.white
  },
  textDisabledOutline: {
    color: colors.mediumGray
  },
  textSmall: {
    fontSize: 14
  },
  textMedium: {
    fontSize: 16
  },
  textLarge: {
    fontSize: 18
  }
})
