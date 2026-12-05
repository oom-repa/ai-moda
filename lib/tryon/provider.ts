// Adaptér generování. Appka zná jen tohle rozhraní; konkrétní služba se vybírá podle env.
// Fáze 2 (účesy, make-up) přidá další `TryOnType` a provider se podle něj rozhodne, jaký model zavolat.

export type TryOnType = "garment";

export interface TryOnRequest {
  type: TryOnType;
  personImageUrl: string; // presigned URL (čitelné z internetu jen pár minut)
  garmentImageUrl: string;
  category: string; // CATEGORIES z lib/fashion.ts
  description: string;
  webhookUrl: string; // kam má služba ohlásit dokončení
}

export type TryOnState =
  | { status: "queued" | "processing" }
  | { status: "done"; image: { url: string } | { data: Buffer; contentType: string } }
  | { status: "failed"; error: string };

export interface TryOnProvider {
  name: string;
  /** Typická délka generování – pro odhad času v UI. */
  expectedMs: number;
  /** Založí job u služby, vrátí jeho externí id. Nečeká na výsledek. */
  start(request: TryOnRequest): Promise<string>;
  /** Zjistí aktuální stav jobu (volá se při dotazu klienta, pokud webhook ještě nepřišel). */
  check(externalId: string, request: TryOnRequest, startedAt: Date): Promise<TryOnState>;
}
