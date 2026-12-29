export interface BusinessAppDef {
  id: string;
  name: string;
  category: string;
  desc: string;
  url: string;
  staffPresets: string[];
}

export const BUSINESS_CATALOG: BusinessAppDef[] = [
  { id: "eazidine", name: "EaziDine", category: "Restaurant & Cafe", desc: "QR menu, table orders & kitchen tickets", url: "http://localhost:3003", staffPresets: ["Manager", "Cashier", "Waiter", "Kitchen Chef"] },
  { id: "eaziorder", name: "EaziOrder", category: "Quick-Service Food", desc: "Custom plate, burger & ice cream ordering", url: "http://localhost:3013", staffPresets: ["Manager", "Counter Staff", "Kitchen", "Packer"] },
  { id: "eazistore", name: "EaziStore", category: "Retail & E-Commerce", desc: "Online catalog, COD token & packing proof", url: "http://localhost:3004", staffPresets: ["Manager", "Packer", "Inventory Clerk", "Dispatcher"] },
  { id: "eazibill", name: "EaziBill", category: "Local Shop POS", desc: "Offline billing, stock & customer khata", url: "http://localhost:3002", staffPresets: ["Manager", "Cashier", "Accountant", "Helper"] },
  { id: "eazitailor", name: "EaziTailor", category: "Boutique & Tailoring", desc: "Client measurements, trials & karigar board", url: "http://localhost:3008", staffPresets: ["Manager", "Master Tailor", "Karigar", "Reception"] },
  { id: "eazibook", name: "EaziBook", category: "Salon, Spa & Clinic", desc: "Appointments, walk-in queue & specialists", url: "http://localhost:3009", staffPresets: ["Manager", "Senior Stylist", "Therapist", "Receptionist"] },
  { id: "eazirepair", name: "EaziRepair", category: "Electronics & Service", desc: "Digital job sheets, QR tickets & warranty", url: "http://localhost:3010", staffPresets: ["Manager", "Lead Technician", "Bench Tech", "Front Desk"] },
  { id: "eazilaundry", name: "EaziLaundry", category: "Laundry & Dry Clean", desc: "Garment tags, rack tracker & pickups", url: "http://localhost:3011", staffPresets: ["Manager", "Washer", "Ironing Staff", "Delivery Rider"] },
  { id: "eaziprints", name: "EaziPrints", category: "Print & Copy Shop", desc: "Auto-print studio, layouts & billing", url: "http://localhost:3000", staffPresets: ["Manager", "Print Operator", "Designer", "Cashier"] },
  { id: "eaziloyalty", name: "EaziLoyalty", category: "Rewards & CRM", desc: "Digital stamp cards, Wi-Fi hub & feedback", url: "http://localhost:3007", staffPresets: ["Manager", "Counter Staff", "Host"] },
  { id: "eaziattend", name: "EaziAttend", category: "Staff Attendance", desc: "QR check-in, leave & auto salary payroll", url: "http://localhost:3001", staffPresets: ["Manager", "HR Admin", "Employee"] },
  { id: "eaziqr", name: "EaziQR", category: "Dynamic QR Hub", desc: "Shop links, digital cards & QR stands", url: "http://localhost:3005", staffPresets: ["Manager", "Editor", "Staff"] },
  { id: "eaziqa", name: "EaziQA", category: "Print Pre-Flight QA", desc: "Offline English & Malayalam design checker", url: "http://localhost:3012", staffPresets: ["Manager", "Proofreader", "Designer"] },
];

export const COUNTRIES = [
  { iso: "IN", dial: "+91", label: "India (+91)" },
  { iso: "AE", dial: "+971", label: "UAE (+971)" },
  { iso: "SA", dial: "+966", label: "Saudi Arabia (+966)" },
  { iso: "US", dial: "+1", label: "United States (+1)" },
  { iso: "GB", dial: "+44", label: "United Kingdom (+44)" },
  { iso: "SG", dial: "+65", label: "Singapore (+65)" },
  { iso: "MY", dial: "+60", label: "Malaysia (+60)" },
  { iso: "AU", dial: "+61", label: "Australia (+61)" },
  { iso: "QA", dial: "+974", label: "Qatar (+974)" },
  { iso: "KW", dial: "+965", label: "Kuwait (+965)" },
];

export function getAppById(id: string) {
  return BUSINESS_CATALOG.find((a) => a.id === id) || BUSINESS_CATALOG[0];
}
