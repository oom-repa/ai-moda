import { bodyArea } from "../fashion.ts";
import type { TryOnProvider, TryOnState } from "./provider.ts";

// Replicate API (https://replicate.com/docs/reference/http). Model z env TRYON_MODEL_ID:
// „owner/name:version“ (komunitní modely, např. cuuupid/idm-vton) nebo „owner/name“ (oficiální modely).
// Vstupy odpovídají IDM-VTON; jiný model = upravit `input` níže.

const API = "https://api.replicate.com/v1";

type Prediction = { id: string; status: string; output?: unknown; error?: string | null };

async function call(path: string, init?: RequestInit): Promise<Prediction> {
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${process.env.REPLICATE_API_TOKEN}`, "Content-Type": "application/json" },
  });
  const body = await response.json();
  if (!response.ok) throw new Error(`Replicate ${response.status}: ${body.detail ?? JSON.stringify(body)}`);
  return body;
}

/** Stav predikce z Replicate (z dotazu i z webhooku) → stav jobu. */
export function predictionState(prediction: Prediction): TryOnState {
  switch (prediction.status) {
    case "starting":
      return { status: "queued" };
    case "processing":
      return { status: "processing" };
    case "succeeded": {
      const output = Array.isArray(prediction.output) ? prediction.output[0] : prediction.output;
      if (typeof output !== "string") return { status: "failed", error: "Model nevrátil obrázek" };
      return { status: "done", image: { url: output } };
    }
    default:
      return { status: "failed", error: prediction.error || `Generování skončilo stavem ${prediction.status}` };
  }
}

export const replicateProvider: TryOnProvider = {
  name: "replicate",
  expectedMs: 45_000,

  async start(request) {
    const model = process.env.TRYON_MODEL_ID || "cuuupid/idm-vton";
    const [name, version] = model.split(":");
    const body = {
      ...(version ? { version } : {}),
      input: {
        human_img: request.personImageUrl,
        garm_img: request.garmentImageUrl,
        garment_des: request.description,
        category: bodyArea(request.category),
        crop: true,
      },
      webhook: request.webhookUrl,
      webhook_events_filter: ["completed"],
    };
    const path = version ? "/predictions" : `/models/${name}/predictions`;
    const prediction = await call(path, { method: "POST", body: JSON.stringify(body) });
    return prediction.id;
  },

  async check(externalId) {
    return predictionState(await call(`/predictions/${externalId}`));
  },
};
