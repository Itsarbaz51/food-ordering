import ReadyOrdersBoard from "@/components/orders/ReadyOrdersBoard";

export default async function ReadyOrdersPage({ params }) {
  const { restaurantSlug } = await params;
  return <ReadyOrdersBoard restaurantSlug={restaurantSlug} />;
}
