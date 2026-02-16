'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { toast } from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useCreateUser } from '@/hooks/useUsers'
import type { UserRole } from '@/hooks/useUsers'
import { useAvailableRoles } from '@/hooks/usePermissions'
import { ArrowLeft, Loader2, Save, UserPlus, AlertCircle } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'

interface UserFormData {
    name: string
    email: string
    password: string
    role: UserRole
}

export default function CreateUserPage() {
    const router = useRouter()
    const createMutation = useCreateUser()
    const { data: availableRoles, isLoading: rolesLoading } = useAvailableRoles()

    const {
        register,
        handleSubmit,
        setValue,
        watch,
        formState: { errors, isValid },
    } = useForm<UserFormData>({
        defaultValues: {
            name: '',
            email: '',
            password: '',
            role: 'STAFF' as UserRole,
        },
        mode: 'onChange',
    })

    const selectedRole = watch('role')
    const selectedRoleInfo = useMemo(() => {
        if (!availableRoles || !Array.isArray(availableRoles)) {
            return undefined
        }
        return availableRoles.find(r => r.value === selectedRole)
    }, [availableRoles, selectedRole])

    const onSubmit = async (data: UserFormData) => {
        try {
            await createMutation.mutateAsync({
                name: data.name,
                email: data.email,
                password: data.password,
                role: data.role,
                status: 'ACTIVE',
            })
            toast.success('User created successfully!')
            router.push('/dashboard/users')
        } catch (error: any) {
            const errorMessage = error?.response?.data?.message || error?.message || 'Failed to create user'
            toast.error(errorMessage)
            console.error('Error creating user:', error)
        }
    }

    const isLoading = createMutation.isPending

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
            <div className="flex items-center gap-4">
                <Button
                    variant="ghost"
                    onClick={() => router.push('/dashboard/users')}
                    className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                </Button>
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                        <UserPlus className="h-8 w-8 text-green-600" />
                        Create User
                    </h1>
                    <p className="text-gray-600 mt-1">Invite a new team member with role-based access control.</p>
                </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-xl">
                <Card className="bg-white border-gray-200 shadow-sm">
                    <CardHeader>
                        <CardTitle className="text-gray-900">User Details</CardTitle>
                        <CardDescription>Set up access credentials and permissions. Permissions are automatically assigned based on the selected role.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <Label htmlFor="name" className="text-gray-700 font-medium">
                                Full Name <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="name"
                                {...register('name', { 
                                    required: 'Full name is required',
                                    minLength: { value: 2, message: 'Name must be at least 2 characters' }
                                })}
                                placeholder="John Doe"
                                className="mt-1.5 h-11 border-gray-300"
                            />
                            {errors.name && <p className="text-sm text-red-600 mt-1">{errors.name.message}</p>}
                        </div>

                        <div>
                            <Label htmlFor="email" className="text-gray-700 font-medium">
                                Email Address <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="email"
                                type="email"
                                {...register('email', { 
                                    required: 'Email is required',
                                    pattern: {
                                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                                        message: 'Invalid email address'
                                    }
                                })}
                                placeholder="john.doe@factory.com"
                                className="mt-1.5 h-11 border-gray-300"
                            />
                            {errors.email && <p className="text-sm text-red-600 mt-1">{errors.email.message}</p>}
                        </div>

                        <div>
                            <Label htmlFor="password" className="text-gray-700 font-medium">
                                Password <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="password"
                                type="password"
                                {...register('password', { 
                                    required: 'Password is required',
                                    minLength: { value: 8, message: 'Password must be at least 8 characters' }
                                })}
                                placeholder="Enter secure password (min 8 characters)"
                                className="mt-1.5 h-11 border-gray-300"
                            />
                            {errors.password && <p className="text-sm text-red-600 mt-1">{errors.password.message}</p>}
                            <p className="text-xs text-gray-500 mt-1">Password will be securely hashed before storage.</p>
                        </div>

                        <div>
                            <Label htmlFor="role" className="text-gray-700 font-medium">
                                Role <span className="text-red-500">*</span>
                            </Label>
                            <Select
                                value={watch('role')}
                                onValueChange={(value) => setValue('role', value as UserRole, { shouldValidate: true })}
                                disabled={rolesLoading}
                            >
                                <SelectTrigger className="mt-1.5 h-11 border-gray-300">
                                    <SelectValue placeholder={rolesLoading ? "Loading roles..." : "Select a role"} />
                                </SelectTrigger>
                                <SelectContent>
                                    {rolesLoading ? (
                                        <SelectItem value="loading" disabled>Loading roles...</SelectItem>
                                    ) : Array.isArray(availableRoles) && availableRoles.length > 0 ? (
                                        availableRoles.map((role) => (
                                            <SelectItem key={role.value} value={role.value}>
                                                {role.label}
                                            </SelectItem>
                                        ))
                                    ) : (
                                        <SelectItem value="none" disabled>No roles available</SelectItem>
                                    )}
                                </SelectContent>
                            </Select>
                            {selectedRoleInfo && (
                                <Alert className="mt-2 bg-blue-50 border-blue-200">
                                    <AlertCircle className="h-4 w-4 text-blue-600" />
                                    <AlertDescription className="text-sm text-blue-800 mt-1">
                                        {selectedRoleInfo.description}
                                    </AlertDescription>
                                </Alert>
                            )}
                            {errors.role && <p className="text-sm text-red-600 mt-1">{errors.role.message}</p>}
                        </div>
                    </CardContent>
                </Card>

                <div className="flex items-center justify-end gap-4">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => router.push('/dashboard/users')}
                        disabled={isLoading}
                        className="border-gray-300 text-gray-700 hover:bg-gray-50"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        disabled={isLoading || !isValid || rolesLoading}
                        className="bg-green-600 hover:bg-green-700 text-white min-w-[120px] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isLoading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Creating...
                            </>
                        ) : (
                            <>
                                <Save className="mr-2 h-4 w-4" />
                                Create User
                            </>
                        )}
                    </Button>
                </div>
            </form>
        </div>
    )
}
