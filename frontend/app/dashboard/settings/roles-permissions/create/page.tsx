'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Shield, X } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { toast } from 'react-hot-toast'

const PERMISSION_CATEGORIES = [
    {
        name: 'Dashboard',
        permissions: ['View Dashboard', 'Export Reports']
    },
    {
        name: 'Products',
        permissions: ['View Products', 'Create Products', 'Edit Products', 'Delete Products']
    },
    {
        name: 'Inventory',
        permissions: ['View Inventory', 'Adjust Stock', 'Transfer Stock', 'View Stock History']
    },
    {
        name: 'Sales',
        permissions: ['View Sales', 'Create Orders', 'Process Payments', 'Issue Refunds']
    },
    {
        name: 'Suppliers',
        permissions: ['View Suppliers', 'Create Suppliers', 'Edit Suppliers', 'Manage Ledger']
    },
    {
        name: 'Reports',
        permissions: ['View Reports', 'Generate Reports', 'Export Reports', 'Schedule Reports']
    },
]

export default function CreateCustomRolePage() {
    const router = useRouter()
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [roleName, setRoleName] = useState('')
    const [roleKey, setRoleKey] = useState('')
    const [selectedPermissions, setSelectedPermissions] = useState<Set<string>>(new Set())

    const handleRoleNameChange = (value: string) => {
        setRoleName(value)
        // Auto-generate key from name
        const key = value.toUpperCase().replace(/\s+/g, '_').replace(/[^A-Z_]/g, '')
        setRoleKey(key)
    }

    const togglePermission = (permission: string) => {
        const newSet = new Set(selectedPermissions)
        if (newSet.has(permission)) {
            newSet.delete(permission)
        } else {
            newSet.add(permission)
        }
        setSelectedPermissions(newSet)
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!roleName.trim()) {
            toast.error('Please enter a role name')
            return
        }

        if (selectedPermissions.size === 0) {
            toast.error('Please select at least one permission')
            return
        }

        setIsSubmitting(true)

        // Simulate API call
        setTimeout(() => {
            toast.success('Custom role created successfully')
            setIsSubmitting(false)
            router.push('/dashboard/settings/roles-permissions')
        }, 1000)
    }

    const handleCancel = () => {
        router.push('/dashboard/settings/roles-permissions')
    }

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6 bg-gray-50">
            <div className="flex items-center gap-4">
                <Button
                    variant="ghost"
                    onClick={handleCancel}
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
                        <h2 className="text-3xl font-bold tracking-tight text-gray-900">Create Custom Role</h2>
                        <p className="text-gray-500">Define a new role with custom permissions</p>
                    </div>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
                <Card className="bg-white shadow-sm border-gray-200">
                    <CardHeader>
                        <CardTitle className="text-gray-900">Role Details</CardTitle>
                        <CardDescription>Basic information about the role</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="roleName" className="text-gray-700 font-medium">
                                    Role Name <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="roleName"
                                    value={roleName}
                                    onChange={(e) => handleRoleNameChange(e.target.value)}
                                    placeholder="e.g., Sales Manager"
                                    className="mt-1.5 h-11 border-gray-300 bg-white"
                                    required
                                />
                            </div>
                            <div>
                                <Label htmlFor="roleKey" className="text-gray-700 font-medium">
                                    Role Key
                                </Label>
                                <Input
                                    id="roleKey"
                                    value={roleKey}
                                    onChange={(e) => setRoleKey(e.target.value.toUpperCase())}
                                    placeholder="Auto-generated from name"
                                    className="mt-1.5 h-11 border-gray-300 bg-gray-50"
                                />
                                <p className="text-xs text-gray-500 mt-1">Internal identifier for the role</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-white shadow-sm border-gray-200">
                    <CardHeader>
                        <CardTitle className="text-gray-900">Permissions</CardTitle>
                        <CardDescription>Select the permissions for this role</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-6">
                            {Array.isArray(PERMISSION_CATEGORIES) && PERMISSION_CATEGORIES.map((category) => (
                                <div key={category.name} className="border-b border-gray-200 pb-4 last:border-0">
                                    <h4 className="font-semibold text-gray-900 mb-3">{category.name}</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {Array.isArray(category.permissions) && category.permissions.map((permission) => (
                                            <div key={permission} className="flex items-center space-x-2">
                                                <Checkbox
                                                    id={permission}
                                                    checked={selectedPermissions.has(permission)}
                                                    onCheckedChange={() => togglePermission(permission)}
                                                />
                                                <Label
                                                    htmlFor={permission}
                                                    className="text-sm text-gray-700 cursor-pointer font-normal"
                                                >
                                                    {permission}
                                                </Label>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {selectedPermissions.size > 0 && (
                            <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                                <p className="text-sm text-green-800">
                                    <strong>{selectedPermissions.size}</strong> permissions selected
                                </p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <div className="flex items-center justify-end gap-4">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={handleCancel}
                        disabled={isSubmitting}
                        className="border-gray-300 text-gray-700 hover:bg-gray-50"
                    >
                        <X className="mr-2 h-4 w-4" />
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        disabled={isSubmitting || !roleName.trim()}
                        className="bg-green-600 hover:bg-green-700 text-white min-w-[140px]"
                    >
                        {isSubmitting ? (
                            <>Saving...</>
                        ) : (
                            <>
                                <Save className="mr-2 h-4 w-4" />
                                Create Role
                            </>
                        )}
                    </Button>
                </div>
            </form>
        </div>
    )
}
