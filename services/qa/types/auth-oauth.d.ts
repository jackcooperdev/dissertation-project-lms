declare module "@auth/oauth" {
  export function grabUsersFromExternal(
    users: string[],
    userModel: any
  ): Promise<{
    status: number
    data?: any
    error?: string
  }>

  export function localLogin(...args: any[]): Promise<any>
  export function localSignup(...args: any[]): Promise<any>
  export function exchangeToken(...args: any[]): Promise<any>
  export function refreshToken(...args: any[]): Promise<any>
}
