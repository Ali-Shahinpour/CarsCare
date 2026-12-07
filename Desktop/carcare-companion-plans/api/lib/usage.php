<?php
declare(strict_types=1);

/**
 * تخمین میزان مصرف (کارکرد روزانه) خودرو بر اساس دو سرویس آخرِ دارای کیلومتر.
 * اگر دو سرویس معتبر نباشد، از کیلومتر فعلی خودرو و آخرین سرویس استفاده می‌شود.
 *
 * خروجی: ['km_per_day' => float|null, 'estimated_mileage' => int, 'basis' => string]
 */
function vehicle_usage_estimate(array $vehicle): array
{
    $stmt = db()->prepare('SELECT service_date, mileage FROM maintenance_records WHERE vehicle_id=? AND mileage IS NOT NULL AND mileage > 0 ORDER BY service_date DESC, mileage DESC LIMIT 20');
    $stmt->execute([$vehicle['id']]);
    $rows = $stmt->fetchAll();

    $current = (int) ($vehicle['current_mileage'] ?? 0);
    $today = new DateTimeImmutable('today', new DateTimeZone('UTC'));
    $rate = null;
    $basis = 'none';
    $anchorDate = null;
    $anchorKm = $current;

    if ($rows) {
        $latest = $rows[0];
        $anchorDate = new DateTimeImmutable($latest['service_date'], new DateTimeZone('UTC'));
        $anchorKm = max((int) $latest['mileage'], 0);
        // دومین سرویس: اولین رکورد قدیمی‌تر با تاریخ متفاوت و کیلومتر کمتر
        foreach (array_slice($rows, 1) as $prev) {
            $prevDate = new DateTimeImmutable($prev['service_date'], new DateTimeZone('UTC'));
            $days = (int) $prevDate->diff($anchorDate)->format('%r%a');
            $km = $anchorKm - (int) $prev['mileage'];
            if ($days >= 3 && $km > 0) {
                $rate = $km / $days;
                $basis = 'two_services';
                break;
            }
        }
        // جایگزین: کیلومتر فعلی ثبت‌شده نسبت به آخرین سرویس (با تاریخ به‌روزرسانی خودرو)
        if ($rate === null && $current > $anchorKm && !empty($vehicle['updated_at'])) {
            $upd = new DateTimeImmutable(substr((string) $vehicle['updated_at'], 0, 10), new DateTimeZone('UTC'));
            $days = (int) $anchorDate->diff($upd)->format('%r%a');
            if ($days >= 3) {
                $rate = ($current - $anchorKm) / $days;
                $basis = 'odometer';
            }
        }
    }

    // سقف منطقی برای جلوگیری از داده‌های اشتباه (حداکثر ۸۰۰ کیلومتر در روز)
    if ($rate !== null)
        $rate = min(max($rate, 0.0), 800.0);

    $estimated = $current;
    if ($rate !== null && $anchorDate) {
        $since = max(0, (int) $anchorDate->diff($today)->format('%r%a'));
        $estimated = max($current, (int) round($anchorKm + $rate * $since));
    }

    return ['km_per_day' => $rate, 'estimated_mileage' => $estimated, 'basis' => $basis];
}
