import { useEffect } from 'react'
import { useEventsStore } from '@/store/eventsStore'

export const useAutoSync = (intervalMs: number = 30000) => {
  const { syncWithSupabase } = useEventsStore()

  useEffect(() => {
    const performSync = async () => {
      try {
        await syncWithSupabase()
      } catch (error) {
        console.error('Auto sync error:', error)
      }
    }

    performSync()
    const interval = setInterval(performSync, intervalMs)
    return () => clearInterval(interval)
  }, [syncWithSupabase, intervalMs])
}