'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useCreateBom, type BomStatus } from '@/hooks/useBom'
import { useProducts, type Product } from '@/hooks/useProducts'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { ArrowLeft, Save, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import Link from 'next/link'

export default function CreateBomPage() {
    const router = useRouter()
    const createMutation = useCreateBom()

    const [formData, setFormData] = useState<{
        name: string
        description: string
        productId: string
        version: string
        status: BomStatus
    }>({
        name: '',
        description: '',
        productId: '',
        version: '1.0',
        status: 'DRAFT',
    })

    // Load active products to choose as BOM parent product
    const { data: productsResponse } = useProducts({ status: 'active', limit: 100 })
    const products = useMemo(() => {
        if (!productsResponse) return [] as Product[]
        const raw = (productsResponse as any).data ?? productsResponse
        if (Array.isArray(raw)) return raw as Product[]
        if (Array.isArray((raw as any).data)) return (raw as any).data as Product[]
        return [] as Product[]
    }, [productsResponse])

    const selectedProduct = useMemo(
        () => products.find((p) => p.id === formData.productId),
        [products, formData.productId],
    )

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!formData.name || !formData.productId) {
            toast.error('Please fill in all required fields')
            return
        }

        try {
            const payload = {
                productId: formData.productId,
                version: formData.version || '1.0',
                name: formData.name.trim(),
                description: formData.description?.trim() || undefined,
                // Backend uses isActive flag; UI status maps to active/draft.
                isActive: formData.status === 'ACTIVE',
                // Start with no components; they can be managed from the detail page.
                items: [] as any[],
            }

            await createMutation.mutateAsync(payload as any)
            toast.success('BOM created successfully')
            router.push('/dashboard/bom')
        } catch (error) {
            toast.error('Failed to create BOM')
        }
    }

    return (
        <ProtectedRoute requiredPermission="bom.create">
            <div className="factory-section">
                <div className="factory-page-container">
                    <div className="space-y-6">
                        {/* Header */}
                        <div className="flex items-center gap-4">
                            <Link href="/dashboard/bom">
                                <Button variant="outline" size="icon">
                                    <ArrowLeft className="h-4 w-4" />
                                </Button>
                            </Link>
                            <div>
                                <h1 className="text-2xl font-bold text-gray-900">Create Bill of Materials</h1>
                                <p className="text-gray-500 mt-1">Define a new product assembly specification</p>
                            </div>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleSubmit}>
                            <Card className="bg-white border border-gray-200 shadow-sm">
                                <CardHeader>
                                    <CardTitle>BOM Information</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {/* BOM Name */}
                                        <div className="space-y-2">
                                            <Label htmlFor="name">
                                                BOM Name <span className="text-red-500">*</span>
                                            </Label>
                                            <Input
                                                id="name"
                                                value={formData.name}
                                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                                placeholder="e.g., Standard Widget Assembly"
                                                required
                                            />
                                        </div>

                                        {/* Version */}
                                        <div className="space-y-2">
                                            <Label htmlFor="version">Version</Label>
                                            <Input
                                                id="version"
                                                value={formData.version}
                                                onChange={(e) => setFormData({ ...formData, version: e.target.value })}
                                                placeholder="e.g., 1.0"
                                            />
                                        </div>

                                        {/* Product */}
                                        <div className="space-y-2">
                                            <Label htmlFor="productId">
                                                Product <span className="text-red-500">*</span>
                                            </Label>
                                            <Select
                                                value={formData.productId}
                                                onValueChange={(value) =>
                                                    setFormData((prev) => ({
                                                        ...prev,
                                                        productId: value,
                                                    }))
                                                }
                                            >
                                                <SelectTrigger id="productId">
                                                    <SelectValue placeholder="Select product" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {products.map((product) => (
                                                        <SelectItem key={product.id} value={product.id}>
                                                            {product.name} ({product.code || product.id})
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        {/* Status */}
                                        <div className="space-y-2">
                                            <Label htmlFor="status">Status</Label>
                                            <Select
                                                value={formData.status}
                                                onValueChange={(value) => setFormData({ ...formData, status: value as BomStatus })}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="DRAFT">Draft</SelectItem>
                                                    <SelectItem value="ACTIVE">Active</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>

                                    {/* Description */}
                                    <div className="space-y-2">
                                        <Label htmlFor="description">Description</Label>
                                        <Textarea
                                            id="description"
                                            value={formData.description}
                                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                            placeholder="Describe the BOM purpose and usage..."
                                            rows={4}
                                        />
                                    </div>

                                    {/* Actions */}
                                    <div className="flex justify-end gap-3 pt-4 border-t">
                                        <Link href="/dashboard/bom">
                                            <Button type="button" variant="outline">
                                                Cancel
                                            </Button>
                                        </Link>
                                        <Button
                                            type="submit"
                                            className="bg-green-600 hover:bg-green-700"
                                            disabled={createMutation.isPending}
                                        >
                                            {createMutation.isPending ? (
                                                <>
                                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                    Creating...
                                                </>
                                            ) : (
                                                <>
                                                    <Save className="mr-2 h-4 w-4" />
                                                    Create BOM
                                                </>
                                            )}
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        </form>
                    </div>
                </div>
            </div>
        </ProtectedRoute>
    )
}
