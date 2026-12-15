import CustomerMenu from "@/components/menu/CustomerMenu";

export default async function RestaurantMenuPage({ params }) {
  const { restaurantSlug } = await params;

  return <CustomerMenu restaurantSlug={restaurantSlug} />;
}
