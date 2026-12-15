import CheckoutForm from "@/components/cart/CheckoutForm";

export default async function RestaurantCheckoutPage({ params }) {
  const { restaurantSlug } = await params;

  return <CheckoutForm restaurantSlug={restaurantSlug} />;
}
