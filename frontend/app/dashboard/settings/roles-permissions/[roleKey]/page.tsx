'use client'

import { useState, useMemo } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Eye, Save, Shield } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'react-hot-toast'

interface Permission {
    module: string
    key: string
    label: string
    enabled: boolean
}

const ALL_PERMISSIONS: Permission[] = [
    // Dashboard
    { module: 'dashboard', key: 'read', label: 'View dashboard', enabled: false },
    { module: 'dashboard', key: 'export', label: 'Export reports', enabled: false },

    // Products
    { module: 'products', key: 'read', label: 'View products', enabled: false },
    { module: 'products', key: 'create', label: 'Create products', enabled: false },
    { module: 'products', key: 'update', label: 'Update products', enabled: false },
    { module: 'products', key: 'delete', label: 'Delete products', enabled: false },
    { module: 'products', key: 'bulk_import', label: 'Bulk import products', enabled: false },

    // Stock
    { module: 'stock', key: 'read', label: 'View stock', enabled: false },
    { module: 'stock', key: 'adjust', label: 'Adjust stock', enabled: false },
    { module: 'stock', key: 'transfer', label: 'Transfer stock', enabled: false },
    { module: 'stock', key: 'history', label: 'View stock history', enabled: false },

    // Sales
    { module: 'sales', key: 'read', label: 'View sales', enabled: false },
    { module: 'sales', key: 'create', label: 'Create orders', enabled: false },
    { module: 'sales', key: 'process_payment', label: 'Process payments', enabled: false },
    { module: 'sales', key: 'refund', label: 'Issue refunds', enabled: false },

    // Suppliers
    { module: 'suppliers', key: 'read', label: 'View suppliers', enabled: false },
    { module: 'suppliers', key: 'create', label: 'Create suppliers', enabled: false },
    { module: 'suppliers', key: 'update', label: 'Edit suppliers', enabled: false },
    { module: 'suppliers', key: 'ledger', label: 'Manage ledger', enabled: false },

    // Reports
    { module: 'reports', key: 'read', label: 'View reports', enabled: false },
    { module: 'reports', key: 'generate', label: 'Generate reports', enabled: false },
    { module: 'reports', key: 'export', label: 'Export reports', enabled: false },
    { module: 'reports', key: 'schedule', label: 'Schedule reports', enabled: false },

    // Users
    { module: 'users', key: 'read', label: 'View users', enabled: false },
    { module: 'users', key: 'create', label: 'Create users', enabled: false },
    { module: 'users', key: 'update', label: 'Edit users', enabled: false },
    { module: 'users', key: 'delete', label: 'Delete users', enabled: false },

    // Settings
    { module: 'settings', key: 'read', label: 'View settings', enabled: false },
    { module: 'settings', key: 'update', label: 'Update settings', enabled: false },
    { module: 'settings', key: 'roles', label: 'Manage roles', enabled: false },

    // Audit
    { module: 'audit', key: 'read', label: 'View audit logs', enabled: false },
    { module: 'audit', key: 'export', label: 'Export audit logs', enabled: false },
]

const ROLE_PERMISSIONS: Record<string, number> = {
    ADMIN: 58,
    MANAGER: 44,
    SALES_PERSON: 11,
    CASHIER: 7,
    WAREHOUSE_STAFF: 9,
    ACCOUNTANT: 14,
    VIEWER: 9,
    STAFF: 3,
}

const ROLE_NAMES: Record<string, string> = {
    ADMIN: 'ADMIN',
    MANAGER: 'MANAGER',
    SALES_PERSON: 'SALES PERSON',
    CASHIER: 'CASHIER',
    WAREHOUSE_STAFF: 'WAREHOUSE STAFF',
    ACCOUNTANT: 'ACCOUNTANT',
    VIEWER: 'VIEWER',
    STAFF: 'STAFF',
}

export default function ManageRolePermissionsPage() {
    const params = useParams()
    const router = useRouter()
    const roleKey = params.roleKey as string

    const [permissions, setPermissions] = useState<Permission[]>(() => {
        // Initialize permissions based on role
        const defaultPermissions = ALL_PERMISSIONS.map(p => ({ ...p }))

        if (roleKey === 'ADMIN') {
            // ADMIN has all permissions
            return defaultPermissions.map(p => ({ ...p, enabled: true }))
        } else {
            // Other roles have limited permissions (simplified logic)
            const enabledCount = ROLE_PERMISSIONS[roleKey] || 0
            return defaultPermissions.map((p, index) => ({
                ...p,
                enabled: index < enabledCount
            }))
        }
    })

    const [isSaving, setIsSaving] = useState(false)
    const [showPreview, setShowPreview] = useState(false)

    // Group permissions by module
    const groupedPermissions = useMemo(() => {
        const groups: Record<string, Permission[]> = {}

        if (Array.isArray(permissions)) {
            permissions.forEach(permission => {
                if (!groups[permission.module]) {
                    groups[permission.module] = []
                }
                groups[permission.module].push(permission)
            })
        }

        return groups
    }, [permissions])

    // Calculate enabled count
    const enabledCount = useMemo(() => {
        return Array.isArray(permissions) ? permissions.filter(p => p.enabled).length : 0
    }, [permissions])

    const handleTogglePermission = (module: string, key: string) => {
        setPermissions(prev =>
            prev.map(p =>
                p.module === module && p.key === key
                    ? { ...p, enabled: !p.enabled }
                    : p
            )
        )
    }

    const handleSave = async () => {
        setIsSaving(true)

        // Log permission payload
        const payload = {
            roleKey,
            permissions: permissions.filter(p => p.enabled).map(p => ({
                module: p.module,
                key: p.key,
            })),
            enabledCount: enabledCount,
        }

        console.log('Saving permissions:', payload)

        // Simulate API call
        setTimeout(() => {
            toast.success('Permissions saved successfully')
            setIsSaving(false)
        }, 1000)
    }

    const handleBack = () => {
        router.push('/dashboard/settings/roles-permissions')
    }

    if (!roleKey || !ROLE_NAMES[roleKey]) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-50">
                <div className="text-center">
                    <p className="text-red-500 mb-4">Invalid role</p>
                    <Button onClick={handleBack}>
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Roles
                    </Button>
                </div>
            </div>
        )
    }

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6 bg-gray-50">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button
                        variant="ghost"
                        onClick={handleBack}
                        className="text-gray-600 hover:text-gray-900"
                    >
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back
                    </Button>
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-green-100 rounded-lg">
                            <Shield className="h-6 w-6 text-green-600" />
                        </div>
                        <div>
                            <h2 className="text-3xl font-bold tracking-tight text-gray-900">
                                Manage Role Permissions
                            </h2>
                            <p className="text-gray-500">
                                Configure permissions for the <span className="font-semibold">{ROLE_NAMES[roleKey]}</span> role
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <Button
                        variant="outline"
                        onClick={() => setShowPreview(true)}
                        className="border-gray-300 text-gray-700 hover:bg-gray-50"
                    >
                        <Eye className="mr-2 h-4 w-4" />
                        Preview ({enabledCount})
                    </Button>
                    <Button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="bg-green-600 hover:bg-green-700 text-white min-w-[180px]"
                    >
                        {isSaving ? (
                            <>Saving...</>
                        ) : (
                            <>
                                <Save className="mr-2 h-4 w-4" />
                                Save Permissions
                            </>
                        )}
                    </Button>
                </div>
            </div>

            <div className="max-w-5xl space-y-4">
                {Object.entries(groupedPermissions).map(([moduleName, modulePermissions]) => {
                    const totalCount = modulePermissions.length
                    const enabledInModule = modulePermissions.filter(p => p.enabled).length
                    const percentage = (enabledInModule / totalCount) * 100

                    return (
                        <Card key={moduleName} className="bg-white shadow-sm border-gray-200">
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <div className="flex-1">
                                        <CardTitle className="text-gray-900 capitalize">{moduleName}</CardTitle>
                                        <p className="text-sm text-gray-500 mt-1">
                                            {totalCount} permission{totalCount !== 1 ? 's' : ''}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-sm font-semibold text-gray-900">
                                            {enabledInModule} / {totalCount}
                                        </div>
                                        <div className="text-xs text-gray-500">enabled</div>
                                    </div>
                                </div>
                                <div className="mt-3">
                                    <Progress
                                        value={percentage}
                                        className="h-2 bg-gray-100"
                                    />
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {Array.isArray(modulePermissions) && modulePermissions.map((permission) => (
                                        <div
                                            key={`${permission.module}-${permission.key}`}
                                            className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                                            onClick={() => handleTogglePermission(permission.module, permission.key)}
                                        >
                                            <Checkbox
                                                id={`${permission.module}-${permission.key}`}
                                                checked={permission.enabled}
                                                onCheckedChange={() => handleTogglePermission(permission.module, permission.key)}
                                            />
                                            <Label
                                                htmlFor={`${permission.module}-${permission.key}`}
                                                className="text-sm text-gray-700 cursor-pointer font-normal flex-1"
                                            >
                                                {permission.label}
                                            </Label>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    )
                })}
            </div>

            {/* Preview Dialog */}
            <Dialog open={showPreview} onOpenChange={setShowPreview}>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Permission Preview - {ROLE_NAMES[roleKey]}</DialogTitle>
                        <DialogDescription>
                            {enabledCount} permission{enabledCount !== 1 ? 's' : ''} enabled
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 mt-4">
                        {Object.entries(groupedPermissions).map(([moduleName, modulePermissions]) => {
                            const enabledInModule = modulePermissions.filter(p => p.enabled)

                            if (enabledInModule.length === 0) return null

                            return (
                                <div key={moduleName} className="border-b border-gray-200 pb-4 last:border-0">
                                    <h4 className="font-semibold text-gray-900 capitalize mb-2">
                                        {moduleName} ({enabledInModule.length})
                                    </h4>
                                    <ul className="space-y-1">
                                        {enabledInModule.map((permission) => (
                                            <li
                                                key={`${permission.module}-${permission.key}`}
                                                className="text-sm text-gray-600 flex items-center gap-2"
                                            >
                                                <div className="h-1.5 w-1.5 rounded-full bg-green-500" />
                                                {permission.label}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )
                        })}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    )
}
