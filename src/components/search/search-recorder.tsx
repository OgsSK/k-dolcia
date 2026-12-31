'use client'

import { useEffect } from 'react'
import { addSearchHistory } from '@/lib/search/history'

/**
 * Enregistre la requête dans l'historique dès qu'elle arrive sur /recherche.
 * Utile si l'utilisateur arrive par un lien partagé / rechargement.
 */
export function SearchRecorder({ q }: { q?: string }) {
  useEffect(() => {
    if (q && q.trim()) addSearchHistory(q)
  }, [q])
  return null
}