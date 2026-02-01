import { Badge } from "@/components/ui/badge"
import { roleBadgeColors, type UserRole } from "@/lib/rbac"

interface RoleBadgeProps {
  role: UserRole
  showDescription?: boolean
}

const roleDescriptions: Record<UserRole, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  moderator: "Moderator",
  auditor: "Auditor",
  user: "User",
}

export default function RoleBadge({ role, showDescription = false }: RoleBadgeProps) {
  return <Badge className={`${roleBadgeColors[role]} border`}>{showDescription ? roleDescriptions[role] : role}</Badge>
}
