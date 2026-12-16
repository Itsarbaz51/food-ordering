
import { Suspense } from "react";
import CheckoutForm from "@/components/cart/CheckoutForm";

export const instant = false;

function CheckoutLoading() {
  return <div className="p-6 text-center">Loading checkout...</div>;
}

async function CheckoutContent({ params, searchParams }) {
  const [{ restaurantSlug }, query] = await Promise.all([
    params,
    searchParams,
  ]);

  return (
    <CheckoutForm
      restaurantSlug={restaurantSlug}
      initialTableNumber={query?.table || ""}
      initialQrToken={query?.qr || ""}
    />
  );
}

export default function RestaurantCheckoutPage(props) {
  return (
    <Suspense fallback={<CheckoutLoading />}>
      <CheckoutContent {...props} />
    </Suspense>
  );
}
