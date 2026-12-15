import DataPage from "@/components/dashboard/shared/DataPage";

export default function CustomersPage() {
  return <DataPage eyebrow="Relationships" title="Customers" description="Customers who have placed an order at your restaurant." endpoint="/api/customers" searchKeys={["name", "phone", "email"]} columns={[
    { key: "name", label: "Customer" }, { key: "phone", label: "Mobile" }, { key: "totalOrders", label: "Orders" }, { key: "totalSpent", label: "Lifetime spend" }, { key: "updatedAt", label: "Last order" },
  ]} />;
}
