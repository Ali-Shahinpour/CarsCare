export type User = {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: string;
  avatar_path?: string | null | undefined;
  created_at: string;
};

export type Session = {
  user: User;
};

export type Profile = User & {
  updated_at: string;
  city?: string | null;
  area?: string | null;
  lat?: number | string | null;
  lng?: number | string | null;
  marketing_sms?: number | boolean | null;
};

/** شهر و محل حدودی سکونت (برای اعلان هواشناسی و مراکز معاینه فنی نزدیک) */
export type LocationInput = {
  city: string | null;
  area?: string | null;
  lat?: number | null;
  lng?: number | null;
};

export type Vehicle = {
  id: string;
  user_id: string;
  brand: string;
  model: string;
  year: number | null;
  plate_number: string | null;
  current_mileage: number;
  purchase_date: string | null;
  created_at: string;
  updated_at: string;
};

export type MaintenanceRecord = {
  id: string;
  vehicle_id: string;
  user_id: string;
  service_type: string;
  title: string;
  description: string | null;
  service_date: string;
  mileage: number | null;
  cost: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type ReminderType = "date" | "mileage" | "both";

export type Reminder = {
  id: string;
  vehicle_id: string;
  user_id: string;
  title: string;
  description: string | null;
  reminder_type: ReminderType;
  target_date: string | null;
  target_mileage: number | null;
  completed: boolean;
  /** نام فایل پیوست (عکس بیمه‌نامه، کارت معاینه فنی، فاکتور یا PDF) */
  attachment_path?: string | null;
  created_at: string;
  updated_at: string;
};

export type VehicleInput = {
  brand: string;
  model: string;
  year: number | null;
  plate_number: string | null;
  current_mileage: number;
  purchase_date: string | null;
};

export type RecordInput = {
  vehicle_id: string;
  service_type: string;
  title: string;
  description: string | null;
  service_date: string;
  mileage: number | null;
  cost: number | null;
  notes: string | null;
};

export type ReminderInput = {
  vehicle_id: string;
  title: string;
  description: string | null;
  reminder_type: ReminderType;
  target_date: string | null;
  target_mileage: number | null;
};

export type ApiError = Error & {
  status?: number | undefined;
  code?: string | undefined;
};

type ApiResponse<T> = {
  success: boolean;
  data: T;
  error?: {
    code: string;
    message: string;
  };
};

export function isUpgradeRequired(error: unknown): boolean {
  return (error as ApiError | null)?.code === "upgrade_required";
}

function createApiError(message: string, status?: number, code?: string): ApiError {
  const error = new Error(message) as ApiError;
  error.status = status;
  error.code = code;
  return error;
}

function normalizeApiPath(path: string): string {
  let cleanPath = path.replace(/^\/+/, "");

  /*
   * جلوگیری از ریدایرکت 301 برای پوشه‌های فیزیکی در LiteSpeed.
   * مسیرهای دارای Query String بدون تغییر باقی می‌مانند.
   */
  if (!cleanPath.includes("?") && !cleanPath.endsWith("/")) {
    cleanPath += "/";
  }

  return cleanPath;
}

async function parseApiResponse<T>(response: Response): Promise<ApiResponse<T> | null> {
  try {
    return (await response.json()) as ApiResponse<T>;
  } catch {
    return null;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const cleanPath = normalizeApiPath(path);

  const response = await fetch(`/api/${cleanPath}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
  });

  const payload = await parseApiResponse<T>(response);

  if (!response.ok || !payload?.success) {
    const message =
      payload?.error?.message ??
      (response.status === 401
        ? "نشست شما منقضی شده است. لطفاً دوباره وارد شوید."
        : "خطایی در ارتباط با سرور رخ داد.");

    throw createApiError(message, response.status, payload?.error?.code);
  }

  return payload.data;
}

/*
 * درخواست مخصوص FormData.
 * در این تابع Content-Type نباید به‌صورت دستی تنظیم شود؛
 * مرورگر multipart boundary را به‌صورت خودکار اضافه می‌کند.
 */
export async function requestForm<T>(path: string, options: RequestInit = {}): Promise<T> {
  const cleanPath = normalizeApiPath(path);

  const response = await fetch(`/api/${cleanPath}`, {
    ...options,
    credentials: "include",
  });

  const payload = await parseApiResponse<T>(response);

  if (!response.ok || !payload?.success) {
    const message =
      payload?.error?.message ??
      (response.status === 401
        ? "نشست شما منقضی شده است. لطفاً دوباره وارد شوید."
        : "خطایی در ارتباط با سرور رخ داد.");

    throw createApiError(message, response.status, payload?.error?.code);
  }

  return payload.data;
}

// ---------------- Auth ----------------

export async function getCurrentUser(): Promise<User | null> {
  try {
    const result = await request<{ user: User }>("auth/me");
    return result.user;
  } catch (error) {
    if ((error as ApiError).status === 401) {
      return null;
    }

    throw error;
  }
}

export async function login(email: string, password: string): Promise<User> {
  const result = await request<{ user: User }>("auth/login", {
    method: "POST",
    body: JSON.stringify({
      email,
      password,
    }),
  });

  return result.user;
}

export async function register(input: {
  email: string;
  password: string;
  full_name: string;
  phone: string | null;
  plan_id?: string;
  months?: number;
} & Partial<LocationInput>): Promise<{
  user?: User;
  requires_verification?: boolean;
  order_id?: string | null;
}> {
  return request<{
    user?: User;
    requires_verification?: boolean;
    order_id?: string | null;
  }>("auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function logout(): Promise<void> {
  await request<void>("auth/logout", {
    method: "POST",
  });
}

export async function changePassword(password: string): Promise<void> {
  await request<void>("auth/change-password", {
    method: "POST",
    body: JSON.stringify({
      password,
    }),
  });
}

export async function requestPasswordReset(email: string): Promise<void> {
  await request<void>("auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({
      email,
    }),
  });
}

export async function resetPassword(token: string, password: string): Promise<void> {
  await request<void>("auth/reset-password", {
    method: "POST",
    body: JSON.stringify({
      token,
      password,
    }),
  });
}

// ---------------- Profile ----------------

export const profileKey = ["profile"] as const;

export async function fetchProfile(): Promise<Profile> {
  return request<Profile>("profile");
}

export async function updateProfile(
  input: {
    full_name: string | null;
    phone: string | null;
    marketing_sms?: boolean;
  } & Partial<LocationInput>,
): Promise<Profile> {
  return request<Profile>("profile", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function uploadAvatar(file: File): Promise<Profile> {
  const formData = new FormData();
  formData.append("avatar", file);

  return requestForm<Profile>("profile", {
    method: "POST",
    body: formData,
  });
}

export async function removeAvatar(): Promise<void> {
  await requestForm<void>("profile", {
    method: "DELETE",
  });
}

// ---------------- Location & places ----------------

export const citiesKey = ["cities"] as const;
export async function fetchCities(): Promise<string[]> {
  const res = await request<{ cities: string[] }>("places/cities");
  return res.cities;
}

export type NearbyPlace = {
  title: string;
  address: string;
  distance_km: number;
  map_url: string;
  route_url: string;
};
export type InspectionCenters = {
  has_location: boolean;
  city: string | null;
  area?: string | null;
  items: NearbyPlace[];
  source?: string;
  search_url: string | null;
};
export const inspectionCentersKey = ["inspection_centers"] as const;
export async function fetchInspectionCenters(): Promise<InspectionCenters> {
  return request<InspectionCenters>("places/inspection");
}

// ---------------- Shop & sellers ----------------

export type ShopCategories = Record<string, string>;
export type Shop = {
  id: string;
  shop_name: string;
  category: string;
  description: string | null;
  website_url: string | null;
  instagram: string | null;
  phone: string | null;
  city: string | null;
  product_count: number;
};
export type ShopProduct = {
  id: string;
  shop_id: string;
  shop_name: string | null;
  title: string;
  url: string;
  price: number | null;
  category: string;
  image_url: string | null;
  city: string | null;
};
export type ShopListing = { shops: Shop[]; products: ShopProduct[]; categories: ShopCategories };
export type SellerData = { shop: Shop | null; products: ShopProduct[]; categories: ShopCategories };
export type ShopInput = {
  shop_name: string;
  category: string;
  description?: string | null;
  website_url?: string | null;
  instagram?: string | null;
  phone?: string | null;
  city?: string | null;
};
export type ProductInput = { title: string; url: string; price?: string | number | null; category: string };

export const shopKey = ["shop"] as const;
export const sellerKey = ["seller"] as const;

export async function fetchShop(params: { q?: string; category?: string; city?: string } = {}): Promise<ShopListing> {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v && qs.set(k, v));
  const tail = qs.toString();
  return request<ShopListing>(`shop/${tail ? `?${tail}` : ""}`);
}
export async function fetchSeller(): Promise<SellerData> {
  return request<SellerData>("seller");
}
export async function saveShop(input: ShopInput): Promise<SellerData> {
  return request<SellerData>("seller", { method: "PUT", body: JSON.stringify(input) });
}
export async function deleteShop(): Promise<void> {
  await request<null>("seller", { method: "DELETE" });
}
export async function createProduct(input: ProductInput): Promise<ShopProduct> {
  return request<ShopProduct>("seller/products", { method: "POST", body: JSON.stringify(input) });
}
export async function updateProduct(id: string, input: Partial<ProductInput>): Promise<ShopProduct> {
  return request<ShopProduct>(`seller/products/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}
export async function deleteProduct(id: string): Promise<void> {
  await request<null>(`seller/products/${encodeURIComponent(id)}`, { method: "DELETE" });
}
export async function uploadProductImage(id: string, file: File): Promise<ShopProduct> {
  const formData = new FormData();
  formData.append("file", file);
  return requestForm<ShopProduct>(`seller/products/${encodeURIComponent(id)}/image`, {
    method: "POST",
    body: formData,
  });
}

// ---------------- Vehicles ----------------

export const vehiclesKey = ["vehicles"] as const;

export async function fetchVehicles(): Promise<Vehicle[]> {
  return request<Vehicle[]>("vehicles/");
}

export async function fetchVehicle(id: string): Promise<Vehicle> {
  return request<Vehicle>(`vehicles/${encodeURIComponent(id)}`);
}

export async function createVehicle(input: VehicleInput): Promise<Vehicle> {
  return request<Vehicle>("vehicles/", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateVehicle(id: string, input: Partial<VehicleInput>): Promise<Vehicle> {
  return request<Vehicle>(`vehicles/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function deleteVehicle(id: string): Promise<void> {
  await request<void>(`vehicles/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

// ---------------- Maintenance / Services ----------------

export const recordsKey = ["maintenance_records"] as const;

export async function fetchRecords(vehicleId?: string): Promise<MaintenanceRecord[]> {
  const query = vehicleId ? `?vehicle_id=${encodeURIComponent(vehicleId)}` : "";

  return request<MaintenanceRecord[]>(`services/${query}`);
}

export async function createRecord(input: RecordInput): Promise<MaintenanceRecord> {
  return request<MaintenanceRecord>("services/", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateRecord(
  id: string,
  input: Partial<RecordInput>,
): Promise<MaintenanceRecord> {
  return request<MaintenanceRecord>(`services/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function deleteRecord(id: string): Promise<void> {
  await request<void>(`services/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

// ---------------- Reminders ----------------

export const remindersKey = ["maintenance_reminders"] as const;

export async function fetchReminders(vehicleId?: string): Promise<Reminder[]> {
  const query = vehicleId ? `?vehicle_id=${encodeURIComponent(vehicleId)}` : "";

  return request<Reminder[]>(`reminders/${query}`);
}

export async function createReminder(input: ReminderInput): Promise<Reminder> {
  return request<Reminder>("reminders/", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateReminder(
  id: string,
  input: Partial<ReminderInput> & {
    completed?: boolean;
  },
): Promise<Reminder> {
  return request<Reminder>(`reminders/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function deleteReminder(id: string): Promise<void> {
  await request<void>(`reminders/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

/**
 * آپلود عکس/PDF مدرک (بیمه‌نامه، معاینه فنی، ...) برای یک یادآور.
 * با XMLHttpRequest تا درصد پیشرفت آپلود قابل نمایش باشد.
 */
export function uploadReminderAttachment(
  id: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<Reminder> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/${normalizeApiPath(`reminders/${encodeURIComponent(id)}/attachment`)}`);
    xhr.withCredentials = true;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onerror = () => reject(createApiError("ارتباط با سرور قطع شد. دوباره تلاش کنید."));
    xhr.onload = () => {
      let payload: ApiResponse<Reminder> | null = null;
      try {
        payload = JSON.parse(xhr.responseText) as ApiResponse<Reminder>;
      } catch {
        payload = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && payload?.success) resolve(payload.data);
      else
        reject(
          createApiError(
            payload?.error?.message ??
              (xhr.status === 413 ? "حجم فایل از حد مجاز سرور بیشتر است." : "آپلود فایل انجام نشد."),
            xhr.status,
            payload?.error?.code,
          ),
        );
    };
    xhr.send(formData);
  });
}

export async function deleteReminderAttachment(id: string): Promise<Reminder> {
  return requestForm<Reminder>(`reminders/${encodeURIComponent(id)}/attachment`, {
    method: "DELETE",
  });
}

/** آدرس امن نمایش فایل کاربر (آواتار یا مدرک) */
export function fileUrl(name: string | null | undefined): string | undefined {
  return name ? `/api/files/${encodeURIComponent(name)}` : undefined;
}

export function isPdfFile(name: string | null | undefined): boolean {
  return !!name && name.toLowerCase().endsWith(".pdf");
}

// ---------------- Service types ----------------

export const SERVICE_TYPES = [
  "تعویض روغن موتور",
  "تعویض فیلتر روغن",
  "تعویض فیلتر هوا",
  "تعویض فیلتر کابین",
  "تنظیم موتور",
  "ترمز و لنت",
  "لاستیک و بالانس",
  "باتری",
  "تسمه تایم",
  "گیربکس",
  "کولر و سیستم سرمایش",
  "بازدید دوره‌ای",
  "معاینه فنی",
  "بیمه شخص ثالث",
  "بیمه بدنه",
  "بدنه و رنگ",
  "سایر",
] as const;

export type ServiceType = (typeof SERVICE_TYPES)[number];

// ---------------- Reminder presets ----------------

export type ReminderPresetId = "third_party_insurance" | "body_insurance" | "technical_inspection";

export type ReminderPreset = {
  id: ReminderPresetId;
  title: string;
  description: string;
  reminder_type: ReminderType;
};

export const REMINDER_PRESETS: readonly ReminderPreset[] = [
  {
    id: "third_party_insurance",
    title: "تمدید بیمه شخص ثالث",
    description: "یادآوری تاریخ انقضا و تمدید بیمه شخص ثالث خودرو",
    reminder_type: "date",
  },
  {
    id: "body_insurance",
    title: "تمدید بیمه بدنه",
    description: "یادآوری تاریخ انقضا و تمدید بیمه بدنه خودرو",
    reminder_type: "date",
  },
  {
    id: "technical_inspection",
    title: "تمدید معاینه فنی",
    description: "یادآوری تاریخ انقضا و تمدید معاینه فنی خودرو",
    reminder_type: "date",
  },
] as const;

export function getReminderPreset(id: ReminderPresetId): ReminderPreset | undefined {
  return REMINDER_PRESETS.find((preset) => preset.id === id);
}

export function vehicleLabel(vehicle: Vehicle | undefined): string {
  if (!vehicle) {
    return "خودرو حذف‌شده";
  }

  return `${vehicle.brand} ${vehicle.model}`.trim();
}

// ---------------- Plans & billing ----------------

export type PlanId = "free" | "solo" | "duo" | "fleet" | (string & {});

export type Plan = {
  id: PlanId;
  name: string;
  monthly_price: number;
  prices: Record<string, number>;
  popular: boolean;
  max_vehicles: number | null;
  max_services: number | null;
  reminders: boolean;
  sms: boolean;
  features: string[];
};

export type PlansResponse = {
  plans: Plan[];
  months: number[];
  currency: string;
};

export type OrderStatus = "pending_payment" | "submitted" | "approved" | "rejected" | "cancelled";

export type PaymentOrder = {
  id: string;
  plan_id: PlanId;
  plan_name: string;
  months: number;
  amount: number;
  status: OrderStatus;
  tracking_code: string | null;
  card_last4: string | null;
  payer_name: string | null;
  paid_at: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  admin_note: string | null;
  created_at: string;
};

export type PaymentInfo = {
  card_number: string;
  card_holder: string;
  bank_name: string;
  message: string;
};

export type BillingStatus = {
  plan: {
    id: PlanId;
    name: string;
    is_paid: boolean;
    max_vehicles: number | null;
    max_services: number | null;
    reminders: boolean;
    sms: boolean;
    expires_at: string | null;
  };
  usage: {
    vehicles: number;
    services: number;
    reminders: number;
  };
  can_add_vehicle: boolean;
  can_add_service: boolean;
  open_order: PaymentOrder | null;
};

export type AdminOrder = PaymentOrder & {
  user_id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
};

export const plansKey = ["billing", "plans"] as const;

export const billingKey = ["billing", "status"] as const;

export const ALLOWED_MONTHS = [1, 3, 6, 12] as const;

export async function fetchPlans(): Promise<PlansResponse> {
  return request<PlansResponse>("billing/plans");
}

export async function fetchBillingStatus(): Promise<BillingStatus> {
  return request<BillingStatus>("billing/status");
}

export async function fetchOrders(): Promise<PaymentOrder[]> {
  return request<PaymentOrder[]>("billing/orders");
}

export async function createOrder(
  planId: string,
  months: number,
): Promise<{
  order: PaymentOrder;
  payment: PaymentInfo;
}> {
  return request<{
    order: PaymentOrder;
    payment: PaymentInfo;
  }>("billing/orders", {
    method: "POST",
    body: JSON.stringify({
      plan_id: planId,
      months,
    }),
  });
}

export async function fetchOrder(id: string): Promise<{
  order: PaymentOrder;
  payment: PaymentInfo;
}> {
  return request<{
    order: PaymentOrder;
    payment: PaymentInfo;
  }>(`billing/orders/${encodeURIComponent(id)}`);
}

export async function submitPayment(
  id: string,
  input: {
    tracking_code: string;
    card_last4: string;
    payer_name: string | null;
    paid_at: string | null;
  },
): Promise<{
  order: PaymentOrder;
  payment: PaymentInfo;
}> {
  return request<{
    order: PaymentOrder;
    payment: PaymentInfo;
  }>(`billing/orders/${encodeURIComponent(id)}/submit`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function cancelOrder(id: string): Promise<void> {
  await request<void>(`billing/orders/${encodeURIComponent(id)}/cancel`, {
    method: "POST",
  });
}

export async function fetchAdminOrders(status: string): Promise<AdminOrder[]> {
  return request<AdminOrder[]>(`admin/orders?status=${encodeURIComponent(status)}`);
}

export async function reviewOrder(
  id: string,
  operation: "approve" | "reject",
  note: string | null,
): Promise<{
  status: string;
  subscription: {
    expires_at: string;
  } | null;
}> {
  return request<{
    status: string;
    subscription: {
      expires_at: string;
    } | null;
  }>(`admin/orders/${encodeURIComponent(id)}/${operation}`, {
    method: "POST",
    body: JSON.stringify({
      note,
    }),
  });
}

// ---------------- OTP ----------------

export async function otpAvailable(): Promise<boolean> {
  try {
    const result = await request<{
      enabled: boolean;
    }>("auth/otp-available");

    return result.enabled;
  } catch {
    return false;
  }
}

export async function requestOtp(phone: string): Promise<void> {
  await request<void>("auth/otp-request", {
    method: "POST",
    body: JSON.stringify({
      phone,
    }),
  });
}

export async function verifyOtp(phone: string, code: string): Promise<User> {
  const result = await request<{
    user: User;
  }>("auth/otp-verify", {
    method: "POST",
    body: JSON.stringify({
      phone,
      code,
    }),
  });

  return result.user;
}
