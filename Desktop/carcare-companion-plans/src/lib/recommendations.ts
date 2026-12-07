export interface RecommendedProduct {
  id: string;
  title: string;
  imageUrl: string | null;
  priceToman: number | null;
  available: boolean;
  productUrl: string;
}

export interface RecommendationGroup {
  category: string; // مثلاً «روغن موتور» یا «فیلتر هوا»
  fitmentNote: string; // دلیل تأیید سازگاری با خودرو
  products: RecommendedProduct[];
}

export interface VehicleRecommendations {
  updatedAt: string | null; // ISO timestamp؛ زمان آخرین بررسی قیمت
  groups: RecommendationGroup[];
}

export async function fetchVehicleRecommendations(
  vehicleId: string,
  signal?: AbortSignal,
): Promise<VehicleRecommendations> {
  const response = await fetch(
    `/api/vehicles/${encodeURIComponent(vehicleId)}/recommendations`,
    signal ? { signal } : undefined,
  );

  if (!response.ok) {
    throw new Error("دریافت پیشنهادهای این خودرو ممکن نشد.");
  }

  return (await response.json()) as VehicleRecommendations;
}
