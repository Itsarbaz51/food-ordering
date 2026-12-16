import CustomerMenu from "@/components/menu/CustomerMenu";

export const instant = false;

export default async function RestaurantMenuPage({ params, searchParams }) {
  const { restaurantSlug } = await params;
  const query = await searchParams;

  return <CustomerMenu restaurantSlug={restaurantSlug} initialTableNumber={query?.table || ""} initialQrToken={query?.qr || ""} />;
}
