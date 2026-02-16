import { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import axios from 'axios'

// Use internal URL for server-to-server calls if in Docker environment
const API_BASE_URL = process.env.NEXTAUTH_BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        tenantId: { label: 'Tenant ID', type: 'text' }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        // TenantId is required for multi-tenant login
        if (!credentials?.tenantId) {
          throw new Error('Tenant ID is required for login')
        }

        try {
          console.log('Attempting login with:', credentials.email, 'tenantId:', credentials.tenantId)

          const response = await axios.post(`${API_BASE_URL}/auth/login`, {
            email: credentials.email,
            password: credentials.password,
            tenantId: credentials.tenantId,
          }, {
            headers: {
              'Content-Type': 'application/json',
              'X-Tenant-Id': credentials.tenantId,
            },
            timeout: 10000, // 10 second timeout
          })

          console.log('Login response status:', response.status)
          console.log('Login response data:', response.data)

          if (response.data && response.data.user) {
            return {
              id: response.data.user.id,
              name: response.data.user.name,
              email: response.data.user.email,
              role: response.data.user.role,
              tenantId: response.data.user.tenantId, // ← NEW: Include tenantId
              accessToken: response.data.access_token,
            }
          }
        } catch (error) {
          console.error('Auth error:', error)

          // Type guard to check if error is an AxiosError
          if (error && typeof error === 'object' && 'response' in error) {
            const axiosError = error as any
            console.error('Error response status:', axiosError.response?.status)
            console.error('Error response data:', axiosError.response?.data)
          } else if (error && typeof error === 'object' && 'request' in error) {
            const axiosError = error as any
            console.error('No response received:', axiosError.request)
          } else if (error && typeof error === 'object' && 'message' in error) {
            const errorWithMessage = error as any
            console.error('Error setting up request:', errorWithMessage.message)
          } else {
            console.error('Unknown error occurred:', error)
          }
        }

        return null
      }
    })
  ],
  session: {
    strategy: 'jwt',
    maxAge: 365 * 24 * 60 * 60, // 1 year in seconds (session persists until manual sign-out)
  },
  callbacks: {
    async jwt({ token, user, trigger }) {
      // Initial sign in
      if (user) {
        token.accessToken = user.accessToken
        token.role = user.role
        token.tenantId = (user as any).tenantId // ← NEW: Include tenantId in token
        // Set token expiration to match session maxAge (1 year)
        token.exp = Math.floor(Date.now() / 1000) + (365 * 24 * 60 * 60)
      }

      // Always return token - no automatic expiration checks
      // This ensures the session persists until manual sign-out
      return token
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.sub!
        session.user.role = token.role
        session.user.tenantId = (token as any).tenantId // ← NEW: Include tenantId in session
        session.accessToken = token.accessToken
      }
      return session
    }
  },
  pages: {
    signIn: '/auth/login',
  },
  debug: true, // Enable debug mode
}
