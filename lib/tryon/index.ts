import { mockProvider } from "./mock.ts";
import type { TryOnProvider } from "./provider.ts";
import { replicateProvider } from "./replicate.ts";

const providers: Record<string, TryOnProvider> = { mock: mockProvider, replicate: replicateProvider };

/** Provider pro nové joby: Replicate, je-li nastaven token, jinak mock. */
export function activeProvider() {
  return process.env.REPLICATE_API_TOKEN ? replicateProvider : mockProvider;
}

/** Provider, kterým byl job založen (rozhoduje o kontrole stavu i po změně env). */
export function providerFor(name: string) {
  return providers[name] ?? mockProvider;
}
