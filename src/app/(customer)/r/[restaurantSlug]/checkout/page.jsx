import CheckoutForm from "@/components/cart/CheckoutForm";

export default async function RestaurantCheckoutPage({ params, searchParams }) {
  const { restaurantSlug } = await params;
  const query = await searchParams;

  return <CheckoutForm restaurantSlug={restaurantSlug} initialTableNumber={query?.table || ""} />;
}
