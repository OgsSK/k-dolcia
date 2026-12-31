'use client'

import { useSyncExternalStore } from 'react'
import {
  getSearchHistory,
  getSearchHistoryServerSnapshot,
  subscribeSearchHistory,
} from '@/lib/search/history'

export function useSearchHistory() {
  return useSyncExternalStore(
    subscribeSearchHistory,
    getSearchHistory,
    getSearchHistoryServerSnapshot
  )
}