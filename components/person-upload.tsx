"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { addPersonPhoto } from "@/app/actions";
import { uploadImage } from "@/lib/upload-client";

export function PersonUpload() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File | undefined) {
    if (!file) return;
    setPending(true);
    setError("");
    try {
      await addPersonPhoto(await uploadImage(file, "person"));
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    setPending(false);
  }

  return (
    <div>
      <label className={`btn-primary cursor-pointer ${pending ? "opacity-50" : ""}`}>
        {pending ? "Nahrávám…" : "+ Nahrát fotku"}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          data-testid="person-file"
          disabled={pending}
          onChange={(e) => upload(e.target.files?.[0])}
        />
      </label>
      {error && <p className="mt-2 text-red-700">{error}</p>}
    </div>
  );
}
