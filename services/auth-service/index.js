/**
 * AuthService — Independent Graftcode Microservice (Identity & Session Management).
 *
 * Notice there are NO Express routes, NO REST controllers, and NO manual DTO schemas.
 * Graftcode Gateway (`gg`) inspects the public static methods below and exposes them
 * automatically over Hypertube WebSockets and as strongly-typed `@graft/auth-service` clients.
 */

function encodeBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function hashSecret(password, salt) {
  const input = `${salt}:${password}:graftpulse-auth-v1`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const c = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, "0")}${h2.toString(16).padStart(8, "0")}`;
}

function randomToken(prefix) {
  const bytes = new Uint8Array(12);
  if (typeof globalThis !== "undefined" && globalThis.crypto && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${prefix}_${hex}`;
}

function createInitialState() {
  const users = [
    {
      id: "usr_admin_01",
      name: "Maya Lin",
      email: "maya@graftpulse.dev",
      role: "admin",
      tier: "Enterprise",
      salt: "salt_maya",
      passwordHash: hashSecret("graftpulse123", "salt_maya"),
      createdAt: "2026-12-01T09:00:00.000Z"
    },
    {
      id: "usr_cust_02",
      name: "Alex Rivera",
      email: "alex@graftpulse.dev",
      role: "customer",
      tier: "Pro",
      salt: "salt_alex",
      passwordHash: hashSecret("graftpulse123", "salt_alex"),
      createdAt: "2026-12-03T14:30:00.000Z"
    },
    {
      id: "usr_cust_03",
      name: "Priya Nair",
      email: "priya@graftpulse.dev",
      role: "customer",
      tier: "Starter",
      salt: "salt_priya",
      passwordHash: hashSecret("graftpulse123", "salt_priya"),
      createdAt: "2026-12-05T11:15:00.000Z"
    }
  ];

  const sessions = new Map();
  // Pre-seed a demo token for quick CLI / curl-free testing
  sessions.set("gp_demo_admin_token", {
    token: "gp_demo_admin_token",
    userId: "usr_admin_01",
    issuedAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
  });

  return { users, sessions };
}

let state = createInitialState();

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    tier: user.tier,
    createdAt: user.createdAt
  };
}

class AuthService {
  /**
   * Register a new user account and immediately issue a session token.
   */
  static async register(name, email, password, role = "customer") {
    const cleanName = String(name || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPassword = String(password || "");
    const assignedRole = role === "admin" ? "admin" : "customer";

    if (!cleanName || cleanName.length < 2) {
      throw new Error("Name must be at least 2 characters.");
    }
    if (!cleanEmail || !cleanEmail.includes("@")) {
      throw new Error("A valid email address is required.");
    }
    if (cleanPassword.length < 6) {
      throw new Error("Password must be at least 6 characters.");
    }

    const exists = state.users.some((u) => u.email === cleanEmail);
    if (exists) {
      throw new Error(`Account with email '${cleanEmail}' already exists.`);
    }

    const salt = randomToken("salt");
    const newUser = {
      id: randomToken("usr"),
      name: cleanName,
      email: cleanEmail,
      role: assignedRole,
      tier: assignedRole === "admin" ? "Enterprise" : "Pro",
      salt,
      passwordHash: hashSecret(cleanPassword, salt),
      createdAt: new Date().toISOString()
    };

    state.users.push(newUser);
    return AuthService.login(cleanEmail, cleanPassword);
  }

  /**
   * Authenticate credentials and return a signed GraftPulse session token + user profile.
   */
  static async login(email, password) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPassword = String(password || "");

    const user = state.users.find((u) => u.email === cleanEmail);
    if (!user) {
      throw new Error("Invalid email or password.");
    }

    const expectedHash = hashSecret(cleanPassword, user.salt);
    if (expectedHash !== user.passwordHash) {
      throw new Error("Invalid email or password.");
    }

    const payload = encodeBase64Url(
      JSON.stringify({ sub: user.id, role: user.role, iat: Date.now() })
    );
    const token = `gp_${payload}.${randomToken("sig")}`;
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    state.sessions.set(token, {
      token,
      userId: user.id,
      issuedAt: new Date().toISOString(),
      expiresAt
    });

    return {
      token,
      expiresAt,
      user: sanitizeUser(user)
    };
  }

  /**
   * Verify a session token (used both by FE-BE UI and BE-BE calls from OrdersService).
   */
  static async verifySession(token) {
    const cleanToken = String(token || "").replace(/^Bearer\s+/i, "").trim();
    if (!cleanToken) {
      return { valid: false, reason: "Missing session token.", user: null };
    }

    const session = state.sessions.get(cleanToken);
    if (!session) {
      return { valid: false, reason: "Session not found or expired.", user: null };
    }

    if (Date.parse(session.expiresAt) < Date.now()) {
      state.sessions.delete(cleanToken);
      return { valid: false, reason: "Session has expired.", user: null };
    }

    const user = state.users.find((u) => u.id === session.userId);
    if (!user) {
      return { valid: false, reason: "User account no longer exists.", user: null };
    }

    return {
      valid: true,
      expiresAt: session.expiresAt,
      user: sanitizeUser(user)
    };
  }

  /**
   * Fetch a single user profile by ID.
   */
  static async getUserById(userId) {
    const user = state.users.find((u) => u.id === userId);
    if (!user) {
      throw new Error(`User '${userId}' not found.`);
    }
    return sanitizeUser(user);
  }

  /**
   * List registered accounts (sanitized, without password hashes).
   */
  static async listUsers() {
    return state.users.map(sanitizeUser);
  }

  /**
   * Invalidate an active session token.
   */
  static async logout(token) {
    const cleanToken = String(token || "").replace(/^Bearer\s+/i, "").trim();
    const existed = state.sessions.delete(cleanToken);
    return { loggedOut: existed };
  }

  /**
   * Reset in-memory users and sessions back to seeded demo state (for tests).
   */
  static async resetForTests() {
    state = createInitialState();
    return { reset: true, userCount: state.users.length };
  }
}

module.exports = { AuthService };
