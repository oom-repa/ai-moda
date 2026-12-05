import { asc, eq } from "drizzle-orm";
import { deletePersonPhoto, setActivePhoto } from "@/app/actions";
import { PersonUpload } from "@/components/person-upload";
import { PhotoGuide } from "@/components/photo-guide";
import { PrivacyNote } from "@/components/privacy-note";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { MAX_PERSON_PHOTOS } from "@/lib/fashion";
import { personPhotos } from "@/lib/schema";
import { downloadUrl } from "@/lib/storage";

export default async function PersonPage() {
  const user = await requireUser();
  const photos = await db().select().from(personPhotos).where(eq(personPhotos.userId, user.id)).orderBy(asc(personPhotos.createdAt));
  const urls = await Promise.all(photos.map((p) => downloadUrl(p.storagePath)));

  return (
    <div className="space-y-6">
      <h1 className="text-4xl">Moje postava</h1>
      <PhotoGuide />
      <PrivacyNote />
      <div className="flex items-center gap-4">
        {photos.length < MAX_PERSON_PHOTOS ? (
          <PersonUpload />
        ) : (
          <p className="text-stone-600">Máte maximum {MAX_PERSON_PHOTOS} fotek. Pro novou nejdřív některou smažte.</p>
        )}
        <span className="text-sm text-stone-500">
          {photos.length}/{MAX_PERSON_PHOTOS} fotek
        </span>
      </div>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {photos.map((photo, i) => (
          <li key={photo.id} className="space-y-2">
            <div className="relative">
              <img src={urls[i]} alt="Fotka postavy" className={`photo ${photo.active ? "ring-4 ring-accent" : ""}`} />
              {photo.active && <span className="absolute left-3 top-3 rounded-full bg-accent px-3 py-0.5 text-xs text-white">Aktivní</span>}
            </div>
            <div className="flex flex-wrap gap-2">
              {!photo.active && (
                <form action={setActivePhoto.bind(null, photo.id)}>
                  <button className="btn">Nastavit jako aktivní</button>
                </form>
              )}
              <form action={deletePersonPhoto.bind(null, photo.id)}>
                <button className="btn text-red-700">Smazat</button>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
