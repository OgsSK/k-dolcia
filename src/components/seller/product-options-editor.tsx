'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  Plus,
  Trash2,
  Edit3,
  Loader2,
  Save,
  CircleDot,
  CheckSquare,
  Star,
  Package,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Alert } from '@/components/ui/alert'
import { cn } from '@/lib/utils'
import { OptionImageUploader } from './option-image-uploader'
import {
  createOptionGroupAction,
  updateOptionGroupAction,
  deleteOptionGroupAction,
  createOptionAction,
  updateOptionAction,
  deleteOptionAction,
} from '@/actions/product-options'

interface OptionData {
  id: string
  group_id: string
  name: string
  price_delta: number
  is_default: boolean
  display_order: number
  is_active: boolean
  image_url: string | null
}

interface GroupData {
  id: string
  product_id: string
  name: string
  selection_type: 'single' | 'multiple'
  is_required: boolean
  display_order: number
  image_url?: string | null
  options: OptionData[]
}

type FormState =
  | { type: 'idle' }
  | { type: 'add_group' }
  | { type: 'edit_group'; groupId: string }
  | { type: 'add_option'; groupId: string }
  | { type: 'edit_option'; groupId: string; optionId: string }

type ActionResult =
  | { error: string }
  | { success: true; id?: string }
  | null

interface Props {
  productId: string
  groups: GroupData[]
}

export function ProductOptionsEditor({ productId, groups }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>({ type: 'idle' })

  function runAction(fn: () => Promise<ActionResult>) {
    setError(null)
    startTransition(async () => {
      const res = await fn()
      if (res && 'error' in res) {
        setError(res.error)
      } else {
        setForm({ type: 'idle' })
        router.refresh()
      }
    })
  }

  function handleDeleteGroup(groupId: string) {
    if (!confirm('Supprimer ce groupe et toutes ses options ?')) return
    runAction(() => deleteOptionGroupAction(groupId))
  }

  function handleDeleteOption(optionId: string) {
    if (!confirm('Supprimer cette option ?')) return
    runAction(() => deleteOptionAction(optionId))
  }

  return (
    <div className="space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}

      {groups.length === 0 && form.type === 'idle' && (
        <div className="rounded-xl border border-dashed border-cream-300 bg-cream-50 p-8 text-center">
          <Package className="h-8 w-8 text-ink-300 mx-auto mb-2" />
          <p className="text-sm text-ink-500">
            Aucune variante configurée pour ce produit.
          </p>
          <p className="text-xs text-ink-400 mt-1 max-w-md mx-auto">
            Ajoutez des groupes d&apos;options (ex : Taille, Parfum) pour
            proposer plusieurs versions de ce produit avec des prix
            différents.
          </p>
        </div>
      )}

      {groups.map((g) => (
        <GroupCard
          key={g.id}
          group={g}
          form={form}
          isPending={isPending}
          onStartAddOption={() =>
            setForm({ type: 'add_option', groupId: g.id })
          }
          onStartEditGroup={() =>
            setForm({ type: 'edit_group', groupId: g.id })
          }
          onStartEditOption={(optionId) =>
            setForm({ type: 'edit_option', groupId: g.id, optionId })
          }
          onDeleteGroup={() => handleDeleteGroup(g.id)}
          onDeleteOption={handleDeleteOption}
          onCancel={() => setForm({ type: 'idle' })}
          onSubmitGroup={(input) =>
            runAction(() =>
              form.type === 'edit_group'
                ? updateOptionGroupAction(g.id, input)
                : createOptionGroupAction(productId, input)
            )
          }
          onSubmitOption={(optionId, input) =>
            runAction(() =>
              optionId
                ? updateOptionAction(optionId, input)
                : createOptionAction(g.id, input)
            )
          }
        />
      ))}

      {form.type === 'add_group' && (
        <div className="rounded-xl border border-berry-200 bg-berry-50 p-4">
          <GroupForm
            isPending={isPending}
            onCancel={() => setForm({ type: 'idle' })}
            onSubmit={(input) =>
              runAction(() => createOptionGroupAction(productId, input))
            }
          />
        </div>
      )}

      {form.type === 'idle' && (
        <Button
          onClick={() => setForm({ type: 'add_group' })}
          variant="outline"
          disabled={isPending}
        >
          <Plus className="h-4 w-4" />
          Ajouter un groupe d&apos;options
        </Button>
      )}
    </div>
  )
}

function GroupCard({
  group,
  form,
  isPending,
  onStartAddOption,
  onStartEditGroup,
  onStartEditOption,
  onDeleteGroup,
  onDeleteOption,
  onCancel,
  onSubmitGroup,
  onSubmitOption,
}: {
  group: GroupData
  form: FormState
  isPending: boolean
  onStartAddOption: () => void
  onStartEditGroup: () => void
  onStartEditOption: (optionId: string) => void
  onDeleteGroup: () => void
  onDeleteOption: (optionId: string) => void
  onCancel: () => void
  onSubmitGroup: (input: any) => void
  onSubmitOption: (optionId: string | null, input: any) => void
}) {
  const isEditingThisGroup =
    form.type === 'edit_group' && form.groupId === group.id
  const isAddingOption =
    form.type === 'add_option' && form.groupId === group.id
  const isEditingOption =
    form.type === 'edit_option' && form.groupId === group.id
  const editingOptionId = isEditingOption ? form.optionId : null

  if (isEditingThisGroup) {
    return (
      <div className="rounded-xl border border-berry-200 bg-berry-50 p-4">
        <GroupForm
          initial={group}
          isPending={isPending}
          onCancel={onCancel}
          onSubmit={onSubmitGroup}
        />
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-cream-300 bg-white p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          {group.image_url && (
            <div className="h-12 w-12 rounded-lg overflow-hidden bg-cream-100 border border-cream-300 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={group.image_url}
                alt={group.name}
                className="h-full w-full object-cover"
              />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium text-ink-900">{group.name}</span>
              <Badge variant="info" className="text-[10px] gap-1">
                {group.selection_type === 'single' ? (
                  <>
                    <CircleDot className="h-2.5 w-2.5" />
                    Choix unique
                  </>
                ) : (
                  <>
                    <CheckSquare className="h-2.5 w-2.5" />
                    Choix multiples
                  </>
                )}
              </Badge>
              {group.is_required && (
                <Badge variant="warning" className="text-[10px]">
                  Obligatoire
                </Badge>
              )}
            </div>
            <p className="text-xs text-ink-500 mt-0.5">
              {group.options.length} option
              {group.options.length > 1 ? 's' : ''}
            </p>
          </div>
        </div>
        <div className="flex gap-1 shrink-0">
          <Button
            size="icon"
            variant="ghost"
            onClick={onStartEditGroup}
            disabled={isPending}
            aria-label="Modifier le groupe"
          >
            <Edit3 className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={onDeleteGroup}
            disabled={isPending}
            className="text-danger-600 hover:bg-danger-50"
            aria-label="Supprimer le groupe"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {group.options.length > 0 && (
        <div className="space-y-1.5 pl-2">
          {group.options.map((opt) =>
            editingOptionId === opt.id ? (
              <OptionForm
                key={opt.id}
                initial={opt}
                isPending={isPending}
                onCancel={onCancel}
                onSubmit={(input) => onSubmitOption(opt.id, input)}
              />
            ) : (
              <OptionRow
                key={opt.id}
                option={opt}
                isPending={isPending}
                onEdit={() => onStartEditOption(opt.id)}
                onDelete={() => onDeleteOption(opt.id)}
              />
            )
          )}
        </div>
      )}

      {isAddingOption ? (
        <OptionForm
          isPending={isPending}
          onCancel={onCancel}
          onSubmit={(input) => onSubmitOption(null, input)}
        />
      ) : (
        <Button
          onClick={onStartAddOption}
          variant="outline"
          size="sm"
          disabled={isPending}
        >
          <Plus className="h-3.5 w-3.5" />
          Ajouter une option
        </Button>
      )}
    </div>
  )
}

function OptionRow({
  option,
  isPending,
  onEdit,
  onDelete,
}: {
  option: OptionData
  isPending: boolean
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-2 rounded-lg border px-3 py-2',
        option.is_active
          ? 'border-cream-200 bg-cream-50'
          : 'border-cream-200 bg-cream-50 opacity-60'
      )}
    >
      <div className="flex items-center gap-2 min-w-0">
        {option.image_url ? (
          <div className="h-9 w-9 rounded-md overflow-hidden bg-white border border-cream-300 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={option.image_url}
              alt={option.name}
              className="h-full w-full object-cover"
            />
          </div>
        ) : null}
        {option.is_default && (
          <Star className="h-3.5 w-3.5 text-honey-600 fill-honey-500 shrink-0" />
        )}
        <span className="text-sm font-medium text-ink-900 truncate">
          {option.name}
        </span>
        <span className="text-xs text-ink-500 tabular-nums shrink-0">
          {option.price_delta === 0
            ? 'Prix de base'
            : `+${option.price_delta.toLocaleString('fr-FR')} F`}
        </span>
        {!option.is_active && (
          <Badge variant="default" className="text-[10px]">
            Inactive
          </Badge>
        )}
      </div>
      <div className="flex gap-1 shrink-0">
        <Button
          size="icon"
          variant="ghost"
          onClick={onEdit}
          disabled={isPending}
          className="h-7 w-7"
          aria-label="Modifier"
        >
          <Edit3 className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          onClick={onDelete}
          disabled={isPending}
          className="h-7 w-7 text-danger-600 hover:bg-danger-50"
          aria-label="Supprimer"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  )
}

function GroupForm({
  initial,
  isPending,
  onCancel,
  onSubmit,
}: {
  initial?: GroupData
  isPending: boolean
  onCancel: () => void
  onSubmit: (input: any) => void
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [selectionType, setSelectionType] = useState<'single' | 'multiple'>(
    initial?.selection_type ?? 'single'
  )
  const [isRequired, setIsRequired] = useState(initial?.is_required ?? true)
  const [imageUrl, setImageUrl] = useState<string | null>(
    initial?.image_url ?? null
  )

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    onSubmit({
      name: name.trim(),
      selection_type: selectionType,
      is_required: isRequired,
      image_url: imageUrl,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="space-y-1.5">
        <Label className="text-sm">Nom du groupe *</Label>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex : Taille, Parfum, Garniture..."
          required
          maxLength={60}
          autoFocus
        />
        <p className="text-xs text-ink-400">
          Ex : « Taille », « Parfum », « Choix du nappage »
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-sm">Type de sélection *</Label>
          <select
            value={selectionType}
            onChange={(e) =>
              setSelectionType(e.target.value as 'single' | 'multiple')
            }
            className="h-10 w-full rounded-md border border-cream-300 bg-white px-3 text-sm text-ink-900 focus:outline-none focus:ring-2 focus:ring-berry-500"
          >
            <option value="single">Choix unique (radio)</option>
            <option value="multiple">Choix multiples (checkbox)</option>
          </select>
          <p className="text-xs text-ink-400">
            {selectionType === 'single'
              ? 'Le client choisit une seule option'
              : 'Le client peut en choisir plusieurs'}
          </p>
        </div>

        <div className="space-y-1.5">
          <Label className="text-sm">Obligatoire ?</Label>
          <label className="flex items-center gap-2 h-10 px-3 rounded-md border border-cream-300 bg-white cursor-pointer">
            <input
              type="checkbox"
              checked={isRequired}
              onChange={(e) => setIsRequired(e.target.checked)}
              className="h-4 w-4 rounded border-ink-300 text-berry-600"
            />
            <span className="text-sm text-ink-900">
              Le client doit choisir
            </span>
          </label>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm">Image du groupe (optionnel)</Label>
        <OptionImageUploader value={imageUrl} onChange={setImageUrl} />
      </div>

      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={isPending}>
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          {initial ? 'Enregistrer' : 'Créer le groupe'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onCancel}
          disabled={isPending}
        >
          Annuler
        </Button>
      </div>
    </form>
  )
}

function OptionForm({
  initial,
  isPending,
  onCancel,
  onSubmit,
}: {
  initial?: OptionData
  isPending: boolean
  onCancel: () => void
  onSubmit: (input: any) => void
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [priceDelta, setPriceDelta] = useState(
    String(initial?.price_delta ?? 0)
  )
  const [isDefault, setIsDefault] = useState(initial?.is_default ?? false)
  const [isActive, setIsActive] = useState(initial?.is_active ?? true)
  const [imageUrl, setImageUrl] = useState<string | null>(
    initial?.image_url ?? null
  )

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    onSubmit({
      name: name.trim(),
      price_delta: Number(priceDelta) || 0,
      is_default: isDefault,
      is_active: isActive,
      image_url: imageUrl,
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-berry-200 bg-berry-50 p-3 space-y-3"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label className="text-xs">Nom de l&apos;option *</Label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex : L, XL, Chocolat..."
            required
            maxLength={60}
            autoFocus
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Supplément de prix (FCFA)</Label>
          <Input
            type="number"
            min={0}
            step={100}
            value={priceDelta}
            onChange={(e) => setPriceDelta(e.target.value)}
          />
          <p className="text-xs text-ink-400">
            0 = prix de base. Sinon supplément ajouté.
          </p>
        </div>
      </div>

      <div className="space-y-1">
        <Label className="text-xs">Image de l&apos;option (optionnel)</Label>
        <OptionImageUploader value={imageUrl} onChange={setImageUrl} />
      </div>

      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={isDefault}
            onChange={(e) => setIsDefault(e.target.checked)}
            className="h-4 w-4 rounded border-ink-300 text-berry-600"
          />
          Option par défaut
        </label>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-ink-300 text-berry-600"
          />
          Active (visible client)
        </label>
      </div>

      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={isPending}>
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          {initial ? 'Enregistrer' : 'Ajouter'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onCancel}
          disabled={isPending}
        >
          Annuler
        </Button>
      </div>
    </form>
  )
}