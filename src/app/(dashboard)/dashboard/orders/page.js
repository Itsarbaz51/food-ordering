import DataPage from "@/components/dashboard/shared/DataPage";

export default function OrdersPage() {
  return <DataPage eyebrow="Order history" title="All orders" description="Search past orders and check their payment and preparation status." endpoint="/api/orders?status=all" searchKeys={["orderNumber", "customerName", "customerPhone"]} columns={[
    { key: "orderNumber", label: "Order" }, { key: "customerName", label: "Customer" }, { key: "orderStatus", label: "Preparation" }, { key: "paymentStatus", label: "Payment" }, { key: "totalAmount", label: "Total" }, { key: "createdAt", label: "Placed" },
  ]} />;
}
