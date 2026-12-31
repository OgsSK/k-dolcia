'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash2, Loader2, CalendarOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert } from '@/components/ui/alert'
import { createClosureAction, deleteClosureAction } from '@/actions/store'

interface Closure {
  id: string
  start_date: string
  end_date: string
  reason: string | null
}

interface ClosuresManagerProps {
  closures: Closure[]
}

export function ClosuresManager({ closures }: ClosuresManagerProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const fd = new FormData(e.currentTarget)

    startTransition(async () => {
      const res = await createClosureAction({
        start_date: fd.get('start_date'),
        end_date: fd.get('end_date'),
        reason: fd.get('reason') || undefined,
      })
      if (res && 'error' in res) {
        setError(res.error)
      } else {
        setShowForm(false)
        router.refresh()
      }
    })
  }

  function handleDelete(id: string) {
    setError(null)
    setDeletingId(id)
    startTransition(async () => {
      const res = await deleteClosureAction(id)
      if (res && 'error' in res) setError(res.error)
      else router.refresh()
      setDeletingId(null)
    })
  }

  return (
    <div className="space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}

      {closures.length === 0 ? (
        <div className="text-center py-8 text-sm text-ink-500">
          <CalendarOff className="h-8 w-8 text-ink-300 mx-auto mb-2" />
          Aucune fermeture exceptionnelle programmée
        </div>
      ) : (
        <div className="space-y-2">
          {closures.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between gap-3 p-3 rounded-lg border border-cream-300 bg-white"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink-900">
                  {new Date(c.start_date).toLocaleDateString('fr-FR', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                  {c.end_date !== c.start_date && (
                    <>
                      {' → '}
                      {new Date(c.end_date).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </>
                  )}
                </p>
                {c.reason && (
                  <p className="text-xs text-ink-500 truncate">{c.reason}</p>
                )}
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => handleDelete(c.id)}
                disabled={deletingId === c.id}
                className="text-danger-600 hover:bg-danger-50 shrink-0"
                aria-label="Supprimer"
              >
                {deletingId === c.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
              </Button>
            </div>
          ))}
        </div>
      )}

      {!showForm ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowForm(true)}
        >
          <Plus className="h-4 w-4" /> Ajouter une fermeture
        </Button>
      ) : (
        <form
          onSubmit={handleAdd}
          className="space-y-3 p-4 rounded-lg border border-berry-200 bg-berry-50"
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="start_date">Date de début *</Label>
              <Input id="start_date" name="start_date" type="date" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="end_date">Date de fin *</Label>
              <Input id="end_date" name="end_date" type="date" required />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reason">Motif (facultatif)</Label>
            <Input
              id="reason"
              name="reason"
              placeholder="Congés, fête, événement familial..."
              maxLength={200}
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={isPending}>
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Enregistrer'
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowForm(false)}
              disabled={isPending}
            >
              Annuler
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}