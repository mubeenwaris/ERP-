import axios from 'axios'
import { getSession } from 'next-auth/react'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: false,
})

// Request interceptor to add auth token and tenant ID from NextAuth session
apiClient.interceptors.request.use(
  async (config) => {
    if (typeof window !== 'undefined') {
      try {
        // Optimistically load cached values while we wait for NextAuth session
        const cachedAccessToken = localStorage.getItem('accessToken') || undefined
        const cachedTenantId = localStorage.getItem('tenantId') || undefined

        const urlPath = `${config.url ?? ''}`.toLowerCase()
        const isSuperAdminRequest = urlPath.includes('/super-admin/')

        if (!isSuperAdminRequest) {
          if (cachedAccessToken && !config.headers.Authorization) {
            config.headers.Authorization = `Bearer ${cachedAccessToken}`
          }

          if (cachedTenantId && !config.headers['X-Tenant-Id']) {
            config.headers['X-Tenant-Id'] = cachedTenantId
          }
        } else {
          delete config.headers.Authorization
          delete config.headers['X-Tenant-Id']
        }

        const session = await getSession()
        if (session?.accessToken) {
          if (!isSuperAdminRequest) {
            config.headers.Authorization = `Bearer ${session.accessToken}`
          } else {
            // ensure we don't leak tenant token into super admin requests
            delete config.headers.Authorization
          }

          let tenantId: string | undefined = session.user?.tenantId as string | undefined

          // Decode JWT payload as a fallback to extract tenantId
          if (!tenantId) {
            try {
              const tokenParts = session.accessToken.split('.')
              if (tokenParts.length === 3) {
                const payload = JSON.parse(atob(tokenParts[1]))
                tenantId = payload?.tenantId
              }
            } catch (decodeError) {
              console.debug('Unable to decode access token payload', decodeError)
            }
          }

          if (!tenantId) {
            tenantId = cachedTenantId
          }

          if (tenantId && !isSuperAdminRequest) {
            config.headers['X-Tenant-Id'] = tenantId
            // Keep cache updated so very early requests still include tenant header
            localStorage.setItem('tenantId', tenantId)
          } else if (isSuperAdminRequest) {
            delete config.headers['X-Tenant-Id']
          }

          // Cache the latest access token as well
          if (!isSuperAdminRequest) {
            localStorage.setItem('accessToken', session.accessToken)
          }
        }
      } catch (error) {
        console.error('Error getting session:', error)
      }
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor to handle errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const urlPath = `${error.config?.url ?? ''}`.toLowerCase()
    const isSuperAdminRequest = urlPath.includes('/super-admin/')

    if (error.response?.status === 401 && !isSuperAdminRequest) {
      // Redirect to login on unauthorized
      if (typeof window !== 'undefined') {
        window.location.href = '/auth/login'
      }
    }
    return Promise.reject(error)
  }
)

