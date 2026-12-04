import type { Services } from '../contracts';
import { createApiFavoritesService, createApiOfferService } from './account';
import { createApiAuthService } from './auth';
import { createApiCatalogService, createApiFoodService, createApiRestaurantService } from './catalog';
import { createApiContext, type ApiContext } from './context';
import { createApiLocationService } from './location';
import { createApiOrderService } from './orders';

/** Every service over the SwadNow API, sharing one context (location, caches, client). */
export function createApiServices(ctx: ApiContext = createApiContext()): Services {
  const offers = createApiOfferService(ctx);
  return {
    auth: createApiAuthService({ ctx }),
    catalog: createApiCatalogService(ctx, { offers }),
    restaurants: createApiRestaurantService(ctx),
    foods: createApiFoodService(ctx),
    location: createApiLocationService(ctx),
    orders: createApiOrderService(ctx),
    favorites: createApiFavoritesService(ctx),
    offers,
  };
}
