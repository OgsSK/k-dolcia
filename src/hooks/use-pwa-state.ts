'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  PWA_EVENT,
  canPromptInstall,
  getPushSubscription,
  isIOS,
  isPushSupported,
  isStandalone,
} from '@/lib/pwa-client'

export interface PwaState {
  ready: boolean
  installed: boolean
  canInstall: boolean
  ios: boolean
  pushSupported: boolean
  permission: NotificationPermission | 'unsupported'
  subscribed: boolean
}

const initial: PwaState = {
  ready: false,
  installed: false,
  canInstall: false,
  ios: false,
  pushSupported: false,
  permission: 'unsupported',
  subscribed: false,
}

export function usePwaState() {
  const [state, setState] = useState<PwaState>(initial)

  const refresh = useCallback(async () => {
    const pushSupported = isPushSupported()
    const sub = pushSupported ? await getPushSubscription().catch(() => null) : null
    setState({
      ready: true,
      installed: isStandalone(),
      canInstall: canPromptInstall(),
      ios: isIOS(),
      pushSupported,
      permission: pushSupported ? Notification.permission : 'unsupported',
      subscribed: Boolean(sub),
    })
  }, [])

  useEffect(() => {
    refresh()
    window.addEventListener(PWA_EVENT, refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.removeEventListener(PWA_EVENT, refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [refresh])

  return state
}
