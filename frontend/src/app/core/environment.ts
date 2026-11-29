declare global {
  interface Window {
    __QUICKBITE_CONFIG__?: {
      apiBaseUrl?: string;
    };
  }
}

const runtimeApiBaseUrl = typeof window === 'undefined'
  ? undefined
  : window.__QUICKBITE_CONFIG__?.apiBaseUrl;

export const environment = {
  apiBaseUrl: runtimeApiBaseUrl || 'http://localhost:8080/api/v1'
} as const;
