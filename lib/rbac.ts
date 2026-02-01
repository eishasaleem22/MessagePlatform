
export type UserRole = "user" | "auditor" | "moderator" | "admin" | "super_admin"

export interface RolePermissions {
  [key: string]: string[]
}

export const rolePermissions: RolePermissions = {
  super_admin: ["all"],
  admin: ["manage_users", "manage_admins", "view_logs", "manage_content"],
  moderator: ["manage_users", "view_logs", "manage_content"],
  auditor: ["view_logs", "view_users"],
  user: ["view_profile"],
}

export const roleHierarchy: Record<UserRole, number> = {
  user: 0,
  auditor: 1,
  moderator: 2,
  admin: 3,
  super_admin: 4,
}

export const roleDescriptions: Record<UserRole, string> = {
  super_admin: "Full system access and control",
  admin: "User and system management",
  moderator: "Content and user moderation",
  auditor: "View logs and user information",
  user: "Regular user access",
}

export const roleBadgeColors: Record<UserRole, string> = {
  super_admin: "bg-red-500/20 text-red-700 border-red-200",
  admin: "bg-purple-500/20 text-purple-700 border-purple-200",
  moderator: "bg-blue-500/20 text-blue-700 border-blue-200",
  auditor: "bg-yellow-500/20 text-yellow-700 border-yellow-200",
  user: "bg-gray-500/20 text-gray-700 border-gray-200",
}

/**
 * Check if user has a specific role
 */
export function hasRole(userRole: UserRole, requiredRole: UserRole | UserRole[]): boolean {
  if (Array.isArray(requiredRole)) {
    return requiredRole.includes(userRole)
  }
  return userRole === requiredRole
}

/**
 * Check if user has a specific permission
 */
export function hasPermission(userRole: UserRole, permission: string): boolean {
  const permissions = rolePermissions[userRole] || []
  return permissions.includes("all") || permissions.includes(permission)
}

/**
 * Check if user role is higher or equal to required role
 */
export function hasRoleOrHigher(userRole: UserRole, requiredRole: UserRole): boolean {
  return roleHierarchy[userRole] >= roleHierarchy[requiredRole]
}

/**
 * Get user role from localStorage
 */
export function getUserRole(): UserRole | null {
  try {
    const userStr = localStorage.getItem("user")
    if (!userStr) return null
    const user = JSON.parse(userStr)
    return user.role || null
  } catch {
    return null
  }
}

/**
 * Check if current user can access admin panel
 */
export function canAccessAdmin(): boolean {
  const role = getUserRole()
  return role ? hasRoleOrHigher(role, "admin") : false
}

/**
 * Check if current user is super admin
 */
export function isSuperAdmin(): boolean {
  const role = getUserRole()
  return role === "super_admin"
}
