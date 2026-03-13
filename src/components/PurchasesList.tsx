import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { type PurchaseItem, type VatType } from '@/lib/swiss-tax-calculator'
import { formatCHF } from '@/lib/utils'
import { Plus, Trash2, ShoppingCart } from 'lucide-react'

interface PurchasesListProps {
  purchases: PurchaseItem[]
  isVATRegistered: boolean
  onAdd: (item: Omit<PurchaseItem, 'id'>) => void
  onRemove: (id: string) => void
  onUpdate: (id: string, field: keyof PurchaseItem, value: string | number | boolean) => void
}

const VAT_OPTIONS: { value: VatType; label: string; rate: number }[] = [
  { value: 'standard', label: 'Standard', rate: 8.1 },
  { value: 'hebergement', label: 'Hébergement', rate: 3.8 },
  { value: 'reduit', label: 'Réduit', rate: 2.6 },
  { value: 'exonere', label: 'Exonéré', rate: 0 },
]

const PURCHASE_TEMPLATES = [
  { description: 'Matériel informatique', vatType: 'standard' as VatType },
  { description: 'Logiciels / licences', vatType: 'standard' as VatType },
  { description: 'Fournitures de bureau', vatType: 'standard' as VatType },
  { description: 'Formation professionnelle', vatType: 'standard' as VatType },
  { description: 'Déplacements professionnels', vatType: 'standard' as VatType },
  { description: 'Téléphone / internet', vatType: 'standard' as VatType },
  { description: 'Hébergement web / cloud', vatType: 'standard' as VatType },
  { description: 'Publicité / marketing', vatType: 'standard' as VatType },
]

interface AddItemFormState {
  description: string
  amountHT: string
  vatType: VatType
  isDeductible: boolean
}

const DEFAULT_FORM: AddItemFormState = {
  description: '',
  amountHT: '',
  vatType: 'standard',
  isDeductible: true,
}

export function PurchasesList({
  purchases,
  isVATRegistered,
  onAdd,
  onRemove,
  onUpdate,
}: PurchasesListProps) {
  const [form, setForm] = useState<AddItemFormState>(DEFAULT_FORM)
  const [showForm, setShowForm] = useState(false)

  function handleAdd() {
    if (!form.description || !form.amountHT) return
    onAdd({
      description: form.description,
      amountHT: parseFloat(form.amountHT),
      vatType: form.vatType,
      isDeductible: form.isDeductible,
    })
    setForm(DEFAULT_FORM)
    setShowForm(false)
  }

  function applyTemplate(template: typeof PURCHASE_TEMPLATES[0]) {
    setForm(prev => ({ ...prev, description: template.description, vatType: template.vatType }))
    setShowForm(true)
  }

  const totalHT = purchases.filter(p => p.isDeductible).reduce((s, p) => s + p.amountHT, 0)

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-base flex items-center gap-2">
            <ShoppingCart className="h-4 w-4" />
            Achats &amp; charges
          </h3>
          <p className="text-sm text-muted-foreground mt-0.5">
            {purchases.length} article{purchases.length > 1 ? 's' : ''} — Total déductible:{' '}
            <span className="font-medium text-foreground">{formatCHF(totalHT)}</span>
          </p>
        </div>
        <Button size="sm" onClick={() => setShowForm(v => !v)} variant={showForm ? 'secondary' : 'default'}>
          <Plus className="h-4 w-4 mr-1" />
          Ajouter
        </Button>
      </div>

      {/* Modèles rapides */}
      {showForm && (
        <div className="space-y-3 p-4 border rounded-lg bg-muted/20">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Modèles rapides
          </p>
          <div className="flex flex-wrap gap-2">
            {PURCHASE_TEMPLATES.map(t => (
              <Button
                key={t.description}
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => applyTemplate(t)}
              >
                {t.description}
              </Button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 pt-2 border-t">
            <div className="space-y-1">
              <Label className="text-xs">Description</Label>
              <Input
                value={form.description}
                onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                placeholder="ex: MacBook Pro"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Montant HT (CHF)</Label>
                <Input
                  type="number"
                  min={0}
                  step={10}
                  value={form.amountHT}
                  onChange={e => setForm(p => ({ ...p, amountHT: e.target.value }))}
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Taux TVA</Label>
                <Select
                  value={form.vatType}
                  onValueChange={v => setForm(p => ({ ...p, vatType: v as VatType }))}
                >
                  <SelectTrigger className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {VAT_OPTIONS.map(opt => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label} {opt.rate > 0 ? `${opt.rate}%` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 bg-background rounded-md border">
              <div>
                <Label className="text-sm font-medium">Déductible fiscalement</Label>
                <p className="text-xs text-muted-foreground">
                  Charge professionnelle admise par l'AFC
                </p>
              </div>
              <Switch
                checked={form.isDeductible}
                onCheckedChange={v => setForm(p => ({ ...p, isDeductible: v }))}
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={handleAdd} disabled={!form.description || !form.amountHT} className="flex-1">
                Ajouter cet achat
              </Button>
              <Button variant="outline" onClick={() => { setForm(DEFAULT_FORM); setShowForm(false) }}>
                Annuler
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Liste des achats */}
      {purchases.length > 0 ? (
        <div className="space-y-2">
          {purchases.map(item => {
            const vatRate = VAT_OPTIONS.find(o => o.value === item.vatType)?.rate ?? 0
            const tvaMontant = item.amountHT * (vatRate / 100)
            return (
              <div
                key={item.id}
                className={`flex items-center gap-3 p-3 border rounded-lg transition-colors ${
                  item.isDeductible ? 'bg-background' : 'bg-muted/30 opacity-70'
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm truncate">{item.description}</span>
                    <Badge variant={item.vatType === 'exonere' ? 'outline' : 'secondary'} className="text-xs shrink-0">
                      TVA {vatRate}%
                    </Badge>
                    {!item.isDeductible && (
                      <Badge variant="outline" className="text-xs text-muted-foreground shrink-0">
                        Non déductible
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-4 mt-0.5 text-sm text-muted-foreground">
                    <span>HT: {formatCHF(item.amountHT)}</span>
                    {vatRate > 0 && (
                      <span>TVA: {formatCHF(tvaMontant)}</span>
                    )}
                    {isVATRegistered && item.isDeductible && vatRate > 0 && (
                      <span className="text-green-600 font-medium">
                        Récupérable: {formatCHF(tvaMontant)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Switch
                    checked={item.isDeductible}
                    onCheckedChange={v => onUpdate(item.id, 'isDeductible', v)}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => onRemove(item.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="text-center py-8 text-muted-foreground border-2 border-dashed rounded-lg">
          <ShoppingCart className="h-8 w-8 mx-auto mb-2 opacity-40" />
          <p className="text-sm">Aucun achat enregistré</p>
          <p className="text-xs mt-1">Ajoutez vos charges pour déduire la TVA et réduire votre revenu imposable</p>
        </div>
      )}
    </div>
  )
}
