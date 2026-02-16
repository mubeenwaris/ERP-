'use client'

import { useState } from 'react'
import { Lock, Save, Image as ImageIcon, X, Upload } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'react-hot-toast'

export default function AccountSettingsPage() {
    const [displayName, setDisplayName] = useState('Malind Tech')
    const [logoFile, setLogoFile] = useState<File | null>(null)
    const [logoPreview, setLogoPreview] = useState<string | null>(null)
    const [isSubmittingBranding, setIsSubmittingBranding] = useState(false)

    const [currentPassword, setCurrentPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [isSubmittingPassword, setIsSubmittingPassword] = useState(false)

    const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            // Validate file size (2MB max)
            if (file.size > 2 * 1024 * 1024) {
                toast.error('File size must be less than 2MB')
                return
            }

            // Validate file type
            if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
                toast.error('Only PNG, JPG, and WEBP files are allowed')
                return
            }

            setLogoFile(file)

            // Create preview
            const reader = new FileReader()
            reader.onloadend = () => {
                setLogoPreview(reader.result as string)
            }
            reader.readAsDataURL(file)
        }
    }

    const handleResetBranding = () => {
        setDisplayName('Malind Tech')
        setLogoFile(null)
        setLogoPreview(null)
        toast.success('Branding settings reset')
    }

    const handleSaveBranding = async () => {
        if (!displayName.trim()) {
            toast.error('Display name is required')
            return
        }

        setIsSubmittingBranding(true)

        // Simulate API call
        setTimeout(() => {
            toast.success('Branding settings saved successfully')
            setIsSubmittingBranding(false)
        }, 1000)
    }

    const handleClearPassword = () => {
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
    }

    const handleUpdatePassword = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!currentPassword || !newPassword || !confirmPassword) {
            toast.error('All password fields are required')
            return
        }

        if (newPassword.length < 8) {
            toast.error('New password must be at least 8 characters')
            return
        }

        if (newPassword !== confirmPassword) {
            toast.error('New password and confirmation do not match')
            return
        }

        setIsSubmittingPassword(true)

        // Simulate API call
        setTimeout(() => {
            toast.success('Password updated successfully')
            setIsSubmittingPassword(false)
            handleClearPassword()
        }, 1000)
    }

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6 bg-gray-50">
            <div className="flex items-center gap-3 mb-8">
                <div className="p-2 bg-green-100 rounded-lg">
                    <Lock className="h-6 w-6 text-green-600" />
                </div>
                <div>
                    <h2 className="text-3xl font-bold tracking-tight text-gray-900">Account Settings</h2>
                    <p className="text-gray-500">Manage your account branding and security settings</p>
                </div>
            </div>

            <div className="max-w-3xl space-y-6">
                {/* Branding Section */}
                <Card className="bg-white shadow-sm border-gray-200">
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <ImageIcon className="h-5 w-5 text-green-600" />
                            <CardTitle className="text-gray-900">Branding</CardTitle>
                        </div>
                        <CardDescription>Customize your account display name and logo</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div>
                            <Label htmlFor="displayName" className="text-gray-700 font-medium">
                                Display Name
                            </Label>
                            <Input
                                id="displayName"
                                value={displayName}
                                onChange={(e) => setDisplayName(e.target.value)}
                                placeholder="e.g., Malind Tech"
                                className="mt-1.5 h-11 border-gray-300 bg-white"
                            />
                            <p className="text-xs text-gray-500 mt-1">
                                Shown in the sidebar and dashboard welcome message
                            </p>
                        </div>

                        <div>
                            <Label className="text-gray-700 font-medium">Logo</Label>
                            <div className="mt-3 flex items-start gap-4">
                                {/* Logo Preview */}
                                <div className="flex-shrink-0">
                                    <div className="w-24 h-24 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center bg-gray-50 overflow-hidden">
                                        {logoPreview ? (
                                            <img
                                                src={logoPreview}
                                                alt="Logo preview"
                                                className="w-full h-full object-contain"
                                            />
                                        ) : (
                                            <img
                                                src="/images/logo.png"
                                                alt="Malind Tech Logo"
                                                className="w-full h-full object-contain p-2"
                                            />
                                        )}
                                    </div>
                                </div>

                                {/* Upload Controls */}
                                <div className="flex-1">
                                    <div className="flex items-center gap-2">
                                        <Input
                                            id="logo"
                                            type="file"
                                            accept=".png,.jpg,.jpeg,.webp"
                                            onChange={handleLogoChange}
                                            className="hidden"
                                        />
                                        <Label
                                            htmlFor="logo"
                                            className="cursor-pointer inline-flex items-center px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                                        >
                                            <Upload className="h-4 w-4 mr-2" />
                                            Choose File
                                        </Label>
                                        {logoFile && (
                                            <span className="text-sm text-gray-600">{logoFile.name}</span>
                                        )}
                                    </div>
                                    <p className="text-xs text-gray-500 mt-2">
                                        PNG, JPG, or WEBP. Max 2 MB. For the sharpest display, upload a square logo at least 256×256 pixels.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleResetBranding}
                                className="border-gray-300 text-gray-700 hover:bg-gray-50"
                            >
                                <X className="mr-2 h-4 w-4" />
                                Reset
                            </Button>
                            <Button
                                onClick={handleSaveBranding}
                                disabled={isSubmittingBranding}
                                className="bg-green-600 hover:bg-green-700 text-white min-w-[140px]"
                            >
                                {isSubmittingBranding ? (
                                    <>Saving...</>
                                ) : (
                                    <>
                                        <Save className="mr-2 h-4 w-4" />
                                        Save Branding
                                    </>
                                )}
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* Change Password Section */}
                <Card className="bg-white shadow-sm border-gray-200">
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <Lock className="h-5 w-5 text-green-600" />
                            <CardTitle className="text-gray-900">Change Password</CardTitle>
                        </div>
                        <CardDescription>Update your account password for enhanced security</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleUpdatePassword} className="space-y-4">
                            <div>
                                <Label htmlFor="currentPassword" className="text-gray-700 font-medium">
                                    Current Password
                                </Label>
                                <Input
                                    id="currentPassword"
                                    type="password"
                                    value={currentPassword}
                                    onChange={(e) => setCurrentPassword(e.target.value)}
                                    placeholder="Enter current password"
                                    className="mt-1.5 h-11 border-gray-300 bg-white"
                                />
                            </div>

                            <div>
                                <Label htmlFor="newPassword" className="text-gray-700 font-medium">
                                    New Password
                                </Label>
                                <Input
                                    id="newPassword"
                                    type="password"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="Enter new password (min 8 characters)"
                                    className="mt-1.5 h-11 border-gray-300 bg-white"
                                />
                            </div>

                            <div>
                                <Label htmlFor="confirmPassword" className="text-gray-700 font-medium">
                                    Confirm New Password
                                </Label>
                                <Input
                                    id="confirmPassword"
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="Confirm new password"
                                    className="mt-1.5 h-11 border-gray-300 bg-white"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={handleClearPassword}
                                    className="border-gray-300 text-gray-700 hover:bg-gray-50"
                                >
                                    <X className="mr-2 h-4 w-4" />
                                    Clear
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={isSubmittingPassword || !currentPassword || !newPassword || !confirmPassword}
                                    className="bg-green-600 hover:bg-green-700 text-white min-w-[160px]"
                                >
                                    {isSubmittingPassword ? (
                                        <>Updating...</>
                                    ) : (
                                        <>
                                            <Lock className="mr-2 h-4 w-4" />
                                            Update Password
                                        </>
                                    )}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
