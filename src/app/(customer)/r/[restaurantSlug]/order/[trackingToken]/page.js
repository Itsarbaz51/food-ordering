import OrderTracking from "@/components/orders/OrderTracking";

export const instant = false;

export default async function PublicOrderTrackingPage({ params }) {
  const { restaurantSlug, trackingToken } = await params;

  return (
    <OrderTracking
      restaurantSlug={restaurantSlug}
      trackingToken={trackingToken}
    />
  );
}
