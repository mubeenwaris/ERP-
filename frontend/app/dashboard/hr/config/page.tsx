'use client'

import { useEffect, useState } from 'react'
import { apiClient } from '@/lib/api-client'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

type TaxRule = {
  id: string
  countryCode: string
  name: string
  slabMin: string
  slabMax: string | null
  ratePercent: string
  effectiveFrom: string
  effectiveTo: string | null
  isActive: boolean
}

type SalaryComponent = {
  id: string
  code: string
  name: string
  type: 'EARNING' | 'DEDUCTION'
  category?: string | null
  calculationType: 'FIXED_AMOUNT' | 'PERCENTAGE'
  amount?: string | null
  percentage?: string | null
  formula?: string | null
  isTaxable: boolean
  isDefault: boolean
  isActive: boolean
  effectiveFrom: string
  effectiveTo?: string | null
}

export default function HrConfigPage() {
  const [taxRules, setTaxRules] = useState<TaxRule[]>([])
  const [salaryComponents, setSalaryComponents] = useState<SalaryComponent[]>([])
  const [loading, setLoading] = useState(false)
  const [compLoading, setCompLoading] = useState(false)
  
  // Tax Rule Dialog
  const [dialogOpen, setDialogOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    countryCode: '',
    name: '',
    slabMin: '',
    slabMax: '',
    ratePercent: '',
    effectiveFrom: '',
    effectiveTo: '',
  })

  useEffect(() => {
    void fetchTaxRules()
    void fetchSalaryComponents()
  }, [])

  // Salary Components
  const [compDialogOpen, setCompDialogOpen] = useState(false)
  const [compSaving, setCompSaving] = useState(false)
  const [compForm, setCompForm] = useState({
    code: '',
    name: '',
    type: 'EARNING' as 'EARNING' | 'DEDUCTION',
    category: '',
    calculationType: 'FIXED_AMOUNT' as 'FIXED_AMOUNT' | 'PERCENTAGE',
    amount: '',
    percentage: '',
    formula: '',
    isTaxable: false,
    effectiveFrom: new Date().toISOString().slice(0, 10),
    effectiveTo: '',
  })

  const fetchSalaryComponents = async () => {
    setCompLoading(true)
    try {
      const res = await apiClient.get('/hr/config/salary-components')
      const payload: any = res.data
      let components: SalaryComponent[] = []
      if (Array.isArray(payload)) {
        components = payload
      } else if (Array.isArray(payload?.data)) {
        components = payload.data
      } else if (Array.isArray(payload?.data?.data)) {
        components = payload.data.data
      }
      setSalaryComponents(components)
    } catch (error) {
      console.error('Failed to load salary components', error)
      setSalaryComponents([])
    } finally {
      setCompLoading(false)
    }
  }

  const openCompDialog = () => {
    setCompForm({
      code: '',
      name: '',
      type: 'EARNING',
      category: '',
      calculationType: 'FIXED_AMOUNT',
      amount: '',
      percentage: '',
      formula: '',
      isTaxable: false,
      effectiveFrom: new Date().toISOString().slice(0, 10),
      effectiveTo: '',
    })
    setCompDialogOpen(true)
  }

  const saveSalaryComponent = async () => {
    if (!compForm.code.trim() || !compForm.name.trim() || !compForm.effectiveFrom) {
      return
    }
    setCompSaving(true)
    try {
      await apiClient.post('/hr/config/salary-components', {
        code: compForm.code.trim(),
        name: compForm.name.trim(),
        type: compForm.type,
        category: compForm.category.trim() || null,
        calculationType: compForm.calculationType,
        amount: compForm.calculationType === 'FIXED_AMOUNT' && compForm.amount ? compForm.amount : null,
        percentage: compForm.calculationType === 'PERCENTAGE' && compForm.percentage ? compForm.percentage : null,
        formula: compForm.formula.trim() || null,
        isTaxable: compForm.isTaxable,
        isDefault: false,
        isActive: true,
        effectiveFrom: compForm.effectiveFrom,
        effectiveTo: compForm.effectiveTo || null,
      })
      setCompDialogOpen(false)
      await fetchSalaryComponents()
    } catch (error) {
      console.error('Failed to create salary component', error)
    } finally {
      setCompSaving(false)
    }
  }

  const deleteSalaryComponent = async (id: string) => {
    if (!confirm('Are you sure you want to delete this salary component?')) return
    try {
      await apiClient.delete(`/hr/config/salary-components/${id}`)
      await fetchSalaryComponents()
    } catch (error) {
      console.error('Failed to delete salary component', error)
    }
  }

  const fetchTaxRules = async () => {
    setLoading(true)
    try {
      const res = await apiClient.get<TaxRule[] | { data?: any }>('/hr/config/tax-rules')
      const payload: any = res.data

      // Handle different response shapes:
      // - direct array
      // - { data: TaxRule[] }
      // - { data: { data: TaxRule[] } }
      if (Array.isArray(payload)) {
        setTaxRules(payload)
      } else if (Array.isArray(payload?.data)) {
        setTaxRules(payload.data)
      } else if (Array.isArray(payload?.data?.data)) {
        setTaxRules(payload.data.data)
      } else {
        setTaxRules([])
      }
    } catch (error) {
      console.error('Failed to load tax rules', error)
      setTaxRules([])
    } finally {
      setLoading(false)
    }
  }

  const openDialog = () => {
    setForm({
      countryCode: '',
      name: '',
      slabMin: '',
      slabMax: '',
      ratePercent: '',
      effectiveFrom: '',
      effectiveTo: '',
    })
    setDialogOpen(true)
  }

  const saveTaxRule = async () => {
    if (
      !form.countryCode.trim() ||
      !form.name.trim() ||
      !form.slabMin.trim() ||
      !form.ratePercent.trim() ||
      !form.effectiveFrom.trim()
    ) {
      return
    }

    setSaving(true)
    try {
      await apiClient.post('/hr/config/tax-rules', {
        countryCode: form.countryCode.trim(),
        name: form.name.trim(),
        // Backend DTO expects decimal values as strings (IsDecimal)
        slabMin: form.slabMin.trim(),
        slabMax: form.slabMax.trim() ? form.slabMax.trim() : null,
        ratePercent: form.ratePercent.trim(),
        effectiveFrom: form.effectiveFrom,
        effectiveTo: form.effectiveTo || null,
        isActive: true,
      })
      setDialogOpen(false)
      await fetchTaxRules()
    } catch (error) {
      console.error('Failed to create tax rule', error)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">HR Configuration</h2>
          <p className="text-gray-500 mt-1">
            Manage tax rules and salary components used by payroll and leave modules.
          </p>
        </div>
      </div>

      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="text-lg font-semibold text-gray-900">Tax Rules</CardTitle>
          <Button
            size="sm"
            className="bg-blue-600 hover:bg-blue-700 text-white"
            onClick={openDialog}
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Tax Rule
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-gray-500 py-8 text-center">Loading tax rules...</div>
          ) : taxRules.length === 0 ? (
            <div className="text-gray-500 py-8 text-center">No tax rules configured yet.</div>
          ) : (
            <div className="rounded-md border border-gray-200 overflow-hidden">
              <Table>
                <TableHeader className="bg-gray-50">
                  <TableRow>
                    <TableHead className="font-semibold text-gray-900">Country</TableHead>
                    <TableHead className="font-semibold text-gray-900">Name</TableHead>
                    <TableHead className="font-semibold text-gray-900">Slab Min</TableHead>
                    <TableHead className="font-semibold text-gray-900">Slab Max</TableHead>
                    <TableHead className="font-semibold text-gray-900">Rate %</TableHead>
                    <TableHead className="font-semibold text-gray-900">Effective From</TableHead>
                    <TableHead className="font-semibold text-gray-900">Effective To</TableHead>
                    <TableHead className="font-semibold text-gray-900">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {taxRules.map((rule) => (
                    <TableRow key={rule.id}>
                      <TableCell className="text-gray-700">{rule.countryCode}</TableCell>
                      <TableCell className="text-gray-700">{rule.name}</TableCell>
                      <TableCell className="text-gray-700">{rule.slabMin}</TableCell>
                      <TableCell className="text-gray-700">{rule.slabMax ?? '-'}</TableCell>
                      <TableCell className="text-gray-700">{rule.ratePercent}</TableCell>
                      <TableCell className="text-gray-700">
                        {new Date(rule.effectiveFrom).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-gray-700">
                        {rule.effectiveTo ? new Date(rule.effectiveTo).toLocaleDateString() : '-'}
                      </TableCell>
                      <TableCell className="text-gray-700">
                        {rule.isActive ? (
                          <span className="text-green-700">Active</span>
                        ) : (
                          <span className="text-gray-500">Inactive</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Salary Components Section */}
      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="text-lg font-semibold text-gray-900">Salary Components</CardTitle>
          <Button
            size="sm"
            className="bg-green-600 hover:bg-green-700 text-white"
            onClick={openCompDialog}
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Component
          </Button>
        </CardHeader>
        <CardContent>
          {compLoading ? (
            <div className="text-gray-500 py-8 text-center">Loading salary components...</div>
          ) : salaryComponents.length === 0 ? (
            <div className="text-gray-500 py-8 text-center">
              No salary components configured yet. Create components like Basic Salary, HRA, Tax, etc.
            </div>
          ) : (
            <div className="rounded-md border border-gray-200 overflow-hidden">
              <Table>
                <TableHeader className="bg-gray-50">
                  <TableRow>
                    <TableHead className="font-semibold text-gray-900">Code</TableHead>
                    <TableHead className="font-semibold text-gray-900">Name</TableHead>
                    <TableHead className="font-semibold text-gray-900">Type</TableHead>
                    <TableHead className="font-semibold text-gray-900">Calculation</TableHead>
                    <TableHead className="font-semibold text-gray-900">Value</TableHead>
                    <TableHead className="font-semibold text-gray-900">Taxable</TableHead>
                    <TableHead className="font-semibold text-gray-900">Effective From</TableHead>
                    <TableHead className="font-semibold text-gray-900 w-24">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {salaryComponents.map((comp) => (
                    <TableRow key={comp.id}>
                      <TableCell className="text-gray-700 font-medium">{comp.code}</TableCell>
                      <TableCell className="text-gray-700">{comp.name}</TableCell>
                      <TableCell className="text-gray-700">
                        <span className={`inline-flex px-2 py-0.5 rounded text-xs ${comp.type === 'EARNING' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {comp.type}
                        </span>
                      </TableCell>
                      <TableCell className="text-gray-700">{comp.calculationType}</TableCell>
                      <TableCell className="text-gray-700">
                        {comp.calculationType === 'FIXED_AMOUNT' ? comp.amount : comp.percentage ? `${comp.percentage}%` : '-'}
                      </TableCell>
                      <TableCell className="text-gray-700">{comp.isTaxable ? 'Yes' : 'No'}</TableCell>
                      <TableCell className="text-gray-700">
                        {new Date(comp.effectiveFrom).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-gray-700">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={() => deleteSalaryComponent(comp.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Salary Component Dialog */}
      <Dialog open={compDialogOpen} onOpenChange={setCompDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Add Salary Component</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1">
                <Label className="text-sm text-gray-700">Code</Label>
                <Input
                  className="bg-gray-50 border-gray-200"
                  value={compForm.code}
                  onChange={(e) => setCompForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                  placeholder="e.g. BASIC"
                />
              </div>
              <div className="grid gap-1">
                <Label className="text-sm text-gray-700">Name</Label>
                <Input
                  className="bg-gray-50 border-gray-200"
                  value={compForm.name}
                  onChange={(e) => setCompForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Basic Salary"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1">
                <Label className="text-sm text-gray-700">Type</Label>
                <Select
                  value={compForm.type}
                  onValueChange={(v) => setCompForm((p) => ({ ...p, type: v as 'EARNING' | 'DEDUCTION' }))}
                >
                  <SelectTrigger className="bg-gray-50 border-gray-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="EARNING">Earning</SelectItem>
                    <SelectItem value="DEDUCTION">Deduction</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1">
                <Label className="text-sm text-gray-700">Calculation Type</Label>
                <Select
                  value={compForm.calculationType}
                  onValueChange={(v) => setCompForm((p) => ({ ...p, calculationType: v as 'FIXED_AMOUNT' | 'PERCENTAGE' }))}
                >
                  <SelectTrigger className="bg-gray-50 border-gray-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FIXED_AMOUNT">Fixed Amount</SelectItem>
                    <SelectItem value="PERCENTAGE">Percentage</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {compForm.calculationType === 'FIXED_AMOUNT' ? (
              <div className="grid gap-1">
                <Label className="text-sm text-gray-700">Amount</Label>
                <Input
                  type="number"
                  className="bg-gray-50 border-gray-200"
                  value={compForm.amount}
                  onChange={(e) => setCompForm((p) => ({ ...p, amount: e.target.value }))}
                  placeholder="e.g. 50000"
                />
              </div>
            ) : (
              <div className="grid gap-1">
                <Label className="text-sm text-gray-700">Percentage</Label>
                <Input
                  type="number"
                  className="bg-gray-50 border-gray-200"
                  value={compForm.percentage}
                  onChange={(e) => setCompForm((p) => ({ ...p, percentage: e.target.value }))}
                  placeholder="e.g. 10"
                />
              </div>
            )}
            <div className="grid gap-1">
              <Label className="text-sm text-gray-700">Category (optional)</Label>
              <Input
                className="bg-gray-50 border-gray-200"
                value={compForm.category}
                onChange={(e) => setCompForm((p) => ({ ...p, category: e.target.value }))}
                placeholder="e.g. Allowances, Deductions"
              />
            </div>
            <div className="grid gap-1">
              <Label className="text-sm text-gray-700">Formula (optional)</Label>
              <Input
                className="bg-gray-50 border-gray-200"
                value={compForm.formula}
                onChange={(e) => setCompForm((p) => ({ ...p, formula: e.target.value }))}
                placeholder="e.g. BASIC * 0.1"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1">
                <Label className="text-sm text-gray-700">Effective From</Label>
                <Input
                  type="date"
                  className="bg-gray-50 border-gray-200"
                  value={compForm.effectiveFrom}
                  onChange={(e) => setCompForm((p) => ({ ...p, effectiveFrom: e.target.value }))}
                />
              </div>
              <div className="grid gap-1">
                <Label className="text-sm text-gray-700">Effective To (optional)</Label>
                <Input
                  type="date"
                  className="bg-gray-50 border-gray-200"
                  value={compForm.effectiveTo}
                  onChange={(e) => setCompForm((p) => ({ ...p, effectiveTo: e.target.value }))}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isTaxable"
                checked={compForm.isTaxable}
                onChange={(e) => setCompForm((p) => ({ ...p, isTaxable: e.target.checked }))}
                className="h-4 w-4 rounded border-gray-300"
              />
              <Label htmlFor="isTaxable" className="text-sm text-gray-700 cursor-pointer">
                This component is taxable
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              className="border-gray-200"
              onClick={() => setCompDialogOpen(false)}
              disabled={compSaving}
            >
              Cancel
            </Button>
            <Button
              onClick={saveSalaryComponent}
              disabled={compSaving || !compForm.code.trim() || !compForm.name.trim()}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {compSaving ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Add Tax Rule</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1">
                <label className="text-sm text-gray-700">Country Code</label>
                <Input
                  className="bg-gray-50 border-gray-200"
                  value={form.countryCode}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, countryCode: e.target.value.toUpperCase() }))
                  }
                  placeholder="e.g. PK"
                />
              </div>
              <div className="grid gap-1">
                <label className="text-sm text-gray-700">Name</label>
                <Input
                  className="bg-gray-50 border-gray-200"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Income Tax Slab A"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="grid gap-1">
                <label className="text-sm text-gray-700">Slab Min</label>
                <Input
                  type="number"
                  className="bg-gray-50 border-gray-200"
                  value={form.slabMin}
                  onChange={(e) => setForm((p) => ({ ...p, slabMin: e.target.value }))}
                />
              </div>
              <div className="grid gap-1">
                <label className="text-sm text-gray-700">Slab Max (optional)</label>
                <Input
                  type="number"
                  className="bg-gray-50 border-gray-200"
                  value={form.slabMax}
                  onChange={(e) => setForm((p) => ({ ...p, slabMax: e.target.value }))}
                />
              </div>
              <div className="grid gap-1">
                <label className="text-sm text-gray-700">Rate %</label>
                <Input
                  type="number"
                  className="bg-gray-50 border-gray-200"
                  value={form.ratePercent}
                  onChange={(e) => setForm((p) => ({ ...p, ratePercent: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1">
                <label className="text-sm text-gray-700">Effective From</label>
                <Input
                  type="date"
                  className="bg-gray-50 border-gray-200"
                  value={form.effectiveFrom}
                  onChange={(e) => setForm((p) => ({ ...p, effectiveFrom: e.target.value }))}
                />
              </div>
              <div className="grid gap-1">
                <label className="text-sm text-gray-700">Effective To (optional)</label>
                <Input
                  type="date"
                  className="bg-gray-50 border-gray-200"
                  value={form.effectiveTo}
                  onChange={(e) => setForm((p) => ({ ...p, effectiveTo: e.target.value }))}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              className="border-gray-200"
              onClick={() => setDialogOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              onClick={saveTaxRule}
              disabled={
                saving ||
                !form.countryCode.trim() ||
                !form.name.trim() ||
                !form.slabMin.trim() ||
                !form.ratePercent.trim() ||
                !form.effectiveFrom.trim()
              }
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}


