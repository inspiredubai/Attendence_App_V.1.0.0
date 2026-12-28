export interface HrUserPermission {
  [key: string]: unknown;
}

export interface WorkPositionNavigation {
  [key: string]: unknown;
}

export interface HrUser {
  userId: number | string | null;
  userName: string | null;
  passwd: string | null;
  mode: string | number | null;
  companyId: number | string | null;
  loginCount: number | null;
  workPosition: number | string | null;
  createUser: string | null;
  createDateTime: string | null;
  lastUpdateUser: string | null;
  lastUpdateDateTime: string | null;
  currentlyLogin: boolean | null;
  workgroupID: number | string | null;
  staffName: string | null;
  passportNo: string | null;
  designation: string | null;
  isActive: boolean | null;
  staff_id: number | string | null;
  superVisorId: number | string | null;
  faceImage: string | null;
  workPositionNavigation: WorkPositionNavigation | null;
  hrUserPermission: HrUserPermission[] | HrUserPermission | null;
  faceImageData?: unknown;
  [key: string]: unknown;
}

export interface LoginResponse {
  result: HrUser | null;
  valid: boolean;
  error: boolean;
  message: string | null;
  token: string | null;
  exception: unknown | null;
  [key: string]: unknown;
}

export interface LoginRequest {
  Username: string;
  Password: string;
  companyId: number;
  Rememberme: boolean;
  [key: string]: unknown;
}
