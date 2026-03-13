import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { CANTONAL_RATES, SWISS_TAX_CONSTANTS, type Canton, type VatType } from '@/lib/swiss-tax-calculator'
import { formatCHF } from '@/lib/utils'
import { Info } from 'lucide-react'

interface RevenueFormProps {
  revenueCA: number
  canton: Canton
  isVATRegistered: boolean
  vatTypeCA: VatType
  otherDeductions: number
  onChange: (field: string, value: number | string | boolean) => void
}

const VAT_TYPE_OPTIONS: { value: VatType; label: string }[] = [
  { value: 'standard', label: `Standard 8.1%` },
  { value: 'hebergement', label: `Hébergement 3.8%` },
  { value: 'reduit', label: `Réduit 2.6%` },
  { value: 'exonere', label: `Exonéré 0%` },
]

export function RevenueForm({
  revenueCA,
  canton,
  isVATRegistered,
  vatTypeCA,
  otherDeductions,
  onChange,
}: RevenueFormProps) {
  const isAboveVATThreshold = revenueCA >= SWISS_TAX_CONSTANTS.TVA_SEUIL

  return (
    <div className="space-y-6">
      {/* Chiffre d'affaires */}
      <div className="space-y-2">
        <Label htmlFor="ca" className="text-base font-semibold">
          Chiffre d'affaires HT (CHF)
        </Label>
        <p className="text-sm text-muted-foreground">
          Votre revenu brut annuel hors TVA
        </p>
        <Input
          id="ca"
          type="number"
          min={0}
          step={1000}
          value={revenueCA || ''}
          placeholder="ex: 120 000"
          onChange={e => onChange('revenueCA', parseFloat(e.target.value) || 0)}
          className="text-lg h-12"
        />
        {isAboveVATThreshold && !isVATRegistered && (
          <div className="flex items-center gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
            <Info className="h-4 w-4 text-yellow-600 shrink-0" />
            <p className="text-sm text-yellow-700">
              Votre CA dépasse {formatCHF(SWISS_TAX_CONSTANTS.TVA_SEUIL)} — vous êtes
              probablement assujetti à la TVA obligatoirement.
            </p>
          </div>
        )}
      </div>

      {/* Canton */}
      <div className="space-y-2">
        <Label className="text-base font-semibold">Canton de domicile</Label>
        <p className="text-sm text-muted-foreground">
          Influence l'impôt cantonal et communal (taux indicatifs)
        </p>
        <Select value={canton} onValueChange={v => onChange('canton', v)}>
          <SelectTrigger className="h-12">
            <SelectValue placeholder="Choisir un canton" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(CANTONAL_RATES).map(([code, { label, rate }]) => (
              <SelectItem key={code} value={code}>
                {label} — {(rate * 100).toFixed(1)}%
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* TVA */}
      <div className="space-y-4 p-4 border rounded-lg bg-muted/30">
        <div className="flex items-center justify-between">
          <div>
            <Label className="text-base font-semibold">Assujetti à la TVA</Label>
            <p className="text-sm text-muted-foreground mt-0.5">
              Obligatoire si CA ≥ {formatCHF(SWISS_TAX_CONSTANTS.TVA_SEUIL)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isAboveVATThreshold && (
              <Badge variant="warning">Seuil dépassé</Badge>
            )}
            <Switch
              checked={isVATRegistered}
              onCheckedChange={v => onChange('isVATRegistered', v)}
            />
          </div>
        </div>

        {isVATRegistered && (
          <div className="space-y-2 pt-2 border-t">
            <Label className="font-medium">Taux TVA applicable à votre activité</Label>
            <Select value={vatTypeCA} onValueChange={v => onChange('vatTypeCA', v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {VAT_TYPE_OPTIONS.map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {/* Autres déductions */}
      <div className="space-y-2">
        <Label htmlFor="deductions" className="text-base font-semibold">
          Autres charges déductibles (CHF)
        </Label>
        <p className="text-sm text-muted-foreground">
          Frais professionnels, loyer bureau, amortissements, assurances pro, frais de formation…
        </p>
        <Input
          id="deductions"
          type="number"
          min={0}
          step={100}
          value={otherDeductions || ''}
          placeholder="ex: 15 000"
          onChange={e => onChange('otherDeductions', parseFloat(e.target.value) || 0)}
          className="h-12"
        />
      </div>
    </div>
  )
}
