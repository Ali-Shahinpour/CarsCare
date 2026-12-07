<?php
declare(strict_types=1);

function mail_send(string $to, string $subject, string $htmlBody, string $plainBody = ''): bool
{
    // ۱. خواندن تنظیمات
    $configFile = __DIR__ . '/../config/config.php';
    if (!file_exists($configFile)) {
        $configFile = __DIR__ . '/../../config/config.php';
    }
    $config = require $configFile;
    $mail = $config['mail'] ?? [];

    $host = $mail['host'] ?? 'mail.carscare.ir';
    $port = (int) ($mail['port'] ?? 465);
    $user = $mail['username'] ?? '';
    $pass = $mail['password'] ?? '';

    // ایجاد context برای جلوگیری از ارور SSL certificate verify
    $context = stream_context_create([
        'ssl' => [
            'verify_peer' => false,
            'verify_peer_name' => false,
            'allow_self_signed' => true,
        ]
    ]);

    // ۲. اتصال SSL مستقیم
    $socket = @stream_socket_client("ssl://{$host}:{$port}", $errno, $errstr, 15, STREAM_CLIENT_CONNECT, $context);
    if (!$socket) {
        error_log("SMTP Error: Connection failed - {$errstr} ({$errno})");
        return false;
    }

    // تابع خواندن کامل پاسخ‌های چندخطی SMTP
    $getResponse = function ($sock) {
        $data = '';
        while (!feof($sock)) {
            $line = fgets($sock, 515);
            if ($line === false)
                break;
            $data .= $line;
            // اگر کاراکتر چهارم خط فاصله باشد، یعنی آخرین خط پاسخ است (مثلا "250 OK")
            if (isset($line[3]) && $line[3] === ' ') {
                break;
            }
        }
        return $data;
    };

    // ۳. خواندن بنر کامل اولیه سرور (خوش‌آمدگویی)
    $banner = $getResponse($socket);

    // ۴. ارسال EHLO و دریافت تمام قابلیت‌های سرور
    fwrite($socket, "EHLO " . gethostname() . "\r\n");
    $ehlo = $getResponse($socket);

    // ۵. احراز هویت
    fwrite($socket, "AUTH LOGIN\r\n");
    $authInit = $getResponse($socket);
    if (strpos($authInit, '334') === false) {
        error_log("SMTP Error: AUTH LOGIN rejected: " . trim($authInit));
        fclose($socket);
        return false;
    }

    // ارسال نام کاربری (Base64)
    fwrite($socket, base64_encode($user) . "\r\n");
    $userRes = $getResponse($socket);
    if (strpos($userRes, '334') === false) {
        error_log("SMTP Error: Username rejected: " . trim($userRes));
        fclose($socket);
        return false;
    }

    // ارسال رمز عبور (Base64)
    fwrite($socket, base64_encode($pass) . "\r\n");
    $passRes = $getResponse($socket);
    if (strpos($passRes, '235') === false) {
        error_log("SMTP Error: Authentication failed: " . trim($passRes));
        fclose($socket);
        return false;
    }

    // ۶. ارسال فرستنده و گیرنده
    fwrite($socket, "MAIL FROM:<{$user}>\r\n");
    $mailFromRes = $getResponse($socket);

    fwrite($socket, "RCPT TO:<{$to}>\r\n");
    $rcptRes = $getResponse($socket);

    // ۷. ارسال محتوا
    fwrite($socket, "DATA\r\n");
    $dataRes = $getResponse($socket);

    $boundary = "----=_Part_" . md5(uniqid((string) mt_rand(), true));

    $headers = [];
    $headers[] = "From: CarsCare <{$user}>";
    $headers[] = "To: <{$to}>";
    $headers[] = "Subject: =?UTF-8?B?" . base64_encode($subject) . "?=";
    $headers[] = "MIME-Version: 1.0";
    $headers[] = "Content-Type: multipart/alternative; boundary=\"{$boundary}\"";

    $body = implode("\r\n", $headers) . "\r\n\r\n";

    if (!empty($plainBody)) {
        $body .= "--{$boundary}\r\n";
        $body .= "Content-Type: text/plain; charset=UTF-8\r\n\r\n";
        $body .= $plainBody . "\r\n\r\n";
    }

    $body .= "--{$boundary}\r\n";
    $body .= "Content-Type: text/html; charset=UTF-8\r\n\r\n";
    $body .= $htmlBody . "\r\n\r\n";
    $body .= "--{$boundary}--\r\n";
    $body .= ".\r\n";

    fwrite($socket, $body);
    $sendRes = $getResponse($socket);

    fwrite($socket, "QUIT\r\n");
    fclose($socket);

    return (strpos($sendRes, '250') !== false);
}
