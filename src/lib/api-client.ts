import { getFirebaseAuth } from "./firebase/config";

/**
 * Get the current user's ID token for API calls
 */
export async function getAuthToken(): Promise<string | null> {
  const auth = getFirebaseAuth();
  const user = auth?.currentUser;

  if (!user) {
    return null;
  }

  try {
    return await user.getIdToken();
  } catch (error) {
    console.error("Failed to get auth token:", error);
    return null;
  }
}

/**
 * Make an authenticated API call
 */
export async function apiCall<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getAuthToken();

  if (!token) {
    throw new Error("Not authenticated");
  }

  const response = await fetch(endpoint, {
    ...options,
    headers: {
      ...options.headers,
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Request failed" }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

/**
 * API endpoints - uses Cloud Functions in production
 */
export const API_ENDPOINTS = {
  // Check if we're in production (Firebase Hosting)
  isProduction: typeof window !== "undefined" && !window.location.hostname.includes("localhost"),

  // Get the base URL for API calls
  getBaseUrl(): string {
    if (this.isProduction) {
      // Firebase Functions URL
      const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
      return `https://us-central1-${projectId}.cloudfunctions.net`;
    }
    // Local development - use Next.js API routes
    return "";
  },

  // Endpoint paths
  config: {
    get: () => `${API_ENDPOINTS.getBaseUrl()}/getConfig`,
    save: () => `${API_ENDPOINTS.getBaseUrl()}/saveConfig`,
  },
  chat: () => `${API_ENDPOINTS.getBaseUrl()}/chat`,
  testKey: () => `${API_ENDPOINTS.getBaseUrl()}/testKey`,
  memory: {
    clear: () => `${API_ENDPOINTS.getBaseUrl()}/clearMemory`,
  },
  auth: {
    google: (service: string, scopes: string) => {
      const base = API_ENDPOINTS.getBaseUrl();
      return `${base}/googleAuth?service=${service}&scopes=${encodeURIComponent(scopes)}`;
    },
  },
};
