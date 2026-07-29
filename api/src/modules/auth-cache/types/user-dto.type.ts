export interface UserDTO {
  id: string;
  email: string;
  name: string;
  role: string;
  roleId: string;
  isActive: boolean;
  avatarStorageKey?: string | null;
  createdAt: Date;
  updatedAt: Date;
}
