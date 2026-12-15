import { bodyArea } from "../fashion.ts";
import type { TryOnProvider } from "./provider.ts";

// Mock pro vývoj a demo bez API klíče: po pár sekundách „vygeneruje“ kompozit –
// fotku postavy s položeným oblečením a nápisem UKÁZKA (SVG s vloženými obrázky).

const QUEUED_MS = 2_000;
const DONE_MS = 8_000;

async function dataUri(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Obrázek se nepodařilo načíst (${response.status})`);
  const type = response.headers.get("content-type") ?? "image/jpeg";
  return `data:${type};base64,${Buffer.from(await response.arrayBuffer()).toString("base64")}`;
}

// Kam na postavu (viewBox 768×1024) položit oblečení podle oblasti těla.
const PLACEMENT = {
  upper_body: { y: 230, h: 390 },
  dresses: { y: 230, h: 640 },
  lower_body: { y: 500, h: 460 },
};

/** Složí fotku postavy a oblečení (data URI) do SVG s nápisem UKÁZKA. Používá ho i seed ukázkových výsledků. */
export function composeMock(person: string, garment: string, category: string) {
  const { y, h } = PLACEMENT[bodyArea(category)];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 768 1024" width="768" height="1024">
  <image href="${person}" width="768" height="1024" preserveAspectRatio="xMidYMid slice"/>
  <image href="${garment}" x="164" y="${y}" width="440" height="${h}" preserveAspectRatio="xMidYMid meet" opacity="0.88" style="mix-blend-mode:multiply"/>
  <rect x="0" y="964" width="768" height="60" fill="rgba(0,0,0,0.55)"/>
  <text x="384" y="1003" font-family="sans-serif" font-size="26" fill="#fff" text-anchor="middle">UKÁZKA – mock provider, ne skutečné AI</text>
</svg>`;
}

export const mockProvider: TryOnProvider = {
  name: "mock",
  expectedMs: DONE_MS,

  async start() {
    return `mock-${crypto.randomUUID()}`;
  },

  async check(_externalId, request, startedAt) {
    const elapsed = Date.now() - startedAt.getTime();
    if (elapsed < QUEUED_MS) return { status: "queued" };
    if (elapsed < DONE_MS) return { status: "processing" };

    const [person, garment] = await Promise.all([dataUri(request.personImageUrl), dataUri(request.garmentImageUrl)]);
    const svg = composeMock(person, garment, request.category);
    return { status: "done", image: { data: Buffer.from(svg), contentType: "image/svg+xml" } };
  },
};
