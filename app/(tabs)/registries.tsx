import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, TextInput, TouchableOpacity, SafeAreaView, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { EventCard } from '@/components/EventCard';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/Button';
import { colors } from '@/constants/colors';
import { useUserStore } from '@/store/userStore';
import { useEventsStore } from '@/store/eventsStore';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { Gift, Search, X, RefreshCw, Trash2 } from 'lucide-react-native';

export default function RegistriesScreen() {
  const router = useRouter();
  const { user } = useUserStore();
  const { events, gifts, syncWithSupabase, removeParticipation } = useEventsStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  // Auto sync with Supabase (no manual refresh, no syncing label)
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

  const participatingEvents = user 
    ? events.filter(event => {
        if (event.hostId === user.id) return false; // Don't show own events
        
        const eventGifts = gifts.filter(gift => gift.eventId === event.id);
        
        // Check if user has any participation in this event
        const hasParticipation = eventGifts.some(gift => {
          // Check legacy claim
          if (gift.claimedBy === user.id) return true;
          
          // Check new claims structure
          if (gift.claims && gift.claims.some(claim => claim.userId === user.id)) return true;
          
          // Check contributions
          if (gift.contributions && gift.contributions.some(contribution => contribution.userId === user.id)) return true;
          
          return false;
        });
        
        return hasParticipation;
      })
    : [];

  const filteredEvents = searchQuery
    ? participatingEvents.filter(event => 
        event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (event.eventType && event.eventType.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (event.type && event.type.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (event.code && event.code.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : participatingEvents;

  const navigateToJoin = () => {
    console.log('Navigating to join page...');
    router.push('/join');
  };

  const clearSearch = () => {
    setSearchQuery('');
  };

  const handleSearchCode = async () => {
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    
    try {
      await syncWithSupabase();
    } catch (error) {
      console.error('Sync error:', error);
    }
    
    // Extract code from URL if it's a link
    let code = searchQuery.trim();
    if (code.includes('?code=')) {
      code = code.split('?code=')[1].split('&')[0];
    } else if (code.includes('/event/')) {
      const eventId = code.split('/event/')[1].split('?')[0];
      const event = events.find(e => e.id === eventId);
      if (event) {
        router.push(`/event/${eventId}`);
        setIsSearching(false);
        return;
      }
    }
    
    // Search for event by code (case insensitive)
    const event = events.find(e => e.code && e.code.toUpperCase() === code.toUpperCase());
    if (event) {
      router.push(`/event/${event.id}`);
    } else {
      Alert.alert('Registry Not Found', `No registry found with code: ${code.toUpperCase()}`);
    }
    
    setIsSearching(false);
  };

  if (!user && !isDeleting) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <EmptyState
          title="Login Required"
          message="Please log in to view your registries."
          buttonTitle="Log In"
          onButtonPress={() => router.push('/login')}
          icon={<Gift size={64} color={colors.primary} />}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder="Search or paste registry code/link..."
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
          <TouchableOpacity onPress={handleSearchCode} style={styles.searchButton} disabled={isSearching}>
            {isSearching ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Search size={20} color={colors.primary} />
            )}
          </TouchableOpacity>
        </View>

        {participatingEvents.length > 0 ? (
          <View style={styles.contentContainer}>
            <FlatList
              data={filteredEvents}
              renderItem={({ item }) => {
                const isHost = user && item.hostId === user.id
                const handleDeleteRegistry = async () => {
                  Alert.alert(
                    "Leave Registry",
                    `Are you sure you want to leave "${item.title}"? This will remove all your claims and contributions.`,
                    [
                      { text: "Cancel", style: "cancel" },
                      {
                        text: "Leave",
                        style: "destructive",
                        onPress: async () => {
                          try {
                            setIsDeleting(true)
                            await removeParticipation(item.id, user.id)
                          } catch (error) {
                            console.error('Error removing registry:', error)
                            Alert.alert('Error', 'Failed to leave registry. Please try again.')
                          } finally {
                            setIsDeleting(false)
                          }
                        }
                      }
                    ]
                  )
                }
                
                return (
                  <EventCard 
                    event={item} 
                    style={styles.eventCard}
                    showRemoveButton={!isHost}
                    onRemove={handleDeleteRegistry}
                  />
                )
              }}
              keyExtractor={(item) => item.id}
              contentContainerStyle={[styles.listContent, { paddingBottom: 120 }]}
              showsVerticalScrollIndicator={false}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
              ListEmptyComponent={
                <View style={styles.emptySearchContainer}>
                  <Text style={styles.emptySearchText}>No registries match your search.</Text>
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
                title="Join Another Registry"
                onPress={navigateToJoin}
                variant="primary"
                icon={<Gift size={18} color="white" />}
                iconPosition="left"
              />
            </View>
          </View>
        ) : (
          <EmptyState
            title="No Registries Found"
            message="You haven't joined any gift registries yet. Join one to start contributing!"
            buttonTitle="Join a Registry"
            onButtonPress={navigateToJoin}
            icon={<Gift size={64} color={colors.primary} />}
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
    paddingBottom: Platform.OS === 'android' ? 0 : undefined,
  },
  contentContainer: {
    flex: 1,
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
  refreshButton: {
    width: 46,
    height: 46,
    borderRadius: 10,
    backgroundColor: colors.lightGray,
    justifyContent: 'center',
    alignItems: 'center',
  },
  syncingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    backgroundColor: colors.lightGray,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 8,
  },
  syncingText: {
    marginLeft: 8,
    color: colors.textSecondary,
    fontSize: 14,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
  },
  eventCard: {
    marginBottom: 0, // We'll use separator instead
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
  keyboardContainer: {
    flex: 1,
  },
  joinButtonContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'android' ? 70 : 90,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});