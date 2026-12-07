<?php
error_reporting(E_ALL);
ini_set('display_errors', '1');

$host = 'smtp.gmail.com';
$port = 587;
$timeout = 10;

$errno = 0;
$errstr = '';

echo "<h3>Testing connection to {$host}:{$port}...</h3>";

$socket = @fsockopen($host, $port, $errno, $errstr, $timeout);

if (!$socket) {
    echo "<p style='color:red;'>Connection FAILED: {$errstr} ({$errno})</p>";
    echo "<p>این خطا نشان می‌دهد که پورت ۵۸۷ توسط هاستینگ یا فایروال سرور مسدود شده است!</p>";
} else {
    echo "<p style='color:green;'>Connection SUCCESSFUL!</p>";
    $response = fgets($socket, 515);
    echo "<p>Server Response: " . htmlspecialchars($response) . "</p>";
    fclose($socket);
}
