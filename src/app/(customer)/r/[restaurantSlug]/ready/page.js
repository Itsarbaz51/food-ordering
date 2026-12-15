import ReadyOrdersBoard from "@/components/orders/ReadyOrdersBoard";

export const instant = false;

export default async function ReadyOrdersPage({ params }) {
  const { restaurantSlug } = await params;
  return <ReadyOrdersBoard restaurantSlug={restaurantSlug} />;
}
