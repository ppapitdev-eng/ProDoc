
export enum UserRole {
  Admin = 'admin',
  User = 'user',
}

export interface User {
  id: string;
  username: string;
  role: UserRole;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  createdAt: string;
}

export interface Document {
  id: string;
  projectId: string;
  name: string;
  type: string;
  size: number;
  uploadedAt: string;
  fileDataUrl: string;
}
