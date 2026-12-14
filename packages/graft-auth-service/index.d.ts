export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: "admin" | "customer";
  tier: string;
  createdAt: string;
}

export interface AuthSessionResponse {
  token: string;
  expiresAt: string;
  user: UserProfile;
}

export interface VerifySessionResponse {
  valid: boolean;
  expiresAt?: string;
  reason?: string;
  user: UserProfile | null;
}

export interface GraftTraceEntry {
  id: string;
  timestamp: string;
  service: string;
  target: string;
  host: string;
  caller: string;
  correlationId: string | null;
  status: "ok" | "error";
  error?: string;
  durationMs: number;
}

export declare const GraftConfig: {
  host: string;
  Host: string;
  stateless: boolean;
  Stateless: boolean;
  setHost(value: string): void;
  setHeaders(headers: Record<string, string>): void;
  getHeaders(): Record<string, string>;
  invokeWithHeaders<T>(headers: Record<string, string>, fn: () => Promise<T>): Promise<T>;
  onTrace(listener: (entry: GraftTraceEntry) => void): () => void;
};

export declare class AuthService {
  static register(
    name: string,
    email: string,
    password: string,
    role?: "admin" | "customer"
  ): Promise<AuthSessionResponse>;
  static login(email: string, password: string): Promise<AuthSessionResponse>;
  static verifySession(token: string): Promise<VerifySessionResponse>;
  static getUserById(userId: string): Promise<UserProfile>;
  static listUsers(): Promise<UserProfile[]>;
  static logout(token: string): Promise<{ loggedOut: boolean }>;
  static resetForTests(): Promise<{ reset: boolean; userCount: number }>;
}
