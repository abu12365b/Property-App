import { protectedPage } from "@/lib/access";
export const getServerSideProps = protectedPage;
import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import Select, { SingleValue } from "react-select";

interface PropertyOption {
  value: number;
  label: string;
}

// Status options for tenant management
const TENANT_STATUSES = {
  active: "Active",
  moved_out: "Moved Out",
  inactive: "Inactive", 
  evicted: "Evicted",
  pending: "Pending"
} as const;

const AddTenantPage = () => {
  const router = useRouter();

  const [properties, setProperties] = useState<PropertyOption[]>([]); // Explicitly define the type
  const [formData, setFormData] = useState({
    property_id: (Number(router.query.property) || "") as number | "", // Allow property_id to be a number or an empty string
    unit_number: typeof router.query.unit === "string" ? router.query.unit : "",
    name: "",
    email: "",
    phone: "",
    monthly_rent: "",
    lease_start: "",
    lease_end: "",
    status: "",
  });

  // Fetch the list of properties when the component mounts
  useEffect(() => {
    const fetchProperties = async () => {
      const response = await fetch("/api/properties"); // API to fetch all properties
      const data = await response.json();
      setProperties(
        data.map((property: { id: number; name: string }) => ({
          value: property.id,
          label: property.name,
        }))
      );
    };

    fetchProperties();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handlePropertyChange = (newValue: SingleValue<PropertyOption>) => {
    if (newValue) {
      setFormData({ ...formData, property_id: newValue.value }); // Set property_id if a value is selected
    } else {
      setFormData({ ...formData, property_id: "" }); // Reset property_id if no value is selected
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const payload = {
      ...formData,
      property_id: Number(formData.property_id),
      monthly_rent: Number(formData.monthly_rent),
    };

    const response = await fetch("/api/tenants", {
      method: "POST",
      headers: {
        "X-Portfolio-Request": "1",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      router.push("/tenants");
    } else {
      window.alert("Could not add tenant. Check the details and try again.");
    }
  };

  const handleCancel = () => {
    router.back();
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="bg-white p-8 rounded-lg shadow-lg w-full max-w-2xl">
        <h1 className="text-2xl font-bold mb-6">Add Tenant</h1>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Select
            instanceId="tenant-property"
            aria-label="Property"
            required
            value={properties.find(option => option.value === formData.property_id) ?? null}
            options={properties}
            onChange={handlePropertyChange} // Updated handler
            placeholder="Select Property"
            className="border p-2 rounded"
          />
          <input
            type="text"
            name="unit_number"
            value={formData.unit_number}
            onChange={handleChange}
            placeholder="Unit Number"
            className="border p-2 rounded"
            required
          />
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="Tenant Name"
            className="border p-2 rounded"
            required
          />
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="Email"
            className="border p-2 rounded"
          />
          <input
            type="text"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            placeholder="Phone"
            className="border p-2 rounded"
          />
          <input
            type="number"
            name="monthly_rent"
            value={formData.monthly_rent}
            onChange={handleChange}
            placeholder="Monthly Rent"
            className="border p-2 rounded"
            required
          />
          <input
            type="date"
            name="lease_start"
            value={formData.lease_start}
            onChange={handleChange}
            placeholder="Lease Start"
            className="border p-2 rounded"
            required
          />
          <input
            type="date"
            name="lease_end"
            value={formData.lease_end}
            onChange={handleChange}
            placeholder="Lease End"
            className="border p-2 rounded"
          />
          <select
            name="status"
            value={formData.status}
            onChange={handleChange}
            className="border p-2 rounded bg-white"
            required
          >
            <option value="">Select Status</option>
            {Object.entries(TENANT_STATUSES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <div className="flex gap-4">
            <button
              type="submit"
              className="bg-blue-500 text-white py-2 px-4 rounded hover:bg-blue-600 transition"
            >
              Add Tenant
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className="bg-gray-300 text-gray-700 py-2 px-4 rounded hover:bg-gray-400 transition"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddTenantPage;