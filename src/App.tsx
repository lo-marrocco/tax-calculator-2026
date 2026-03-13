import { useState, useMemo } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { RevenueForm } from '@/components/RevenueForm'
import { PurchasesList } from '@/components/PurchasesList'
import { TaxResults } from '@/components/TaxResults'
import {
  calculateSwissTaxes,
  type Canton,
  type PurchaseItem,
  type VatType,
  type TaxCalculationInput,
} from '@/lib/swiss-tax-calculator'
import { formatCHF } from '@/lib/utils'
import { Calculator, ShoppingCart, BarChart3, Flag } from 'lucide-react'

const CURRENT_YEAR = 2025

interface AppState {
  revenueCA: number
  canton: Canton
  isVATRegistered: boolean
  vatTypeCA: VatType
  otherDeductions: number
  purchases: PurchaseItem[]
}

const INITIAL_STATE: AppState = {
  revenueCA: 0,
  canton: 'VD',
  isVATRegistered: false,
  vatTypeCA: 'standard',
  otherDeductions: 0,
  purchases: [],
}

let purchaseIdCounter = 1

export default function App() {
  const [state, setState] = useState<AppState>(INITIAL_STATE)

  function handleRevenueChange(field: string, value: number | string | boolean) {
    setState(prev => ({ ...prev, [field]: value }))
  }

  function handleAddPurchase(item: Omit<PurchaseItem, 'id'>) {
    const newItem: PurchaseItem = { ...item, id: String(purchaseIdCounter++) }
    setState(prev => ({ ...prev, purchases: [...prev.purchases, newItem] }))
  }

  function handleRemovePurchase(id: string) {
    setState(prev => ({ ...prev, purchases: prev.purchases.filter(p => p.id !== id) }))
  }

  function handleUpdatePurchase(id: string, field: keyof PurchaseItem, value: string | number | boolean) {
    setState(prev => ({
      ...prev,
      purchases: prev.purchases.map(p =>
        p.id === id ? { ...p, [field]: value } : p
      ),
    }))
  }

  const input: TaxCalculationInput = {
    revenueCA: state.revenueCA,
    canton: state.canton,
    isVATRegistered: state.isVATRegistered,
    vatTypeCA: state.vatTypeCA,
    purchases: state.purchases,
    otherDeductions: state.otherDeductions,
  }

  const result = useMemo(() => {
    if (state.revenueCA <= 0) return null
    return calculateSwissTaxes(input)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state])

  const deductiblePurchasesCount = state.purchases.filter(p => p.isDeductible).length

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50/50 to-white">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary rounded-lg">
                <Calculator className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-lg font-bold leading-tight">Calculateur Taxes Indépendant</h1>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Flag className="h-3 w-3" />
                  Suisse — Barèmes {CURRENT_YEAR}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {result && (
                <div className="hidden sm:flex items-center gap-4 text-sm">
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Net disponible</p>
                    <p className="font-bold text-green-600">{formatCHF(result.revenuDisponible)}</p>
                  </div>
                  <Separator orientation="vertical" className="h-8" />
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Taux de charge</p>
                    <p className="font-bold">{(result.tauxEffectifGlobal * 100).toFixed(1)}%</p>
                  </div>
                </div>
              )}
              <Badge variant="outline" className="text-xs hidden sm:flex">
                Estimation indicative
              </Badge>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6">
        <Tabs defaultValue="revenus" className="space-y-6">
          <TabsList className="grid grid-cols-3 w-full max-w-md">
            <TabsTrigger value="revenus" className="flex items-center gap-1.5">
              <Calculator className="h-3.5 w-3.5" />
              Revenus
            </TabsTrigger>
            <TabsTrigger value="achats" className="flex items-center gap-1.5">
              <ShoppingCart className="h-3.5 w-3.5" />
              Achats
              {deductiblePurchasesCount > 0 && (
                <Badge variant="secondary" className="h-4 w-4 p-0 text-xs flex items-center justify-center ml-1">
                  {deductiblePurchasesCount}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="resultats" className="flex items-center gap-1.5" disabled={!result}>
              <BarChart3 className="h-3.5 w-3.5" />
              Résultats
            </TabsTrigger>
          </TabsList>

          {/* Onglet Revenus */}
          <TabsContent value="revenus">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <Card>
                  <CardContent className="pt-6">
                    <RevenueForm
                      revenueCA={state.revenueCA}
                      canton={state.canton}
                      isVATRegistered={state.isVATRegistered}
                      vatTypeCA={state.vatTypeCA}
                      otherDeductions={state.otherDeductions}
                      onChange={handleRevenueChange}
                    />
                  </CardContent>
                </Card>
              </div>

              {/* Aide contextuelle */}
              <div className="space-y-4">
                <Card className="bg-blue-50/50 border-blue-100">
                  <CardContent className="pt-4 space-y-3 text-sm">
                    <h3 className="font-semibold text-blue-900">Que calcule cet outil?</h3>
                    <ul className="space-y-2 text-blue-800">
                      <li className="flex gap-2">
                        <span className="text-blue-500 font-bold mt-0.5">→</span>
                        <span><strong>AVS/AI/APG</strong> — cotisations sociales (10.1%)</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="text-blue-500 font-bold mt-0.5">→</span>
                        <span><strong>TVA</strong> — taux 2024+: 8.1%, 3.8%, 2.6%</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="text-blue-500 font-bold mt-0.5">→</span>
                        <span><strong>IFD</strong> — impôt fédéral direct 2025</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="text-blue-500 font-bold mt-0.5">→</span>
                        <span><strong>ICC</strong> — impôt cantonal et communal</span>
                      </li>
                    </ul>
                  </CardContent>
                </Card>

                <Card className="bg-amber-50/50 border-amber-100">
                  <CardContent className="pt-4 space-y-2 text-sm text-amber-800">
                    <h3 className="font-semibold">TVA Suisse 2024+</h3>
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span>Taux normal</span>
                        <strong>8.1%</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Hébergement</span>
                        <strong>3.8%</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Réduit (alimentaire…)</span>
                        <strong>2.6%</strong>
                      </div>
                      <Separator className="my-1 bg-amber-200" />
                      <div className="flex justify-between">
                        <span>Seuil assujettissement</span>
                        <strong>CHF 100'000</strong>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-green-50/50 border-green-100">
                  <CardContent className="pt-4 space-y-2 text-sm text-green-800">
                    <h3 className="font-semibold">AVS Indépendant 2025</h3>
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span>Taux plein</span>
                        <strong>10.1%</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Franchise (exonéré)</span>
                        <strong>≤ CHF 9'800</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Fin du dégressif</span>
                        <strong>CHF 56'900</strong>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* Onglet Achats */}
          <TabsContent value="achats">
            <Card>
              <CardContent className="pt-6">
                <PurchasesList
                  purchases={state.purchases}
                  isVATRegistered={state.isVATRegistered}
                  onAdd={handleAddPurchase}
                  onRemove={handleRemovePurchase}
                  onUpdate={handleUpdatePurchase}
                />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Onglet Résultats */}
          <TabsContent value="resultats">
            {result ? (
              <TaxResults result={result} />
            ) : (
              <Card>
                <CardContent className="py-12 text-center">
                  <BarChart3 className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-40" />
                  <p className="text-muted-foreground">
                    Saisissez votre chiffre d'affaires dans l'onglet "Revenus" pour voir vos résultats.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        {/* Quick preview mobile */}
        {result && (
          <div className="mt-6 sm:hidden">
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="pt-4 pb-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Net disponible</p>
                    <p className="text-lg font-bold text-green-600">
                      {formatCHF(result.revenuDisponible)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Taux de charge</p>
                    <p className="text-lg font-bold">
                      {(result.tauxEffectifGlobal * 100).toFixed(1)}%
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>

      <footer className="border-t mt-12 py-6 text-center text-xs text-muted-foreground">
        <p>Calculateur indépendant suisse — Barèmes {CURRENT_YEAR} — À titre indicatif uniquement</p>
        <p className="mt-1">Sources: AFC/ESTV · AHV-IV · admin.ch</p>
      </footer>
    </div>
  )
}
