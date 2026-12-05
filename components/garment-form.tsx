"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { addGarment } from "@/app/actions";
import { CATEGORIES } from "@/lib/fashion";
import { uploadImage } from "@/lib/upload-client";

export function GarmentForm() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(form: FormData) {
    if (!file) return setError("Vyberte fotku oblečení");
    setPending(true);
    setError("");
    try {
      await addGarment(await uploadImage(file, "garments"), form);
      setFile(null);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    setPending(false);
  }

  return (
    <form action={submit} className="card grid gap-3 sm:grid-cols-2">
      <label className="sm:col-span-2">
        <span className="label">Fotka (produktová z e-shopu nebo vlastní)</span>
        <input type="file" accept="image/*" data-testid="garment-file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </label>
      <label>
        <span className="label">Název</span>
        <input name="name" required placeholder="Lněné šaty" className="input" />
      </label>
      <label>
        <span className="label">Kategorie</span>
        <select name="category" className="input">
          {Object.entries(CATEGORIES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className="label">Poznámka</span>
        <input name="note" placeholder="velikost M, krémová" className="input" />
      </label>
      <label>
        <span className="label">Odkaz do e-shopu (nepovinné)</span>
        <input name="shop_url" type="url" placeholder="https://…" className="input" />
      </label>
      <div className="sm:col-span-2">
        <button disabled={pending} className="btn-primary">
          {pending ? "Ukládám…" : "Přidat do šatníku"}
        </button>
        {error && <span className="ml-3 text-red-700">{error}</span>}
      </div>
    </form>
  );
}
