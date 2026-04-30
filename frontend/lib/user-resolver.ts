import { apiClient } from './api-client'

interface User {
  id: string
  name: string
  email: string
  role: string
  status: string
}

class UserResolver {
  private userMap = new Map<string, User>()
  private loaded = false
  private loadingPromise: Promise<void> | null = null

  async loadUsers(): Promise<void> {
    if (this.loaded) return
    if (this.loadingPromise) return this.loadingPromise

    this.loadingPromise = this._loadUsers()
    await this.loadingPromise
    this.loadingPromise = null
  }

  private async _loadUsers(): Promise<void> {
    try {
      const res = await apiClient.get('/users')
      const users = res.data?.data || res.data || []
      
      this.userMap.clear()
      users.forEach((user: User) => {
        this.userMap.set(user.id, user)
      })
      
      this.loaded = true
    } catch (error) {
      console.error('Failed to load users:', error)
    }
  }

  getUser(id: string): User | undefined {
    return this.userMap.get(id)
  }

  getUserName(id: string): string {
    return this.userMap.get(id)?.name || 'Unknown'
  }

  getUserEmail(id: string): string {
    return this.userMap.get(id)?.email || ''
  }

  getUserRole(id: string): string {
    return this.userMap.get(id)?.role || ''
  }

  invalidate(): void {
    this.loaded = false
    this.userMap.clear()
  }
}

export const userResolver = new UserResolver()
