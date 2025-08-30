import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { Alert } from 'react-native'

/**
 * Helper functions for database operations
 */

// Timeout wrapper for database operations
const withTimeout = <T>(promise: Promise<T>, timeoutMs: number = 10000): Promise<T> => {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => 
      setTimeout(() => reject(new Error('Database operation timeout')), timeoutMs)
    )
  ])
}

export const ensureUserCanAccessEvent = async (eventId: string, userId: string): Promise<boolean> => {
  try {
    if (!isSupabaseConfigured()) return true

    const { data: event, error } = await withTimeout(
      supabase
        .from('events')
        .select('id, host_id, is_private')
        .eq('id', eventId)
        .single(),
      5000
    )

    if (error) {
      console.error('Error checking event access:', error)
      return false
    }

    // User can access if they're the host or if event is public
    return event.host_id === userId || !event.is_private
  } catch (error) {
    console.error('Error in ensureUserCanAccessEvent:', error)
    return false
  }
}

export const cleanupUserParticipation = async (eventId: string, userId: string): Promise<void> => {
  try {
    if (!isSupabaseConfigured()) return

    // Get all gifts for this event
    const { data: gifts, error: giftsError } = await withTimeout(
      supabase
        .from('gifts')
        .select('id, claimed_by')
        .eq('event_id', eventId),
      5000
    )

    if (giftsError) {
      console.error('Error fetching gifts for cleanup:', giftsError)
      return
    }

    if (!gifts || gifts.length === 0) return

    const giftIds = gifts.map(g => g.id)

    // Delete all user participation data
    const cleanupPromises = [
      // Remove claims
      supabase.from('claims').delete().eq('user_id', userId).in('gift_id', giftIds),
      // Remove contributions  
      supabase.from('contributions').delete().eq('user_id', userId).in('gift_id', giftIds),
      // Remove messages
      supabase.from('gift_messages').delete().eq('user_id', userId).in('gift_id', giftIds)
    ]

    // Update gifts where user was the sole claimer
    gifts.forEach(gift => {
      if (gift.claimed_by === userId) {
        cleanupPromises.push(
          supabase.from('gifts').update({
            claimed_by: null,
            claimed_at: null,
            updated_at: new Date().toISOString()
          }).eq('id', gift.id)
        )
      }
    })

    await Promise.all(cleanupPromises)
    console.log('✅ User participation cleanup completed')
  } catch (error) {
    console.error('Error in cleanupUserParticipation:', error)
    throw error
  }
}

export const validateGiftClaim = (gift: any, userId: string, userSubscription: string): { canClaim: boolean, reason?: string } => {
  // Check if gift exists
  if (!gift) {
    return { canClaim: false, reason: 'Gift not found' }
  }

  // Check if multiple claims are allowed
  const allowMultipleClaims = gift.allowMultipleClaims || false
  const claims = gift.claims || []

  // If multiple claims not allowed and someone already claimed it
  if (!allowMultipleClaims && (gift.claimedBy || claims.length > 0)) {
    return { canClaim: false, reason: 'Gift already claimed' }
  }

  // If multiple claims require premium/joiner subscription
  if (allowMultipleClaims && !['premium', 'joiner'].includes(userSubscription)) {
    return { canClaim: false, reason: 'Multiple claims require premium subscription' }
  }

  // Check if max claims reached
  if (gift.maxClaims && claims.length >= gift.maxClaims) {
    return { canClaim: false, reason: 'Maximum claims reached' }
  }

  // Check if user already claimed this gift
  const existingClaim = claims.find((claim: any) => claim.userId === userId)
  if (existingClaim) {
    return { canClaim: false, reason: 'You have already claimed this gift' }
  }

  return { canClaim: true }
}

export const validateContribution = (gift: any, userId: string, amount: number, userSubscription: string): { canContribute: boolean, reason?: string } => {
  // Check if gift exists and allows collaborative buying
  if (!gift || !gift.allowCollaborativeBuying) {
    return { canContribute: false, reason: 'Gift does not allow collaborative buying' }
  }

  // Check if user has premium/joiner subscription
  if (!['premium', 'joiner'].includes(userSubscription)) {
    return { canContribute: false, reason: 'Collaborative buying requires premium subscription' }
  }

  // Check if amount is valid
  if (amount <= 0) {
    return { canContribute: false, reason: 'Contribution amount must be greater than 0' }
  }

  // Check if gift has a price and contribution doesn't exceed it
  if (gift.price) {
    const totalContributions = (gift.contributions || []).reduce((sum: number, c: any) => sum + c.amount, 0)
    if (totalContributions + amount > gift.price) {
      return { canContribute: false, reason: 'Contribution would exceed gift price' }
    }
  }

  return { canContribute: true }
}

export const showErrorAlert = (title: string, message: string) => {
  Alert.alert(title, message, [{ text: 'OK' }])
}

export const showSuccessAlert = (title: string, message: string, onPress?: () => void) => {
  Alert.alert(title, message, [{ text: 'OK', onPress }])
}

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(amount)
}

export const calculateGiftProgress = (gift: any): { totalContributions: number, percentageFunded: number, isFullyFunded: boolean } => {
  const contributions = gift.contributions || []
  const totalContributions = contributions.reduce((sum: number, c: any) => sum + c.amount, 0)
  const percentageFunded = gift.price ? (totalContributions / gift.price) * 100 : 0
  const isFullyFunded = gift.price ? totalContributions >= gift.price : false

  return {
    totalContributions,
    percentageFunded: Math.min(percentageFunded, 100),
    isFullyFunded
  }
}