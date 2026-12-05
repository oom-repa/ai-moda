import { DeleteAccountButton } from "@/components/delete-account-button";
import { PrivacyNote } from "@/components/privacy-note";
import { requireUser } from "@/lib/auth";
import { usage } from "@/lib/jobs";

export default async function AccountPage() {
  const user = await requireUser();
  const { used, limit } = await usage(user.id);

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-4xl">Můj účet</h1>
      <p>
        {user.name} · {user.email}
      </p>
      <p>
        Generování tento měsíc: {used} / {limit}
      </p>
      <PrivacyNote />
      <section className="card space-y-3">
        <h2 className="text-xl">Smazání účtu</h2>
        <p className="text-stone-600">Smaže všechny vaše fotky, šatník, výsledky i samotný účet. Nejde vrátit.</p>
        <DeleteAccountButton />
      </section>
    </div>
  );
}
