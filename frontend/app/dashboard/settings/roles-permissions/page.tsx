'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Shield, Plus, Settings as SettingsIcon, Users } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'

const SYSTEM_ROLES = [
    {
        name: 'ADMIN',
        key: 'ADMIN',
        description: 'Full system access with all permissions',
        permissions: 58,
        totalPermissions: 58,
        color: 'bg-purple-100 text-purple-700 border-purple-200',
    },
    {
        name: 'MANAGER',
        key: 'MANAGER',
        description: 'Management access with most...',
        permissions: 44,
        totalPermissions: 58,
        color: 'bg-blue-100 text-blue-700 border-blue-200',
    },
    {
        name: 'SALES PERSON',
        key: 'SALES_PERSON',
        description: 'Sales and POS operations wit...',
        permissions: 11,
        totalPermissions: 58,
        color: 'bg-green-100 text-green-700 border-green-200',
    },
    {
        name: 'CASHIER',
        key: 'CASHIER',
        description: 'Cash handling and transactions',
        permissions: 7,
        totalPermissions: 58,
        color: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    },
    {
        name: 'WAREHOUSE STAFF',
        key: 'WAREHOUSE_STAFF',
        description: 'Inventory and stock management',
        permissions: 9,
        totalPermissions: 58,
        color: 'bg-orange-100 text-orange-700 border-orange-200',
    },
    {
        name: 'ACCOUNTANT',
        key: 'ACCOUNTANT',
        description: 'Financial records and reporting',
        permissions: 14,
        totalPermissions: 58,
        color: 'bg-indigo-100 text-indigo-700 border-indigo-200',
    },
    {
        name: 'VIEWER',
        key: 'VIEWER',
        description: 'Read-only access to reports',
        permissions: 9,
        totalPermissions: 58,
        color: 'bg-gray-100 text-gray-700 border-gray-200',
    },
    {
        name: 'STAFF',
        key: 'STAFF',
        description: 'Basic access for general staff',
        permissions: 3,
        totalPermissions: 58,
        color: 'bg-slate-100 text-slate-700 border-slate-200',
    },
]

export default function RolesPermissionsPage() {
    const router = useRouter()
    const [activeTab, setActiveTab] = useState('roles')

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6 bg-gray-50">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-100 rounded-lg">
                        <Shield className="h-6 w-6 text-green-600" />
                    </div>
                    <div>
                        <h2 className="text-3xl font-bold tracking-tight text-gray-900">Roles & Permissions</h2>
                        <p className="text-gray-500">Manage system roles and their access permissions</p>
                    </div>
                </div>
                <Button
                    onClick={() => router.push('/dashboard/settings/roles-permissions/create')}
                    className="bg-green-600 hover:bg-green-700 text-white"
                >
                    <Plus className="mr-2 h-4 w-4" />
                    Create Custom Role
                </Button>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
                <TabsList className="bg-white border border-gray-200">
                    <TabsTrigger value="roles" className="data-[state=active]:bg-green-50 data-[state=active]:text-green-700">
                        <Shield className="mr-2 h-4 w-4" />
                        Roles
                    </TabsTrigger>
                    <TabsTrigger value="templates" className="data-[state=active]:bg-green-50 data-[state=active]:text-green-700">
                        <Users className="mr-2 h-4 w-4" />
                        Role Templates
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="roles" className="space-y-4">
                    <Card className="bg-white shadow-sm border-gray-200">
                        <CardHeader>
                            <div className="flex items-center gap-2">
                                <Shield className="h-5 w-5 text-green-600" />
                                <CardTitle className="text-gray-900">System Roles</CardTitle>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {Array.isArray(SYSTEM_ROLES) && SYSTEM_ROLES.map((role) => (
                                    <Card key={role.key} className="bg-white border-gray-200 hover:border-green-300 transition-colors">
                                        <CardHeader className="pb-3">
                                            <div className="flex items-start justify-between">
                                                <div className="flex-1">
                                                    <CardTitle className="text-lg text-gray-900">{role.name}</CardTitle>
                                                    <div className={`inline-block px-2 py-0.5 rounded text-xs font-medium mt-2 ${role.color}`}>
                                                        {role.key}
                                                    </div>
                                                </div>
                                                <Shield className="h-5 w-5 text-gray-400" />
                                            </div>
                                        </CardHeader>
                                        <CardContent className="space-y-4">
                                            <p className="text-sm text-gray-500">{role.description}</p>

                                            <div>
                                                <div className="flex items-center justify-between mb-2">
                                                    <span className="text-sm text-gray-600">Permissions</span>
                                                    <span className="text-sm font-semibold text-gray-900">
                                                        {role.permissions} / {role.totalPermissions}
                                                    </span>
                                                </div>
                                                <Progress
                                                    value={(role.permissions / role.totalPermissions) * 100}
                                                    className="h-2 bg-gray-100"
                                                />
                                            </div>

                                            <Button
                                                variant="outline"
                                                className="w-full border-gray-300 text-gray-700 hover:bg-gray-50"
                                                onClick={() => router.push(`/dashboard/settings/roles-permissions/${role.key}`)}
                                            >
                                                <SettingsIcon className="mr-2 h-4 w-4" />
                                                Manage Permissions
                                            </Button>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Custom Roles Section */}
                    <Card className="bg-white shadow-sm border-gray-200">
                        <CardHeader>
                            <CardTitle className="text-gray-900">Custom Roles</CardTitle>
                            <CardDescription>Create and manage custom roles for your organization</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-col items-center justify-center py-12">
                                <div className="p-4 bg-gray-100 rounded-full mb-4">
                                    <Users className="h-12 w-12 text-gray-400" />
                                </div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-2">No custom roles created yet</h3>
                                <p className="text-gray-500 mb-6 text-center max-w-md">
                                    Get started by creating your first custom role with tailored permissions for your team
                                </p>
                                <Button
                                    onClick={() => router.push('/dashboard/settings/roles-permissions/create')}
                                    className="bg-green-600 hover:bg-green-700 text-white"
                                >
                                    <Plus className="mr-2 h-4 w-4" />
                                    Create Your First Custom Role
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="templates" className="space-y-4">
                    <Card className="bg-white shadow-sm border-gray-200">
                        <CardHeader>
                            <CardTitle className="text-gray-900">System Roles</CardTitle>
                            <CardDescription>Pre-defined role templates with standard permissions</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-3">
                                {Array.isArray(SYSTEM_ROLES) && SYSTEM_ROLES.map((role) => (
                                    <div
                                        key={role.key}
                                        className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                                    >
                                        <div className="flex items-center gap-4 flex-1">
                                            <Shield className="h-5 w-5 text-green-600" />
                                            <div>
                                                <h4 className="font-semibold text-gray-900">{role.name}</h4>
                                                <p className="text-sm text-gray-500">{role.description}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <div className="text-right">
                                                <div className="text-sm text-gray-500">Permissions</div>
                                                <div className="text-sm font-semibold text-gray-900">
                                                    {role.permissions} / {role.totalPermissions}
                                                </div>
                                            </div>
                                            <div className={`px-3 py-1 rounded text-xs font-medium ${role.color}`}>
                                                {role.key}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-white shadow-sm border-gray-200">
                        <CardHeader>
                            <CardTitle className="text-gray-900">Custom Roles</CardTitle>
                            <CardDescription>Your organization's custom role templates</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-col items-center justify-center py-12">
                                <div className="p-4 bg-gray-100 rounded-full mb-4">
                                    <Users className="h-12 w-12 text-gray-400" />
                                </div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-2">No custom templates yet</h3>
                                <p className="text-gray-500 mb-6">Custom roles will appear here once created</p>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )
}
