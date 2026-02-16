/**
 * Authentication Service
 * Direct JWT authentication with backend (no NextAuth)
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'

export interface LoginCredentials {
  email: string
  password: string
  tenantId: string
}

export interface RegisterData {
  name: string
  email: string
  password: string
  tenantId: string
  role?: 'ADMIN' | 'STAFF'
}

export interface User {
  id: string
  name: string
  email: string
  role: string
  tenantId: string
  branding?: {
    name: string
    logoUrl: string | null
    logoId: string | null
    updatedAt: string | null
  }
}

export interface LoginResponse {
  access_token: string
  user: User
}

export interface AuthError {
  statusCode: number
  message: string
  error: string
}

class AuthService {
  private readonly TOKEN_KEY = 'access_token'
  private readonly USER_KEY = 'user'
  private readonly TENANT_ID_KEY = 'tenantId'

  /**
   * Register a new user
   */
  async register(data: RegisterData): Promise<User> {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        // Try to parse error response
        try {
          const error: AuthError = await response.json()
          throw new Error(error.message || 'Registration failed')
        } catch (parseError) {
          // If response is not JSON, use status text
          throw new Error(`Registration failed: ${response.statusText || 'Unknown error'}`)
        }
      }

      const responseData = await response.json()
      
      // Handle wrapped response from ResponseInterceptor
      // Response format: { success: true, message: string, data: User }
      const user = responseData.data || responseData

      if (!user || !user.id) {
        throw new Error('Invalid response: user data missing')
      }

      return user
    } catch (error: any) {
      // Handle network errors (backend not running, CORS, etc.)
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error(
          `Cannot connect to backend server at ${API_BASE_URL}. ` +
          `Please ensure the backend is running on port 5000. ` +
          `Error: ${error.message}`
        )
      }
      // Re-throw other errors
      throw error
    }
  }

  /**
   * Login with credentials
   */
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      })

      if (!response.ok) {
        // Try to parse error response
        try {
          const error: AuthError = await response.json()
          throw new Error(error.message || 'Login failed')
        } catch (parseError) {
          // If response is not JSON, use status text
          throw new Error(`Login failed: ${response.statusText || 'Unknown error'}`)
        }
      }

      const responseData = await response.json()
      
      // Handle wrapped response from ResponseInterceptor
      // Response format: { success: true, message: string, data: { access_token, user } }
      const data = responseData.data || responseData

      // Validate response structure
      if (!data.access_token) {
        throw new Error('Invalid response: access_token missing')
      }

      if (!data.user) {
        throw new Error('Invalid response: user data missing')
      }

      if (!data.user.tenantId) {
        throw new Error('Invalid response: tenantId missing in user data')
      }

      // Store token and user info
      this.setToken(data.access_token)
      this.setUser(data.user)
      this.setTenantId(data.user.tenantId)

      return data
    } catch (error: any) {
      // Handle network errors (backend not running, CORS, etc.)
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error(
          `Cannot connect to backend server at ${API_BASE_URL}. ` +
          `Please ensure the backend is running on port 5000. ` +
          `Error: ${error.message}`
        )
      }
      // Re-throw other errors
      throw error
    }
  }

  /**
   * Logout - clear stored auth data
   */
  logout(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(this.TOKEN_KEY)
      localStorage.removeItem(this.USER_KEY)
      localStorage.removeItem(this.TENANT_ID_KEY)
    }
  }

  /**
   * Get stored access token
   */
  getToken(): string | null {
    if (typeof window === 'undefined') return null
    return localStorage.getItem(this.TOKEN_KEY)
  }

  /**
   * Get stored user info
   */
  getUser(): User | null {
    if (typeof window === 'undefined') return null
    const userStr = localStorage.getItem(this.USER_KEY)
    if (!userStr) return null
    try {
      return JSON.parse(userStr)
    } catch {
      return null
    }
  }

  /**
   * Get stored tenant ID
   */
  getTenantId(): string | null {
    if (typeof window === 'undefined') return null
    return localStorage.getItem(this.TENANT_ID_KEY) || this.getUser()?.tenantId || null
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return !!this.getToken()
  }

  /**
   * Set access token
   */
  private setToken(token: string): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem(this.TOKEN_KEY, token)
    }
  }

  /**
   * Set user info
   */
  private setUser(user: User): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem(this.USER_KEY, JSON.stringify(user))
    }
  }

  /**
   * Set tenant ID
   */
  private setTenantId(tenantId: string): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem(this.TENANT_ID_KEY, tenantId)
    }
  }

  /**
   * Check if token is expired (basic check)
   * Note: Backend will validate token, this is just a client-side check
   */
  isTokenExpired(): boolean {
    const token = this.getToken()
    if (!token) return true

    try {
      const parts = token.split('.')
      if (parts.length !== 3) return true

      const payload = JSON.parse(atob(parts[1]))
      const exp = payload.exp

      if (!exp) return false // No expiration means it doesn't expire (unlikely but possible)

      // Check if token is expired (with 5 minute buffer)
      return Date.now() >= (exp * 1000) - (5 * 60 * 1000)
    } catch {
      return true
    }
  }
}

export const authService = new AuthService()

