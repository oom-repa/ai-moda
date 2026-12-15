import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ShopTryOn } from "@/components/shop-try-on";
import { getProduct } from "@/lib/shop";

// Vložitelný prvek pro cizí web (iframe): jen tlačítko „Vyzkoušet na sobě“ a výsledek.
// Překryje hlavičku i tlačítko zpětné vazby z hlavního layoutu, ať v iframe zůstane jen samotné zkoušení.
export default async function WidgetPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const product = await getProduct((await params).id);
  if (!product) notFound();

  return (
    <div className="fixed inset-0 z-[100] overflow-auto bg-white p-3">
      <div className="mx-auto max-w-sm space-y-2">
        <ShopTryOn productId={product.id} external={Boolean(process.env.REPLICATE_API_TOKEN)} compact />
        <p className="text-center text-[11px] text-stone-400">Zkušebna – virtuální zkoušení</p>
      </div>
    </div>
  );
}
