/**
 * Swiss Self-Employed Tax Calculator (2025)
 *
 * Sources:
 * - AVS/AI/APG: ahv-iv.ch — taux 2025 pour indépendants: 10.1% (AVS 8.7% + AI 1.4% + APG 0.5% inclus dans le 10.1%)
 *   Franchise: CHF 9'800 (2025). Barème dégressif entre CHF 9'800 et CHF 56'900.
 * - TVA: estv.admin.ch — taux standard 8.1%, taux spécial hébergement 3.8%, taux réduit 2.6% (depuis 01.01.2024)
 *   Seuil d'assujettissement: CHF 100'000 de chiffre d'affaires imposable
 * - IFD: admin.ch — barème 2025 impôt fédéral direct (personnes physiques activité indépendante)
 * - Note: impôt cantonal varie fortement; on utilise des taux moyens indicatifs
 */

export const SWISS_TAX_CONSTANTS = {
  // AVS/AI/APG (taux global indépendants 2025)
  AVS_RATE: 0.101, // 10.1%
  AVS_MIN_THRESHOLD: 9800, // franchise 2025
  AVS_DEGRESSIVE_MAX: 56900, // seuil fin dégressif

  // TVA 2025
  TVA_STANDARD_RATE: 0.081, // 8.1%
  TVA_HEBERGEMENT_RATE: 0.038, // 3.8%
  TVA_REDUIT_RATE: 0.026, // 2.6%
  TVA_SEUIL: 100000, // seuil assujettissement CHF

  // Impôt fédéral direct (barème revenu activité lucrative indépendante 2025)
  IFD_BRACKETS: [
    { min: 0, max: 17800, rate: 0 },
    { min: 17800, max: 31600, rate: 0.0077 },
    { min: 31600, max: 41400, rate: 0.0088 },
    { min: 41400, max: 55200, rate: 0.0264 },
    { min: 55200, max: 72500, rate: 0.0297 },
    { min: 72500, max: 78100, rate: 0.0330 },
    { min: 78100, max: 103600, rate: 0.0363 },
    { min: 103600, max: 134600, rate: 0.0396 },
    { min: 134600, max: 176000, rate: 0.0429 },
    { min: 176000, max: 755200, rate: 0.0495 }, // taux maximum fédéral 11.5% mais base 8.5% max pour personnes physiques avec 35% déduction max
    { min: 755200, max: Infinity, rate: 0.1150 },
  ],

  // Taux canton moyen indicatif (varie selon canton et commune)
  // Genève ~35%, Zurich ~28%, Vaud ~30%, Berne ~30%, Valais ~25%
  CANTONAL_AVERAGE_RATE: 0.25, // taux moyen indicatif (à titre indicatif)
} as const

export type VatType = 'standard' | 'hebergement' | 'reduit' | 'exonere'
export type Canton =
  | 'AG' | 'AI' | 'AR' | 'BE' | 'BL' | 'BS' | 'FR' | 'GE'
  | 'GL' | 'GR' | 'JU' | 'LU' | 'NE' | 'NW' | 'OW' | 'SG'
  | 'SH' | 'SO' | 'SZ' | 'TG' | 'TI' | 'UR' | 'VD' | 'VS'
  | 'ZG' | 'ZH'

// Taux cantonaux indicatifs (% du revenu imposable, canton + commune moyenne)
export const CANTONAL_RATES: Record<Canton, { rate: number; label: string }> = {
  AG: { rate: 0.265, label: 'Argovie' },
  AI: { rate: 0.195, label: 'Appenzell Rh.-Int.' },
  AR: { rate: 0.235, label: 'Appenzell Rh.-Ext.' },
  BE: { rate: 0.310, label: 'Berne' },
  BL: { rate: 0.275, label: 'Bâle-Campagne' },
  BS: { rate: 0.265, label: 'Bâle-Ville' },
  FR: { rate: 0.280, label: 'Fribourg' },
  GE: { rate: 0.355, label: 'Genève' },
  GL: { rate: 0.225, label: 'Glaris' },
  GR: { rate: 0.245, label: 'Grisons' },
  JU: { rate: 0.295, label: 'Jura' },
  LU: { rate: 0.235, label: 'Lucerne' },
  NE: { rate: 0.320, label: 'Neuchâtel' },
  NW: { rate: 0.200, label: 'Nidwald' },
  OW: { rate: 0.195, label: 'Obwald' },
  SG: { rate: 0.255, label: 'Saint-Gall' },
  SH: { rate: 0.245, label: 'Schaffhouse' },
  SO: { rate: 0.270, label: 'Soleure' },
  SZ: { rate: 0.165, label: 'Schwyz' },
  TG: { rate: 0.255, label: 'Thurgovie' },
  TI: { rate: 0.265, label: 'Tessin' },
  UR: { rate: 0.220, label: 'Uri' },
  VD: { rate: 0.305, label: 'Vaud' },
  VS: { rate: 0.265, label: 'Valais' },
  ZG: { rate: 0.145, label: 'Zoug' },
  ZH: { rate: 0.275, label: 'Zurich' },
}

export interface PurchaseItem {
  id: string
  description: string
  amountHT: number
  vatType: VatType
  isDeductible: boolean
}

export interface TaxCalculationInput {
  revenueCA: number // Chiffre d'affaires brut HT
  canton: Canton
  isVATRegistered: boolean
  vatTypeCA: VatType
  purchases: PurchaseItem[]
  otherDeductions: number // autres charges déductibles (frais pro, amortissements, etc.)
}

export interface AVSResult {
  cotisationAVS: number
  tauxApplique: number
  regime: 'franchise' | 'degressif' | 'normal'
  revenuDeterminant: number
}

export interface TVAResult {
  tvaCollectee: number
  tvaDeductible: number
  tvaNet: number
  isSubjectToVAT: boolean
  vatRate: number
}

export interface IFDResult {
  impotFederal: number
  revenuImposable: number
  tauxEffectif: number
}

export interface CantonalResult {
  impotCantonal: number
  tauxCantonal: number
  cantonLabel: string
}

export interface TaxCalculationResult {
  // Revenus
  caHT: number
  chargesDeductibles: number
  revenuNet: number

  // AVS/AI/APG
  avs: AVSResult

  // TVA
  tva: TVAResult

  // Impôts sur le revenu
  ifd: IFDResult
  cantonal: CantonalResult

  // Totaux
  totalChargesFiscalesEtSociales: number
  revenuDisponible: number
  tauxEffectifGlobal: number

  // Détail achats
  totalAchatsHT: number
  totalTVADeductibleAchats: number
}

/**
 * Calcule la cotisation AVS/AI/APG pour un indépendant
 * Barème 2025: franchise CHF 9'800, dégressif jusqu'à CHF 56'900
 */
function calculateAVS(revenuNet: number): AVSResult {
  const { AVS_RATE, AVS_MIN_THRESHOLD, AVS_DEGRESSIVE_MAX } = SWISS_TAX_CONSTANTS

  if (revenuNet <= AVS_MIN_THRESHOLD) {
    return {
      cotisationAVS: 0,
      tauxApplique: 0,
      regime: 'franchise',
      revenuDeterminant: 0,
    }
  }

  // Régime dégressif: entre CHF 9'800 et CHF 56'900
  // Formule officielle: taux dégressif = 5.344 + 1.400 * (r / 47'100) %
  // (simplification - en pratique calculé par caisse de compensation)
  if (revenuNet <= AVS_DEGRESSIVE_MAX) {
    const ratio = (revenuNet - AVS_MIN_THRESHOLD) / (AVS_DEGRESSIVE_MAX - AVS_MIN_THRESHOLD)
    const tauxDegressif = 0.0534 + (AVS_RATE - 0.0534) * ratio
    const cotisation = revenuNet * tauxDegressif

    return {
      cotisationAVS: cotisation,
      tauxApplique: tauxDegressif,
      regime: 'degressif',
      revenuDeterminant: revenuNet,
    }
  }

  // Régime normal: 10.1% sur le revenu net
  return {
    cotisationAVS: revenuNet * AVS_RATE,
    tauxApplique: AVS_RATE,
    regime: 'normal',
    revenuDeterminant: revenuNet,
  }
}

function getVATRate(vatType: VatType): number {
  switch (vatType) {
    case 'standard': return SWISS_TAX_CONSTANTS.TVA_STANDARD_RATE
    case 'hebergement': return SWISS_TAX_CONSTANTS.TVA_HEBERGEMENT_RATE
    case 'reduit': return SWISS_TAX_CONSTANTS.TVA_REDUIT_RATE
    case 'exonere': return 0
  }
}

/**
 * Calcule la TVA nette à reverser
 */
function calculateTVA(
  caHT: number,
  isVATRegistered: boolean,
  vatTypeCA: VatType,
  purchases: PurchaseItem[]
): TVAResult {
  const vatRate = getVATRate(vatTypeCA)
  const tvaCollectee = isVATRegistered ? caHT * vatRate : 0

  const tvaDeductible = isVATRegistered
    ? purchases
        .filter(p => p.isDeductible)
        .reduce((sum, p) => sum + p.amountHT * getVATRate(p.vatType), 0)
    : 0

  return {
    tvaCollectee,
    tvaDeductible,
    tvaNet: Math.max(0, tvaCollectee - tvaDeductible),
    isSubjectToVAT: caHT >= SWISS_TAX_CONSTANTS.TVA_SEUIL,
    vatRate,
  }
}

/**
 * Calcule l'impôt fédéral direct (barème 2025)
 */
function calculateIFD(revenuImposable: number): IFDResult {
  if (revenuImposable <= 0) {
    return { impotFederal: 0, revenuImposable: 0, tauxEffectif: 0 }
  }

  let impot = 0
  for (const bracket of SWISS_TAX_CONSTANTS.IFD_BRACKETS) {
    if (revenuImposable <= bracket.min) break
    const taxable = Math.min(revenuImposable, bracket.max) - bracket.min
    impot += taxable * bracket.rate
  }

  return {
    impotFederal: impot,
    revenuImposable,
    tauxEffectif: revenuImposable > 0 ? impot / revenuImposable : 0,
  }
}

/**
 * Calcule l'impôt cantonal et communal (indicatif)
 */
function calculateCantonal(revenuImposable: number, canton: Canton): CantonalResult {
  const cantonData = CANTONAL_RATES[canton]
  const impot = revenuImposable > 0 ? revenuImposable * cantonData.rate : 0

  return {
    impotCantonal: impot,
    tauxCantonal: cantonData.rate,
    cantonLabel: cantonData.label,
  }
}

/**
 * Calcul principal — taxes complètes d'un indépendant suisse
 */
export function calculateSwissTaxes(input: TaxCalculationInput): TaxCalculationResult {
  const { revenueCA, canton, isVATRegistered, vatTypeCA, purchases, otherDeductions } = input

  // Charges déductibles (achats + autres)
  const totalAchatsHT = purchases.filter(p => p.isDeductible).reduce((s, p) => s + p.amountHT, 0)
  const totalTVADeductibleAchats = purchases
    .filter(p => p.isDeductible)
    .reduce((s, p) => s + p.amountHT * getVATRate(p.vatType), 0)

  const chargesDeductibles = totalAchatsHT + otherDeductions
  const revenuNet = Math.max(0, revenueCA - chargesDeductibles)

  // AVS/AI/APG
  const avs = calculateAVS(revenuNet)

  // TVA
  const tva = calculateTVA(revenueCA, isVATRegistered, vatTypeCA, purchases)

  // Revenu imposable = revenu net - cotisations AVS (déductibles)
  const revenuImposable = Math.max(0, revenuNet - avs.cotisationAVS)

  // Impôts sur le revenu
  const ifd = calculateIFD(revenuImposable)
  const cantonal = calculateCantonal(revenuImposable, canton)

  const totalChargesFiscalesEtSociales =
    avs.cotisationAVS + tva.tvaNet + ifd.impotFederal + cantonal.impotCantonal

  const revenuDisponible = Math.max(0, revenuNet - totalChargesFiscalesEtSociales)
  const tauxEffectifGlobal = revenuNet > 0 ? totalChargesFiscalesEtSociales / revenuNet : 0

  return {
    caHT: revenueCA,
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
  }
}
