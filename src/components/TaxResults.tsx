import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { type TaxCalculationResult, SWISS_TAX_CONSTANTS } from '@/lib/swiss-tax-calculator'
import { formatCHF, formatPercent } from '@/lib/utils'
import {
  TrendingDown,
  Shield,
  Receipt,
  Building2,
  Landmark,
  Wallet,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'

interface TaxResultsProps {
  result: TaxCalculationResult
}

function ResultRow({
  label,
  value,
  sub,
  highlight,
  positive,
}: {
  label: string
  value: string
  sub?: string
  highlight?: boolean
  positive?: boolean
}) {
  return (
    <div className={`flex items-start justify-between py-2 ${highlight ? 'font-semibold' : ''}`}>
      <div className="flex-1">
        <span className={`text-sm ${highlight ? 'text-foreground' : 'text-muted-foreground'}`}>
          {label}
        </span>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </div>
      <span
        className={`text-sm ml-4 shrink-0 ${
          highlight
            ? positive
              ? 'text-green-600'
              : 'text-foreground'
            : positive
            ? 'text-green-600'
            : ''
        }`}
      >
        {value}
      </span>
    </div>
  )
}

export function TaxResults({ result }: TaxResultsProps) {
  const {
    caHT,
    chargesDeductibles,
    revenuNet,
    avs,
    tva,
    ifd,
    cantonal,
    totalChargesFiscalesEtSociales,
    revenuDisponible,
    tauxEffectifGlobal,
    totalAchatsHT,
    totalTVADeductibleAchats,
  } = result

  const avsRegimeLabel: Record<string, string> = {
    franchise: 'Franchise (exonéré)',
    degressif: 'Barème dégressif',
    normal: 'Taux plein 10.1%',
  }

  const chargeRatio = tauxEffectifGlobal
  const chargeLevel =
    chargeRatio < 0.2 ? 'low' : chargeRatio < 0.35 ? 'medium' : 'high'

  return (
    <div className="space-y-4">
      {/* Résumé exécutif */}
      <Card className="border-2 border-primary/20 bg-primary/5">
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="text-center space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">CA brut</p>
              <p className="text-lg font-bold">{formatCHF(caHT)}</p>
            </div>
            <div className="text-center space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Revenu net</p>
              <p className="text-lg font-bold">{formatCHF(revenuNet)}</p>
            </div>
            <div className="text-center space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Total charges</p>
              <p className="text-lg font-bold text-destructive">
                {formatCHF(totalChargesFiscalesEtSociales)}
              </p>
            </div>
            <div className="text-center space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Net disponible</p>
              <p className="text-xl font-bold text-green-600">{formatCHF(revenuDisponible)}</p>
            </div>
          </div>

          <Separator className="my-4" />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Taux de charge effectif global</span>
              <Badge
                variant={
                  chargeLevel === 'low'
                    ? 'success'
                    : chargeLevel === 'medium'
                    ? 'warning'
                    : 'destructive'
                }
              >
                {chargeLevel === 'low' ? 'Faible' : chargeLevel === 'medium' ? 'Modéré' : 'Élevé'}
              </Badge>
            </div>
            <span className="text-2xl font-bold">{formatPercent(tauxEffectifGlobal * 100)}</span>
          </div>

          {/* Barre de progression */}
          <div className="mt-3 h-2 bg-muted rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                chargeLevel === 'low'
                  ? 'bg-green-500'
                  : chargeLevel === 'medium'
                  ? 'bg-yellow-500'
                  : 'bg-red-500'
              }`}
              style={{ width: `${Math.min(tauxEffectifGlobal * 100, 100)}%` }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Détail des charges */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Revenu */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-muted-foreground" />
              Calcul du revenu net
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <ResultRow label="Chiffre d'affaires HT" value={formatCHF(caHT)} highlight />
            <Separator />
            <ResultRow
              label="Achats déductibles"
              value={`- ${formatCHF(totalAchatsHT)}`}
              sub={`${result.tva.isSubjectToVAT ? 'montant HT' : 'montant TTC'}`}
            />
            <ResultRow
              label="Autres charges"
              value={`- ${formatCHF(chargesDeductibles - totalAchatsHT)}`}
              sub="Frais pro, loyer, amortissements…"
            />
            <Separator />
            <ResultRow label="Revenu net" value={formatCHF(revenuNet)} highlight />
          </CardContent>
        </Card>

        {/* AVS / Cotisations sociales */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Shield className="h-4 w-4 text-blue-500" />
              AVS / AI / APG
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <ResultRow
              label="Régime"
              value={avsRegimeLabel[avs.regime]}
              sub="Caisse de compensation"
            />
            <ResultRow
              label="Taux appliqué"
              value={formatPercent(avs.tauxApplique * 100)}
              sub="Sur le revenu net d'activité"
            />
            <ResultRow
              label="Revenu déterminant"
              value={formatCHF(avs.revenuDeterminant)}
            />
            <Separator />
            <ResultRow
              label="Cotisation AVS/AI/APG"
              value={formatCHF(avs.cotisationAVS)}
              highlight
            />
            {avs.cotisationAVS > 0 && (
              <p className="text-xs text-muted-foreground pt-1">
                ✓ Déductible du revenu imposable IFD/ICC
              </p>
            )}
          </CardContent>
        </Card>

        {/* TVA */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Receipt className="h-4 w-4 text-purple-500" />
              TVA (LIVA)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="flex items-center gap-2 mb-2">
              {tva.isSubjectToVAT ? (
                <>
                  <AlertCircle className="h-4 w-4 text-orange-500" />
                  <span className="text-xs text-orange-600">
                    CA ≥ {formatCHF(SWISS_TAX_CONSTANTS.TVA_SEUIL)} — assujettissement obligatoire
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  <span className="text-xs text-green-600">
                    CA &lt; {formatCHF(SWISS_TAX_CONSTANTS.TVA_SEUIL)} — exonération possible
                  </span>
                </>
              )}
            </div>
            <ResultRow
              label="TVA collectée"
              value={formatCHF(tva.tvaCollectee)}
              sub={`Taux ${formatPercent(tva.vatRate * 100)} sur CA`}
            />
            <ResultRow
              label="TVA déductible (achats)"
              value={`- ${formatCHF(totalTVADeductibleAchats)}`}
              sub="Impôt préalable récupérable"
              positive
            />
            <Separator />
            <ResultRow
              label="TVA nette à reverser"
              value={formatCHF(tva.tvaNet)}
              highlight
            />
          </CardContent>
        </Card>

        {/* Impôts sur le revenu */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Landmark className="h-4 w-4 text-orange-500" />
              Impôts sur le revenu
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <ResultRow
              label="Revenu imposable"
              value={formatCHF(ifd.revenuImposable)}
              sub="Après déduction AVS"
            />
            <Separator />
            <ResultRow
              label="Impôt fédéral direct (IFD)"
              value={formatCHF(ifd.impotFederal)}
              sub={`Taux effectif: ${formatPercent(ifd.tauxEffectif * 100)}`}
            />
            <ResultRow
              label={`Impôt cantonal / communal (${cantonal.cantonLabel})`}
              value={formatCHF(cantonal.impotCantonal)}
              sub={`Taux indicatif: ${formatPercent(cantonal.tauxCantonal * 100)}`}
            />
            <Separator />
            <ResultRow
              label="Total impôts revenu"
              value={formatCHF(ifd.impotFederal + cantonal.impotCantonal)}
              highlight
            />
          </CardContent>
        </Card>
      </div>

      {/* Bilan final */}
      <Card className="border-green-200 bg-green-50/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Wallet className="h-4 w-4 text-green-600" />
            Bilan annuel
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-1">
            <ResultRow label="Revenu net" value={formatCHF(revenuNet)} />
            <ResultRow
              label="AVS / AI / APG"
              value={`- ${formatCHF(avs.cotisationAVS)}`}
            />
            <ResultRow
              label="TVA nette"
              value={`- ${formatCHF(tva.tvaNet)}`}
            />
            <ResultRow
              label="IFD + Impôt cantonal"
              value={`- ${formatCHF(ifd.impotFederal + cantonal.impotCantonal)}`}
            />
            <Separator className="my-2" />
            <ResultRow
              label="Revenu net disponible"
              value={formatCHF(revenuDisponible)}
              highlight
              positive
            />
            <ResultRow
              label="Revenu mensuel estimé"
              value={formatCHF(revenuDisponible / 12)}
              sub="(net disponible ÷ 12)"
              positive
            />
          </div>
        </CardContent>
      </Card>

      {/* Avertissement légal */}
      <div className="flex gap-2 p-3 bg-muted rounded-lg">
        <Building2 className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
        <p className="text-xs text-muted-foreground">
          <strong>Estimation indicative uniquement.</strong> Les taux cantonaux sont des moyennes
          indicatives. L'IFD utilise le barème 2025 simplifié. Consultez un fiduciaire ou
          l'Administration fédérale des contributions (AFC / ESTV) pour votre situation précise.
          AVS: caisse de compensation compétente selon votre lieu d'activité.
        </p>
      </div>
    </div>
  )
}
