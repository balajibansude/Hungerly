import { createServicesContext } from '@hungerly/app-core';

import { IS_MOCK_MODE } from '@/lib/api';

import { createApiServices } from './api';
import type { Services } from './contracts';
import { createMockServices } from './mock';

/**
 * Chooses the service implementations.
 *
 * - Mock mode (no `EXPO_PUBLIC_API_URL`, or `EXPO_PUBLIC_USE_MOCK=true`): every service is
 *   the prototype mock.
 * - Otherwise every service talks to the SwadNow API (`services/api/*`).
 */
export function createServices(mockMode: boolean = IS_MOCK_MODE): Services {
  return mockMode ? createMockServices() : createApiServices();
}

export const { ServicesProvider, useServices } = createServicesContext<Services>(() =>
  createServices(),
);
