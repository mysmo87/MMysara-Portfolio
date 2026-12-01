export type Role = "admin" | "reviewer" | "viewer";

/** Role-based access control for the administration portal. */
const matrix = {
  "dashboard:read": ["admin", "reviewer", "viewer"],
  "documents:read": ["admin", "reviewer", "viewer"],
  "documents:original": ["admin", "reviewer"],
  "documents:upload": ["admin", "reviewer"],
  "documents:review": ["admin", "reviewer"],
  "documents:approve": ["admin", "reviewer"],
  "documents:publish": ["admin"],
  "documents:delete": ["admin"],
  "dictionary:read": ["admin", "reviewer"],
  "dictionary:write": ["admin"],
  "playground:use": ["admin", "reviewer", "viewer"],
  "playground:rate": ["admin", "reviewer"],
  "regression:run": ["admin", "reviewer"],
  "audit:read": ["admin"],
  "maintenance:run": ["admin"],
  "users:manage": ["admin"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof matrix;

export const can = (role: Role, permission: Permission): boolean =>
  (matrix[permission] as readonly Role[]).includes(role);

export const permissionsFor = (role: Role): Permission[] =>
  (Object.keys(matrix) as Permission[]).filter((p) => can(role, p));
