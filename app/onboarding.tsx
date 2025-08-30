import React, { useState, useRef } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  Image, 
  TouchableOpacity, 
  FlatList, 
  Dimensions, 
  SafeAreaView,
  Platform,
  BackHandler
} from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@/components/Button';
import { colors } from '@/constants/colors';
import { useUserStore } from '@/store/userStore';
import { Gift, Search, PlusCircle, Users, Bell } from 'lucide-react-native';
import { triggerHaptic } from '@/utils/helpers';
import { useEffect } from 'react';

const { width } = Dimensions.get('window');

interface OnboardingSlide {
  id: string;
  title: string;
  description: string;
  image?: string;
  icon?: React.ReactNode;
}

const slides: OnboardingSlide[] = [
  {
    id: '1',
    title: 'Welcome to GiftSync',
    description: 'The easiest way to create and manage gift registries for all your special occasions.',
    icon: <Gift size={120} color={colors.primary} />
  },
  {
    id: '2',
    title: 'Create Registries',
    description: 'Create gift registries for weddings, birthdays, baby showers, and more.',
    icon: <PlusCircle size={120} color={colors.secondary} />
  },
  {
    id: '3',
    title: 'Share with Friends',
    description: 'Share your registry with friends and family with a simple code or link.',
    icon: <Users size={120} color={colors.accent} />
  },
  {
    id: '4',
    title: 'Find Registries',
    description: 'Join and contribute to registries created by your friends and family.',
    icon: <Search size={120} color={colors.premium} />
  },
  {
    id: '5',
    title: 'Get Notified',
    description: 'Receive notifications when someone claims a gift from your registry.',
    icon: <Bell size={120} color={colors.success} />
  }
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { setFirstTimeUser, isAuthenticated } = useUserStore();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  // Handle Android back button - prevent going back from onboarding
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      return true; // Prevent going back
    });

    return () => backHandler.remove();
  }, []);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthenticated, router]);

  const handleNext = () => {
    if (Platform.OS !== 'web') {
      try {
        triggerHaptic();
      } catch (error) {
        console.error("Error triggering haptic:", error);
      }
    }
    
    if (currentIndex < slides.length - 1) {
      flatListRef.current?.scrollToIndex({
        index: currentIndex + 1,
        animated: true
      });
    } else {
      handleGetStarted();
    }
  };

  const handleSkip = () => {
    if (Platform.OS !== 'web') {
      try {
        triggerHaptic();
      } catch (error) {
        console.error("Error triggering haptic:", error);
      }
    }
    
    handleGetStarted();
  };

  const handleGetStarted = () => {
    // Mark user as not first time anymore
    setFirstTimeUser(false);
    
    // Navigate to home after a short delay to ensure state is updated
    setTimeout(() => {
      router.replace('/');
    }, 100);
  };

  const renderItem = ({ item }: { item: OnboardingSlide }) => {
    return (
      <View style={styles.slide}>
        <View style={styles.imageContainer}>
          {item.image ? (
            <Image source={{ uri: item.image }} style={styles.image} />
          ) : (
            <View style={styles.iconContainer}>
              {item.icon}
            </View>
          )}
        </View>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.description}>{item.description}</Text>
      </View>
    );
  };

  const handleViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      setCurrentIndex(viewableItems[0].index);
    }
  }).current;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.skipContainer}>
        <TouchableOpacity onPress={handleSkip}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>
      
      <FlatList
        ref={flatListRef}
        data={slides}
        renderItem={renderItem}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        onViewableItemsChanged={handleViewableItemsChanged}
        viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
      />
      
      <View style={styles.paginationContainer}>
        {slides.map((_, index) => (
          <View
            key={index}
            style={[
              styles.paginationDot,
              index === currentIndex && styles.paginationDotActive
            ]}
          />
        ))}
      </View>
      
      <View style={styles.buttonContainer}>
        <Button
          title={currentIndex === slides.length - 1 ? "Get Started" : "Next"}
          onPress={handleNext}
          style={styles.button}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  skipContainer: {
    position: 'absolute',
    top: 16,
    right: 16,
    zIndex: 10,
  },
  skipText: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: '500',
  },
  slide: {
    width,
    alignItems: 'center',
    padding: 40,
    paddingTop: 80,
  },
  imageContainer: {
    marginBottom: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: 240,
    height: 240,
    resizeMode: 'contain',
  },
  iconContainer: {
    width: 240,
    height: 240,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 16,
  },
  description: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 24,
    lineHeight: 24,
  },
  paginationContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 40,
  },
  paginationDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.mediumGray,
    marginHorizontal: 6,
  },
  paginationDotActive: {
    backgroundColor: colors.primary,
    width: 20,
  },
  buttonContainer: {
    paddingHorizontal: 40,
    marginBottom: 40,
  },
  button: {
    width: '100%',
  },
});