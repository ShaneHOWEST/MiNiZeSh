<?php
declare(strict_types=1);

session_start();

if (empty($_SESSION['user_id'])) {
    http_response_code(401);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'ok' => false,
        'reachable' => false,
        'message' => 'Authentication required.',
    ]);
    exit;
}

header('Content-Type: application/json; charset=utf-8');

$allowedIps = [
    '192.168.0.200',
    '192.168.0.201',
    '192.168.0.202',
    '192.168.0.203',
    '192.168.0.204',
    '192.168.0.1',
    '192.168.0.2',
    '192.168.0.100',
];

$ip = $_GET['ip'] ?? '';

if (!filter_var($ip, FILTER_VALIDATE_IP)) {
    http_response_code(400);
    echo json_encode([
        'ok' => false,
        'reachable' => false,
        'message' => 'Invalid IP address.',
    ]);
    exit;
}

if (!in_array($ip, $allowedIps, true)) {
    http_response_code(403);
    echo json_encode([
        'ok' => false,
        'reachable' => false,
        'message' => 'IP address is not allowed.',
    ]);
    exit;
}

$command = sprintf('ping -c 1 -W 1 %s 2>&1', escapeshellarg($ip));
$output = [];
$exitCode = 1;

if (function_exists('exec')) {
    exec($command, $output, $exitCode);
} else {
    http_response_code(500);
    echo json_encode([
        'ok' => false,
        'reachable' => false,
        'message' => 'Server ping is unavailable on this PHP installation.',
    ]);
    exit;
}

$reachable = $exitCode === 0;
$latencyMs = null;

if ($reachable && preg_match('/time=([0-9.]+)\s*ms/i', implode("\n", $output), $matches)) {
    $latencyMs = (float) $matches[1];
}

echo json_encode([
    'ok' => true,
    'reachable' => $reachable,
    'latency_ms' => $latencyMs,
    'message' => $reachable ? sprintf('%s is reachable.', $ip) : sprintf('%s did not respond to ping.', $ip),
]);