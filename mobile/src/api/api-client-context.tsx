import { createContext, type ReactNode, useContext } from 'react';
import { type ApiClient, createApiClient } from './api-client';

const DEFAULT_API_URL = 'http://localhost:3000';

/** Expo inlines EXPO_PUBLIC_ variables at build time, so it must be read with this exact name. */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL as string | undefined) ?? DEFAULT_API_URL;

const ApiClientContext = createContext<ApiClient>(createApiClient(API_URL));

export function ApiClientProvider({
  client,
  children,
}: Readonly<{ client: ApiClient; children: ReactNode }>) {
  return <ApiClientContext value={client}>{children}</ApiClientContext>;
}

export function useApiClient(): ApiClient {
  return useContext(ApiClientContext);
}
