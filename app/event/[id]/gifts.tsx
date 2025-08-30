import React, { useState } from "react"
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  ScrollView,
  Platform
} from "react-native"
import { useLocalSearchParams, useRouter, Stack } from "expo-router"
import { CustomHeader } from "@/components/CustomHeader"
import { GiftCard } from "@/components/GiftCard"
import { EmptyState } from "@/components/EmptyState"
import { Button } from "@/components/Button"
import { colors } from "@/constants/colors"
import { useUserStore } from "@/store/userStore"
import { useEventsStore } from "@/store/eventsStore"
import { useAutoSync } from "@/utils/useAutoSync"
import { SubscriptionPlan } from "@/types"
import {
  Gift,
  Search,
  X,
  PlusCircle,
  Filter,
  ShoppingBag,
  DollarSign,
  Check,
  Users,
  UserX,
  SlidersHorizontal,
  Clock,
  Tag,
  Link as LinkIcon,
  Star,
  Camera as CameraIcon,
  Crown
} from "lucide-react-native"


export default function GiftsScreen() {
  // All hooks must be called unconditionally, before any early return!
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useUserStore();
  const { events, gifts, isEventExpired } = useEventsStore();
  useAutoSync(30000);

  // All hooks above, now safe to check for event
  const [searchQuery, setSearchQuery] = useState("");
  const [filterPriority, setFilterPriority] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [showPremiumModal, setShowPremiumModal] = useState(false);

  // Advanced filters
  const [priceRange, setPriceRange] = useState<{ min: string; max: string }>({
    min: "",
    max: ""
  });
  const [filterClaimed, setFilterClaimed] = useState<boolean | null>(null);
  const [filterPurchased, setFilterPurchased] = useState<boolean | null>(null);
  const [filterCollaborative, setFilterCollaborative] = useState<boolean | null>(null);
  const [filterMultipleClaims, setFilterMultipleClaims] = useState<boolean | null>(null);
  const [filterAnonymous, setFilterAnonymous] = useState<boolean | null>(null);
  const [filterHasLink, setFilterHasLink] = useState<boolean | null>(null);
  const [filterHasImage, setFilterHasImage] = useState<boolean | null>(null);
  const [sortBy, setSortBy] = useState<string | null>(null);

  const event = events.find((e) => e.id === id);

  // Early return for missing event, after all hooks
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
    );
  }

  const eventGifts = gifts.filter((gift) => gift.eventId === id);

  const isHost = user && event && user.id === event.hostId;
  const isExpired = event ? isEventExpired(event) : false;
  const isPremium = user?.subscription === SubscriptionPlan.PREMIUM;

  const filteredGifts = eventGifts.filter((gift) => {
    // Basic search filter
    const matchesSearch = searchQuery
      ? gift.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (gift.description &&
          gift.description.toLowerCase().includes(searchQuery.toLowerCase()))
      : true;

    // Priority filter
    const matchesPriority = filterPriority
      ? gift.priority === filterPriority
      : true;

    // Price range filter
    const minPrice = priceRange.min ? parseFloat(priceRange.min) : null;
    const maxPrice = priceRange.max ? parseFloat(priceRange.max) : null;

    const matchesPrice =
      (!minPrice || (gift.price && gift.price >= minPrice)) &&
      (!maxPrice || (gift.price && gift.price <= maxPrice));

    // Claimed status filter
    const isGiftClaimed =
      gift.claimedBy || (gift.claims && gift.claims.length > 0);
    const matchesClaimed =
      filterClaimed === null || isGiftClaimed === filterClaimed;

    // Purchased status filter
    const matchesPurchased =
      filterPurchased === null || gift.purchased === filterPurchased;

    // Collaborative buying filter
    const matchesCollaborative =
      filterCollaborative === null ||
      gift.allowCollaborativeBuying === filterCollaborative;

    // Multiple claims filter
    const matchesMultipleClaims =
      filterMultipleClaims === null ||
      gift.allowMultipleClaims === filterMultipleClaims;

    // Anonymous claims filter
    const hasAnonymousClaims = gift.claims
      ? gift.claims.some((claim) => claim.anonymous)
      : false;
    const matchesAnonymous =
      filterAnonymous === null || hasAnonymousClaims === filterAnonymous;

    // Has link filter
    const matchesHasLink =
      filterHasLink === null || !!gift.link === filterHasLink;

    // Has image filter
    const matchesHasImage =
      filterHasImage === null || !!gift.image === filterHasImage;

    return (
      matchesSearch &&
      matchesPriority &&
      matchesPrice &&
      matchesClaimed &&
      matchesPurchased &&
      matchesCollaborative &&
      matchesMultipleClaims &&
      matchesAnonymous &&
      matchesHasLink &&
      matchesHasImage
    );
  });

  // Sort the filtered gifts
  const sortedGifts = [...filteredGifts].sort((a, b) => {
    if (!sortBy) return 0;

    switch (sortBy) {
      case "price-low-high":
        return (a.price || 0) - (b.price || 0);
      case "price-high-low":
        return (b.price || 0) - (a.price || 0);
      case "name-a-z":
        return a.name.localeCompare(b.name);
      case "name-z-a":
        return b.name.localeCompare(a.name);
      case "priority-high-low":
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      case "recently-added":
        // This would require a createdAt field on gifts
        return 0;
      default:
        return 0;
    }
  });

  const clearSearch = () => {
    setSearchQuery("");
  };

  const clearFilters = () => {
    setFilterPriority(null);
    setPriceRange({ min: "", max: "" });
    setFilterClaimed(null);
    setFilterPurchased(null);
    setFilterCollaborative(null);
    setFilterMultipleClaims(null);
    setFilterAnonymous(null);
    setFilterHasLink(null);
    setFilterHasImage(null);
    setSortBy(null);
  };

  const handleAddGift = () => {
    if (!isHost) {
      Alert.alert(
        "Permission Denied",
        "Only the host can add gifts to this registry."
      );
      return;
    }

    if (isExpired) {
      setShowPremiumModal(true);
      return;
    }

    router.push({
      pathname: '/gift/create',
      params: { eventId: id }
    });
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (filterPriority) count++;
    if (priceRange.min || priceRange.max) count++;
    if (filterClaimed !== null) count++;
    if (filterPurchased !== null) count++;
    if (filterCollaborative !== null) count++;
    if (filterMultipleClaims !== null) count++;
    if (filterAnonymous !== null) count++;
    if (filterHasLink !== null) count++;
    if (filterHasImage !== null) count++;
    if (sortBy !== null) count++;
    return count;
  };

  const activeFilterCount = getActiveFilterCount();

  return (
    <>
      <Stack.Screen
        options={{
          ...CustomHeader({ title: `${event.title} - Gifts`, onBack: () => router.back() }),
          headerShown: true,
          headerRight: () =>
            isHost ? (
              <TouchableOpacity
                onPress={handleAddGift}
                style={styles.headerButton}
              >
                <PlusCircle size={20} color={colors.primary} />
              </TouchableOpacity>
            ) : null
        }}
      />

      <View style={styles.container}>

        {isHost && isExpired && (
          <View style={styles.expiredBanner}>
            <Clock size={20} color="white" />
            <Text style={styles.expiredText}>
              This registry has expired. Upgrade to keep it active.
            </Text>
            <Button
              title="Upgrade"
              onPress={() => setShowPremiumModal(true)}
              size="small"
              style={styles.extendButton}
            />
          </View>
        )}

        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Search
              size={20}
              color={colors.textSecondary}
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search gifts..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor={colors.textSecondary}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={clearSearch}
                style={styles.clearButton}
              >
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.filterButton,
              (filterPriority || activeFilterCount > 0) &&
                styles.filterButtonActive
            ]}
            onPress={() => setShowFilters(!showFilters)}
          >
            <Filter
              size={20}
              color={
                filterPriority || activeFilterCount > 0
                  ? colors.primary
                  : colors.textSecondary
              }
            />
            {activeFilterCount > 0 && (
              <View style={styles.filterCountBadge}>
                <Text style={styles.filterCountText}>{activeFilterCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {showFilters && (
          <View style={styles.filtersContainer}>
            <View style={styles.filtersHeader}>
              <Text style={styles.filtersTitle}>Filter by Priority:</Text>
              <TouchableOpacity
                style={styles.advancedFiltersButton}
                onPress={() => setShowAdvancedFilters(true)}
              >
                <SlidersHorizontal size={16} color={colors.primary} />
                <Text style={styles.advancedFiltersText}>Advanced</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.filterOptions}>
              <TouchableOpacity
                style={[
                  styles.filterOption,
                  filterPriority === "high" && styles.filterOptionSelected
                ]}
                onPress={() =>
                  setFilterPriority(filterPriority === "high" ? null : "high")
                }
              >
                <Text
                  style={[
                    styles.filterOptionText,
                    filterPriority === "high" && styles.filterOptionTextSelected
                  ]}
                >
                  High
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.filterOption,
                  filterPriority === "medium" && styles.filterOptionSelected
                ]}
                onPress={() =>
                  setFilterPriority(
                    filterPriority === "medium" ? null : "medium"
                  )
                }
              >
                <Text
                  style={[
                    styles.filterOptionText,
                    filterPriority === "medium" &&
                      styles.filterOptionTextSelected
                  ]}
                >
                  Medium
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.filterOption,
                  filterPriority === "low" && styles.filterOptionSelected
                ]}
                onPress={() =>
                  setFilterPriority(filterPriority === "low" ? null : "low")
                }
              >
                <Text
                  style={[
                    styles.filterOptionText,
                    filterPriority === "low" && styles.filterOptionTextSelected
                  ]}
                >
                  Low
                </Text>
              </TouchableOpacity>

              {(filterPriority || activeFilterCount > 0) && (
                <TouchableOpacity
                  style={styles.clearFiltersButton}
                  onPress={clearFilters}
                >
                  <X size={16} color={colors.textSecondary} />
                  <Text style={styles.clearFiltersText}>Clear All</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {eventGifts.length > 0 ? (
          <FlatList
            data={sortedGifts}
            renderItem={({ item }) => <GiftCard gift={item} />}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            initialNumToRender={8}
            maxToRenderPerBatch={10}
            windowSize={10}
            ListEmptyComponent={
              <View style={styles.emptySearchContainer}>
                <Text style={styles.emptySearchText}>
                  No gifts match your search criteria.
                </Text>
                <Button
                  title="Clear Filters"
                  onPress={() => {
                    clearSearch();
                    clearFilters();
                  }}
                  variant="outline"
                  size="small"
                  style={styles.clearSearchButton}
                />
              </View>
            }
          />
        ) : (
          <EmptyState
            title="No Gifts Found"
            message={
              isHost
                ? "You haven't added any gifts to this registry yet. Add some to get started!"
                : "There are no gifts in this registry yet. Check back later!"
            }
            buttonTitle={isHost ? "Add First Gift" : undefined}
            onButtonPress={isHost ? handleAddGift : undefined}
            icon={<ShoppingBag size={64} color={colors.primary} />}
          />
        )}

        {isHost && eventGifts.length > 0 && !isExpired && (
          <View style={styles.addButtonContainerCustom}>
            <Button
              title="Add Gift"
              onPress={handleAddGift}
              icon={<PlusCircle size={18} color="white" />}
              style={styles.addGiftButtonCustom}
            />
          </View>
        )}

        {/* Advanced Filters Modal */}
        <Modal
          visible={showAdvancedFilters}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowAdvancedFilters(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Advanced Filters</Text>
                <TouchableOpacity
                  onPress={() => setShowAdvancedFilters(false)}
                  style={styles.closeButton}
                >
                  <X size={24} color={colors.text} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalScrollContent}>
                <Text style={styles.filterSectionTitle}>Sort By</Text>
                <View style={styles.sortButtonsContainer}>
                  <TouchableOpacity
                    style={[
                      styles.sortButton,
                      sortBy === "price-low-high" && styles.sortButtonSelected
                    ]}
                    onPress={() =>
                      setSortBy(
                        sortBy === "price-low-high" ? null : "price-low-high"
                      )
                    }
                  >
                    <DollarSign
                      size={16}
                      color={
                        sortBy === "price-low-high"
                          ? "white"
                          : colors.textSecondary
                      }
                    />
                    <Text
                      style={[
                        styles.sortButtonText,
                        sortBy === "price-low-high" &&
                          styles.sortButtonTextSelected
                      ]}
                    >
                      Price: Low to High
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.sortButton,
                      sortBy === "price-high-low" && styles.sortButtonSelected
                    ]}
                    onPress={() =>
                      setSortBy(
                        sortBy === "price-high-low" ? null : "price-high-low"
                      )
                    }
                  >
                    <DollarSign
                      size={16}
                      color={
                        sortBy === "price-high-low"
                          ? "white"
                          : colors.textSecondary
                      }
                    />
                    <Text
                      style={[
                        styles.sortButtonText,
                        sortBy === "price-high-low" &&
                          styles.sortButtonTextSelected
                      ]}
                    >
                      Price: High to Low
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.sortButton,
                      sortBy === "name-a-z" && styles.sortButtonSelected
                    ]}
                    onPress={() =>
                      setSortBy(sortBy === "name-a-z" ? null : "name-a-z")
                    }
                  >
                    <Tag
                      size={16}
                      color={
                        sortBy === "name-a-z" ? "white" : colors.textSecondary
                      }
                    />
                    <Text
                      style={[
                        styles.sortButtonText,
                        sortBy === "name-a-z" && styles.sortButtonTextSelected
                      ]}
                    >
                      Name: A to Z
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.sortButton,
                      sortBy === "name-z-a" && styles.sortButtonSelected
                    ]}
                    onPress={() =>
                      setSortBy(sortBy === "name-z-a" ? null : "name-z-a")
                    }
                  >
                    <Tag
                      size={16}
                      color={
                        sortBy === "name-z-a" ? "white" : colors.textSecondary
                      }
                    />
                    <Text
                      style={[
                        styles.sortButtonText,
                        sortBy === "name-z-a" && styles.sortButtonTextSelected
                      ]}
                    >
                      Name: Z to A
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.sortButton,
                      sortBy === "priority-high-low" &&
                        styles.sortButtonSelected
                    ]}
                    onPress={() =>
                      setSortBy(
                        sortBy === "priority-high-low"
                          ? null
                          : "priority-high-low"
                      )
                    }
                  >
                    <Star
                      size={16}
                      color={
                        sortBy === "priority-high-low"
                          ? "white"
                          : colors.textSecondary
                      }
                    />
                    <Text
                      style={[
                        styles.sortButtonText,
                        sortBy === "priority-high-low" &&
                          styles.sortButtonTextSelected
                      ]}
                    >
                      Priority: High to Low
                    </Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.filterSectionTitle}>Price Range</Text>
                <View style={styles.priceRangeContainer}>
                  <View style={styles.priceInputContainer}>
                    <DollarSign size={16} color={colors.textSecondary} />
                    <TextInput
                      style={styles.priceInput}
                      placeholder="Min"
                      value={priceRange.min}
                      onChangeText={(text) =>
                        setPriceRange({ ...priceRange, min: text })
                      }
                      keyboardType="decimal-pad"
                    />
                  </View>
                  <Text style={styles.priceRangeSeparator}>to</Text>
                  <View style={styles.priceInputContainer}>
                    <DollarSign size={16} color={colors.textSecondary} />
                    <TextInput
                      style={styles.priceInput}
                      placeholder="Max"
                      value={priceRange.max}
                      onChangeText={(text) =>
                        setPriceRange({ ...priceRange, max: text })
                      }
                      keyboardType="decimal-pad"
                    />
                  </View>
                </View>

                <Text style={styles.filterSectionTitle}>Gift Status</Text>
                <View style={styles.filterButtonsRow}>
                  <TouchableOpacity
                    style={[
                      styles.statusFilterButton,
                      filterClaimed === true &&
                        styles.statusFilterButtonSelected,
                      filterClaimed === false &&
                        styles.statusFilterButtonNegative
                    ]}
                    onPress={() => {
                      if (filterClaimed === null) setFilterClaimed(true)
                      else if (filterClaimed === true) setFilterClaimed(false)
                      else setFilterClaimed(null)
                    }}
                  >
                    <Users
                      size={16}
                      color={
                        filterClaimed === true
                          ? "white"
                          : filterClaimed === false
                          ? colors.error
                          : colors.textSecondary
                      }
                    />
                    <Text
                      style={[
                        styles.statusFilterText,
                        filterClaimed === true &&
                          styles.statusFilterTextSelected,
                        filterClaimed === false &&
                          styles.statusFilterTextNegative
                      ]}
                    >
                      {filterClaimed === null
                        ? "Claimed Status"
                        : filterClaimed === true
                        ? "Claimed"
                        : "Not Claimed"}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.statusFilterButton,
                      filterPurchased === true &&
                        styles.statusFilterButtonSelected,
                      filterPurchased === false &&
                        styles.statusFilterButtonNegative
                    ]}
                    onPress={() => {
                      if (filterPurchased === null) setFilterPurchased(true)
                      else if (filterPurchased === true)
                        setFilterPurchased(false)
                      else setFilterPurchased(null)
                    }}
                  >
                    <Check
                      size={16}
                      color={
                        filterPurchased === true
                          ? "white"
                          : filterPurchased === false
                          ? colors.error
                          : colors.textSecondary
                      }
                    />
                    <Text
                      style={[
                        styles.statusFilterText,
                        filterPurchased === true &&
                          styles.statusFilterTextSelected,
                        filterPurchased === false &&
                          styles.statusFilterTextNegative
                      ]}
                    >
                      {filterPurchased === null
                        ? "Purchased Status"
                        : filterPurchased === true
                        ? "Purchased"
                        : "Not Purchased"}
                    </Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.filterSectionTitle}>Gift Type</Text>
                <View style={styles.filterButtonsRow}>
                  <TouchableOpacity
                    style={[
                      styles.typeFilterButton,
                      filterCollaborative !== null &&
                        (filterCollaborative
                          ? styles.typeFilterButtonSelected
                          : styles.typeFilterButtonNegative)
                    ]}
                    onPress={() => {
                      if (filterCollaborative === null)
                        setFilterCollaborative(true)
                      else if (filterCollaborative === true)
                        setFilterCollaborative(false)
                      else setFilterCollaborative(null)
                    }}
                  >
                    <DollarSign
                      size={16}
                      color={
                        filterCollaborative === true
                          ? "white"
                          : filterCollaborative === false
                          ? colors.error
                          : colors.textSecondary
                      }
                    />
                    <Text
                      style={[
                        styles.typeFilterText,
                        filterCollaborative === true &&
                          styles.typeFilterTextSelected,
                        filterCollaborative === false &&
                          styles.typeFilterTextNegative
                      ]}
                    >
                      {filterCollaborative === null
                        ? "Group Gifts"
                        : filterCollaborative === true
                        ? "Group Gifts"
                        : "Not Group Gifts"}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.typeFilterButton,
                      filterMultipleClaims !== null &&
                        (filterMultipleClaims
                          ? styles.typeFilterButtonSelected
                          : styles.typeFilterButtonNegative)
                    ]}
                    onPress={() => {
                      if (filterMultipleClaims === null)
                        setFilterMultipleClaims(true)
                      else if (filterMultipleClaims === true)
                        setFilterMultipleClaims(false)
                      else setFilterMultipleClaims(null)
                    }}
                  >
                    <Users
                      size={16}
                      color={
                        filterMultipleClaims === true
                          ? "white"
                          : filterMultipleClaims === false
                          ? colors.error
                          : colors.textSecondary
                      }
                    />
                    <Text
                      style={[
                        styles.typeFilterText,
                        filterMultipleClaims === true &&
                          styles.typeFilterTextSelected,
                        filterMultipleClaims === false &&
                          styles.typeFilterTextNegative
                      ]}
                    >
                      {filterMultipleClaims === null
                        ? "Multiple Claims"
                        : filterMultipleClaims === true
                        ? "Multiple Claims"
                        : "Single Claim"}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.filterButtonsRow}>
                  <TouchableOpacity
                    style={[
                      styles.typeFilterButton,
                      filterHasLink !== null &&
                        (filterHasLink
                          ? styles.typeFilterButtonSelected
                          : styles.typeFilterButtonNegative)
                    ]}
                    onPress={() => {
                      if (filterHasLink === null) setFilterHasLink(true)
                      else if (filterHasLink === true) setFilterHasLink(false)
                      else setFilterHasLink(null)
                    }}
                  >
                    <LinkIcon
                      size={16}
                      color={
                        filterHasLink === true
                          ? "white"
                          : filterHasLink === false
                          ? colors.error
                          : colors.textSecondary
                      }
                    />
                    <Text
                      style={[
                        styles.typeFilterText,
                        filterHasLink === true && styles.typeFilterTextSelected,
                        filterHasLink === false && styles.typeFilterTextNegative
                      ]}
                    >
                      {filterHasLink === null
                        ? "Has Link"
                        : filterHasLink === true
                        ? "Has Link"
                        : "No Link"}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.typeFilterButton,
                      filterHasImage !== null &&
                        (filterHasImage
                          ? styles.typeFilterButtonSelected
                          : styles.typeFilterButtonNegative)
                    ]}
                    onPress={() => {
                      if (filterHasImage === null) setFilterHasImage(true)
                      else if (filterHasImage === true) setFilterHasImage(false)
                      else setFilterHasImage(null)
                    }}
                  >
                    <CameraIcon
                      size={16}
                      color={
                        filterHasImage === true
                          ? "white"
                          : filterHasImage === false
                          ? colors.error
                          : colors.textSecondary
                      }
                    />
                    <Text
                      style={[
                        styles.typeFilterText,
                        filterHasImage === true &&
                          styles.typeFilterTextSelected,
                        filterHasImage === false &&
                          styles.typeFilterTextNegative
                      ]}
                    >
                      {filterHasImage === null
                        ? "Has Image"
                        : filterHasImage === true
                        ? "Has Image"
                        : "No Image"}
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={[
                    styles.anonymousFilterButton,
                    filterAnonymous !== null &&
                      (filterAnonymous
                        ? styles.typeFilterButtonSelected
                        : styles.typeFilterButtonNegative)
                  ]}
                  onPress={() => {
                    if (filterAnonymous === null) setFilterAnonymous(true)
                    else if (filterAnonymous === true) setFilterAnonymous(false)
                    else setFilterAnonymous(null)
                  }}
                >
                  <UserX
                    size={16}
                    color={
                      filterAnonymous === true
                        ? "white"
                        : filterAnonymous === false
                        ? colors.error
                        : colors.textSecondary
                    }
                  />
                  <Text
                    style={[
                      styles.typeFilterText,
                      filterAnonymous === true && styles.typeFilterTextSelected,
                      filterAnonymous === false && styles.typeFilterTextNegative
                    ]}
                  >
                    {filterAnonymous === null
                      ? "Secret Santa Claims"
                      : filterAnonymous === true
                      ? "Secret Santa Claims"
                      : "No Secret Santa Claims"}
                  </Text>
                </TouchableOpacity>
              </ScrollView>

              <View style={styles.modalFooter}>
                <Button
                  title="Clear All Filters"
                  onPress={clearFilters}
                  variant="outline"
                  style={styles.clearAllButton}
                />
                <Button
                  title="Apply Filters"
                  onPress={() => setShowAdvancedFilters(false)}
                  style={styles.applyButton}
                />
              </View>
            </View>
          </View>
        </Modal>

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
                <Text style={styles.premiumModalTitle}>Registry Expired</Text>
                <TouchableOpacity
                  onPress={() => setShowPremiumModal(false)}
                  style={styles.closeButton}
                >
                  <X size={24} color={colors.text} />
                </TouchableOpacity>
              </View>

              <Text style={styles.premiumModalDescription}>
                This registry has expired because you're on the Free plan.
                Upgrade to Premium to keep your registry active indefinitely.
              </Text>

              <Text style={styles.premiumModalBenefits}>
                Premium benefits include:
              </Text>

              <View style={styles.premiumFeaturesList}>
                <View style={styles.premiumFeatureItem}>
                  <Check size={16} color={colors.premium} />
                  <Text style={styles.premiumFeatureItemText}>
                    Unlimited registry duration
                  </Text>
                </View>
                <View style={styles.premiumFeatureItem}>
                  <Check size={16} color={colors.premium} />
                  <Text style={styles.premiumFeatureItemText}>
                    Multiple claims per gift
                  </Text>
                </View>
                <View style={styles.premiumFeatureItem}>
                  <Check size={16} color={colors.premium} />
                  <Text style={styles.premiumFeatureItemText}>
                    Collaborative gift buying
                  </Text>
                </View>
                <View style={styles.premiumFeatureItem}>
                  <Check size={16} color={colors.premium} />
                  <Text style={styles.premiumFeatureItemText}>
                    Secret Santa mode
                  </Text>
                </View>
                <View style={styles.premiumFeatureItem}>
                  <Check size={16} color={colors.premium} />
                  <Text style={styles.premiumFeatureItemText}>
                    Unlimited registries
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
                    setShowPremiumModal(false);
                    router.push("/profile/subscription");
                  }}
                  style={styles.premiumModalUpgradeButton}
                />
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background
  },
  expiredBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.error,
    padding: 12,
    paddingHorizontal: 16
  },
  expiredText: {
    flex: 1,
    color: "white",
    fontSize: 14,
    fontWeight: "500",
    marginLeft: 8,
    marginRight: 8
  },
  extendButton: {
    backgroundColor: "white",
    minWidth: 80
  },
  searchContainer: {
    flexDirection: "row",
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
    alignItems: "center",
    minHeight: 44,
    zIndex: 1
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.lightGray,
    borderRadius: 8,
    paddingHorizontal: 8,
    marginRight: 6,
    minHeight: 36,
    height: 36,
    maxHeight: 36
  },
  searchIcon: {
    marginRight: 6
  },
  searchInput: {
    flex: 1,
    height: 36,
    fontSize: 15,
    color: colors.text
  },
  clearButton: {
    padding: 2
  },
  filterButton: {
    width: 36,
    height: 36,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.lightGray,
    borderRadius: 8
  },
  filterButtonActive: {
    backgroundColor: colors.lightGray,
    borderWidth: 1,
    borderColor: colors.primary
  },
  filterCountBadge: {
    position: "absolute",
    top: 2,
    right: 2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center"
  },
  filterCountText: {
    color: "white",
    fontSize: 9,
    fontWeight: "bold"
  },
  filtersContainer: {
    padding: 12,
    backgroundColor: colors.lightGray,
    borderBottomWidth: 1,
    borderBottomColor: colors.border
  },
  filtersHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10
  },
  filtersTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text
  },
  advancedFiltersButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 4
  },
  advancedFiltersText: {
    fontSize: 13,
    color: colors.primary,
    marginLeft: 3
  },
  filterOptions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6
  },
  filterOption: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border
  },
  filterOptionSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary
  },
  filterOptionText: {
    fontSize: 13,
    color: colors.text
  },
  filterOptionTextSelected: {
    color: "white",
    fontWeight: "500"
  },
  clearFiltersButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: colors.background
  },
  clearFiltersText: {
    fontSize: 13,
    color: colors.textSecondary,
    marginLeft: 3
  },
  listContent: {
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 80, // Add enough bottom padding so last item is visible above the add button/footer
    gap: 10
  },
  emptySearchContainer: {
    padding: 20,
    alignItems: "center",
    justifyContent: "center"
  },
  emptySearchText: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 14
  },
  clearSearchButton: {
    minWidth: 100
  },
  // Custom Add Button Container and Button
  addButtonContainerCustom: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    width: "100%",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 0,
    paddingVertical: 10,
    ...Platform.select({
      ios: {
        paddingBottom: 12
      },
      android: {
        paddingBottom: 8
      },
      default: {
        paddingBottom: 12
      }
    }),
    zIndex: 10
  },
  addGiftButtonCustom: {
    width: "90%",
    borderRadius: 16
  },
  headerButton: {
    padding: 8,
    marginRight: 0
  },
  errorText: {
    fontSize: 17,
    color: colors.error,
    textAlign: "center",
    marginTop: 20,
    marginBottom: 14
  },
  backButton: {
    alignSelf: "center",
    minWidth: 100
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end"
  },
  modalContent: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "80%"
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: colors.text
  },
  closeButton: {
    padding: 4
  },
  modalScrollContent: {
    padding: 20,
    maxHeight: "60%"
  },
  filterSectionTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 10,
    marginTop: 6
  },
  sortButtonsContainer: {
    marginBottom: 16,
    gap: 6
  },
  sortButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.lightGray,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10
  },
  sortButtonSelected: {
    backgroundColor: colors.primary
  },
  sortButtonText: {
    fontSize: 13,
    color: colors.textSecondary,
    marginLeft: 7
  },
  sortButtonTextSelected: {
    color: "white",
    fontWeight: "500"
  },
  priceRangeContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16
  },
  priceInputContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.lightGray,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 36
  },
  priceInput: {
    flex: 1,
    height: 36,
    fontSize: 15,
    color: colors.text,
    marginLeft: 7
  },
  priceRangeSeparator: {
    marginHorizontal: 10,
    color: colors.textSecondary
  },
  filterButtonsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
    gap: 6
  },
  statusFilterButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.lightGray,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12
  },
  statusFilterButtonSelected: {
    backgroundColor: colors.primary
  },
  statusFilterButtonNegative: {
    backgroundColor: colors.lightGray,
    borderWidth: 1,
    borderColor: colors.error
  },
  statusFilterText: {
    fontSize: 13,
    color: colors.textSecondary,
    marginLeft: 7
  },
  statusFilterTextSelected: {
    color: "white",
    fontWeight: "500"
  },
  statusFilterTextNegative: {
    color: colors.error
  },
  typeFilterButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.lightGray,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12
  },
  typeFilterButtonSelected: {
    backgroundColor: colors.primary
  },
  typeFilterButtonNegative: {
    backgroundColor: colors.lightGray,
    borderWidth: 1,
    borderColor: colors.error
  },
  typeFilterText: {
    fontSize: 13,
    color: colors.textSecondary,
    marginLeft: 7
  },
  typeFilterTextSelected: {
    color: "white",
    fontWeight: "500"
  },
  typeFilterTextNegative: {
    color: colors.error
  },
  anonymousFilterButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.lightGray,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 12
  },
  modalFooter: {
    flexDirection: "row",
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 10
  },
  clearAllButton: {
    flex: 1
  },
  applyButton: {
    flex: 1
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
  }
})
