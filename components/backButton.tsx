import { useNavigation } from "@react-navigation/native"
import { ChevronLeft } from "lucide-react-native"
import { TouchableOpacity, View, Text, StyleSheet, Platform, StatusBar } from "react-native"

export function CustomHeader({ onPress, style }: { onPress?: () => void; style?: any }) {
  const navigation = useNavigation()

  // Use passed onPress or default to navigation.goBack
  const handlePress = onPress ? onPress : () => navigation.goBack()

  return (
    <View style={[styles.headerContainer, style]}>
      <TouchableOpacity style={styles.button} onPress={handlePress} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
        <ChevronLeft size={24} color="#000" />
        <Text style={styles.backText}>Back</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  headerContainer: {
    width: "100%",
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight || 0 : 0,
    backgroundColor: "transparent",
    // You can set a zIndex if needed for overlaying
    zIndex: 10,
  },
  button: {
    marginLeft:-5,
    marginTop:-40,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
  },
  backText: {
    marginLeft: 0,
    fontSize: 18,
    color: "#000",
    fontWeight: "500",
  },
})
