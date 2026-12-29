export interface BusinessAppDef {
  id: string;
  name: string;
  category: string;
  desc: string;
  url: string;
  staffPresets: string[];
}

export const BUSINESS_CATALOG: BusinessAppDef[] = [
  { id: "eazidine", name: "EaziDine", category: "Restaurant & Cafe", desc: "QR menu, table orders & kitchen tickets", url: process.env.NEXT_PUBLIC_EAZIDINE_URL || "https://dine.eazibusiness.com", staffPresets: ["Manager", "Cashier", "Waiter", "Kitchen Chef"] },
  { id: "eaziorder", name: "EaziOrder", category: "Quick-Service Food", desc: "Custom plate, burger & ice cream ordering", url: process.env.NEXT_PUBLIC_EAZIORDER_URL || "https://order.eazibusiness.com", staffPresets: ["Manager", "Counter Staff", "Kitchen", "Packer"] },
  { id: "eazistore", name: "EaziStore", category: "Retail & E-Commerce", desc: "Online catalog, COD token & packing proof", url: process.env.NEXT_PUBLIC_EAZISTORE_URL || "https://store.eazibusiness.com", staffPresets: ["Manager", "Packer", "Inventory Clerk", "Dispatcher"] },
  { id: "eazibill", name: "EaziBill", category: "Local Shop POS", desc: "Offline billing, stock & customer khata", url: process.env.NEXT_PUBLIC_EAZIBILL_URL || "https://bill.eazibusiness.com", staffPresets: ["Manager", "Cashier", "Accountant", "Helper"] },
  { id: "eazitailor", name: "EaziTailor", category: "Boutique & Tailoring", desc: "Client measurements, trials & karigar board", url: process.env.NEXT_PUBLIC_EAZITAILOR_URL || "https://tailor.eazibusiness.com", staffPresets: ["Manager", "Master Tailor", "Karigar", "Reception"] },
  { id: "eazibook", name: "EaziBook", category: "Salon, Spa & Clinic", desc: "Appointments, walk-in queue & specialists", url: process.env.NEXT_PUBLIC_EAZIBOOK_URL || "https://book.eazibusiness.com", staffPresets: ["Manager", "Senior Stylist", "Therapist", "Receptionist"] },
  { id: "eazirepair", name: "EaziRepair", category: "Electronics & Service", desc: "Digital job sheets, QR tickets & warranty", url: process.env.NEXT_PUBLIC_EAZIREPAIR_URL || "https://repair.eazibusiness.com", staffPresets: ["Manager", "Lead Technician", "Bench Tech", "Front Desk"] },
  { id: "eazilaundry", name: "EaziLaundry", category: "Laundry & Dry Clean", desc: "Garment tags, rack tracker & pickups", url: process.env.NEXT_PUBLIC_EAZILAUNDRY_URL || "https://laundry.eazibusiness.com", staffPresets: ["Manager", "Washer", "Ironing Staff", "Delivery Rider"] },
  { id: "eaziprints", name: "EaziPrints", category: "Print & Copy Shop", desc: "Auto-print studio, layouts & billing", url: process.env.NEXT_PUBLIC_EAZIPRINTS_URL || "https://prints.eazibusiness.com", staffPresets: ["Manager", "Print Operator", "Designer", "Cashier"] },
  { id: "eaziloyalty", name: "EaziLoyalty", category: "Rewards & CRM", desc: "Digital stamp cards, Wi-Fi hub & feedback", url: process.env.NEXT_PUBLIC_EAZILOYALTY_URL || "https://loyalty.eazibusiness.com", staffPresets: ["Manager", "Counter Staff", "Host"] },
  { id: "eaziattend", name: "EaziAttend", category: "Staff Attendance", desc: "QR check-in, leave & auto salary payroll", url: process.env.NEXT_PUBLIC_EAZIATTEND_URL || "https://attend.eazibusiness.com", staffPresets: ["Manager", "HR Admin", "Employee"] },
  { id: "eaziqr", name: "EaziQR", category: "Dynamic QR Hub", desc: "Shop links, digital cards & QR stands", url: process.env.NEXT_PUBLIC_EAZIQR_URL || "https://qr.eazibusiness.com", staffPresets: ["Manager", "Editor", "Staff"] },
  { id: "eaziqa", name: "EaziQA", category: "Print Pre-Flight QA", desc: "Offline English & Malayalam design checker", url: process.env.NEXT_PUBLIC_EAZIQA_URL || "https://qa.eazibusiness.com", staffPresets: ["Manager", "Proofreader", "Designer"] },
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
