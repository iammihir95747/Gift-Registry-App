import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, TextInput, TouchableOpacity, SafeAreaView, Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { GiftCard } from '@/components/GiftCard';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/Button';
import { colors } from '@/constants/colors';
import { useUserStore } from '@/store/userStore';
import { useEventsStore } from '@/store/eventsStore';
import { Gift, Search, X, ShoppingBag } from 'lucide-react-native';

export default function GiftsScreen() {
  const router = useRouter();
  const { user } = useUserStore();
  const { events, gifts, syncWithSupabase } = useEventsStore();
  const [searchQuery, setSearchQuery] = useState('');

  // Auto sync with Supabase
  useEffect(() => {
    const performSync = async () => {
      try {
        await syncWithSupabase();
      } catch (error) {
        console.error("Error syncing with Supabase:", error);
      }
    };
    performSync();
    const interval = setInterval(performSync, 30000);
    return () => clearInterval(interval);
  }, []);

  const userGifts = user 
    ? gifts.filter(gift => {
        // Check if user has claimed this gift
        const isClaimedByUser = gift.claimedBy === user.id || 
          (gift.claims && gift.claims.some(claim => claim.userId === user.id));
        
        // Check if user has contributed to this gift
        const hasContributed = gift.contributions && 
          gift.contributions.some(contribution => contribution.userId === user.id);
        
        return isClaimedByUser || hasContributed;
      })
    : [];

  const filteredGifts = searchQuery
    ? userGifts.filter(gift => 
        gift.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (gift.description && gift.description.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : userGifts;

  const navigateToJoin = () => {
    router.push('/join');
  };

  const clearSearch = () => {
    setSearchQuery('');
  };

  if (!user) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <EmptyState
          title="Login Required"
          message="Please log in to view your gifts."
          buttonTitle="Log In"
          onButtonPress={() => router.push('/login')}
          icon={<ShoppingBag size={64} color={colors.primary} />}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Search size={20} color={colors.textSecondary} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search gifts..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor={colors.textSecondary}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={clearSearch} style={styles.clearButton}>
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {userGifts.length > 0 ? (
          <View style={styles.contentContainer}>
            <FlatList
              data={filteredGifts}
              renderItem={({ item }) => {
                const event = events.find(e => e.id === item.eventId);
                return (
                  <View style={styles.giftItemContainer}>
                    <GiftCard gift={item} />
                    {event && (
                      <TouchableOpacity
                        style={styles.eventInfo}
                        onPress={() => router.push(`/event/${event.id}`)}
                      >
                        <Text style={styles.eventInfoText}>From: {event.title}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                );
              }}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
              ListEmptyComponent={
                <View style={styles.emptySearchContainer}>
                  <Text style={styles.emptySearchText}>No gifts match your search.</Text>
                  <Button
                    title="Clear Search"
                    onPress={clearSearch}
                    variant="outline"
                    style={styles.clearSearchButton}
                  />
                </View>
              }
            />
            
            <View style={styles.joinButtonContainer}>
              <Button
                title="Join a Registry"
                onPress={navigateToJoin}
                variant="primary"
                icon={<Gift size={18} color="white" />}
                iconPosition="left"
              />
            </View>
          </View>
        ) : (
          <EmptyState
            title="No Gifts Found"
            message="You haven't claimed or contributed to any gifts yet. Join a registry to start!"
            buttonTitle="Join a Registry"
            onButtonPress={navigateToJoin}
            icon={<ShoppingBag size={64} color={colors.primary} />}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  contentContainer: {
    flex: 1,
    position: 'relative',
  },
  searchContainer: {
    padding: 16,
    paddingBottom: 12,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.lightGray,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
    marginRight: 8,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 46,
    fontSize: 16,
    color: colors.text,
  },
  clearButton: {
    padding: 6,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 100,
  },
  giftItemContainer: {
    marginBottom: 0,
  },
  eventInfo: {
    backgroundColor: colors.lightGray,
    padding: 8,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    marginTop: -8,
  },
  eventInfoText: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  separator: {
    height: 12,
  },
  emptySearchContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySearchText: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 16,
  },
  clearSearchButton: {
    minWidth: 120,
  },
  joinButtonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 3,
    // Add extra margin at the bottom for Android so button is not hidden by nav bar/footer
    marginBottom: Platform.OS === 'android' ? 20 : 0,
    // Add a little margin at the top so button is not flush with the top border
    marginTop: 8,
  },
});