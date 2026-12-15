import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ShopTryOn } from "@/components/shop-try-on";
import { CATEGORIES, type Category } from "@/lib/fashion";
import { getProduct, SHOP_NAME } from "@/lib/shop";
import { downloadUrl } from "@/lib/storage";

// Produktová stránka ukázkového e-shopu se zkoušením „Vyzkoušet na sobě“ (bez registrace).
export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const product = await getProduct((await params).id);
  if (!product) notFound();
  const imageUrl = await downloadUrl(product.storagePath);

  return (
    <div className="space-y-6">
      <Link href="/obchod" className="text-sm underline">
        ← {SHOP_NAME}
      </Link>
      <div className="grid gap-8 md:grid-cols-2">
        <img src={imageUrl} alt={product.name} className="photo object-contain p-6" />
        <div className="space-y-4">
          <p className="text-xs uppercase tracking-[0.3em] text-stone-500">
            {SHOP_NAME} · {CATEGORIES[product.category as Category]}
          </p>
          <h1 className="text-4xl">{product.name}</h1>
          {product.note && <p className="text-stone-700">{product.note}</p>}
          <ShopTryOn productId={product.id} external={Boolean(process.env.REPLICATE_API_TOKEN)} />
        </div>
      </div>
    </div>
  );
}
