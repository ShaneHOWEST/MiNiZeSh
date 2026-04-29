<?php

declare(strict_types=1);

session_start();

require_once __DIR__ . '/db.php';

header('Content-Type: application/json; charset=utf-8');

function send_json(array $payload, int $statusCode = 200): void
{
    http_response_code($statusCode);
    echo json_encode($payload);
    exit;
}

function current_user(PDO $pdo): ?array
{
    if (empty($_SESSION['user_id'])) {
        return null;
    }

    $statement = $pdo->prepare('SELECT id, username, role FROM users WHERE id = ? LIMIT 1');
    $statement->execute([$_SESSION['user_id']]);
    $user = $statement->fetch();

    return $user ?: null;
}

function maintenance_state(PDO $pdo): array
{
    $statement = $pdo->query('SELECT server_key, server_name, note, updated_at FROM server_maintenance ORDER BY server_name ASC');

    return $statement->fetchAll();
}

$pdo = get_db_connection();
$action = $_GET['action'] ?? $_POST['action'] ?? 'status';

if ($action === 'status') {
    $user = current_user($pdo);

    send_json([
        'ok' => true,
        'authenticated' => $user !== null,
        'user' => $user,
        'maintenance' => maintenance_state($pdo),
    ]);
}

if ($action === 'logout') {
    session_unset();
    session_destroy();
    send_json(['ok' => true]);
}

$username = trim((string) ($_POST['username'] ?? ''));
$password = (string) ($_POST['password'] ?? '');

if ($username === '' || $password === '') {
    send_json([
        'ok' => false,
        'message' => 'Username and password are required.',
    ], 400);
}

if (strlen($username) > 64) {
    send_json([
        'ok' => false,
        'message' => 'Username must be 64 characters or fewer.',
    ], 400);
}

if ($action === 'login') {
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS request_attempts (
            `key_name` VARCHAR(255) NOT NULL PRIMARY KEY,
            `attempts` INT NOT NULL DEFAULT 0,
            `last_attempt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;'
    );

    $ip = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
    $loginKeyIp = 'login:ip:' . $ip;
    $loginKeyUser = 'login:user:' . $username;

    $loginWindow = 600; // 10 minutes
    $loginLimitIp = 5; // max attempts per IP per window
    $loginLimitUser = 5; // max attempts per username per window

    $pdo->exec('DELETE FROM request_attempts WHERE last_attempt < DATE_SUB(NOW(), INTERVAL ' . (int) $loginWindow . ' SECOND)');

    $getAttempts = $pdo->prepare('SELECT attempts FROM request_attempts WHERE key_name = ? LIMIT 1');
    $getAttempts->execute([$loginKeyIp]);
    $ipAttempts = (int) $getAttempts->fetchColumn();
    $getAttempts->execute([$loginKeyUser]);
    $userAttempts = (int) $getAttempts->fetchColumn();

    if ($ipAttempts >= $loginLimitIp) {
        send_json(['ok' => false, 'message' => 'Too many login attempts from your IP. Try again later.'], 429);
    }

    if ($userAttempts >= $loginLimitUser) {
        send_json(['ok' => false, 'message' => 'Too many login attempts for this username. Try again later.'], 429);
    }

    $upsert = $pdo->prepare('INSERT INTO request_attempts (key_name, attempts, last_attempt) VALUES (?, 1, NOW()) ON DUPLICATE KEY UPDATE attempts = attempts + 1, last_attempt = NOW()');
    $upsert->execute([$loginKeyIp]);
    $upsert->execute([$loginKeyUser]);
    $statement = $pdo->prepare('SELECT id, username, password_hash, role FROM users WHERE username = ? LIMIT 1');
    $statement->execute([$username]);
    $user = $statement->fetch();

    if (!$user || !password_verify($password, $user['password_hash'])) {
        send_json([
            'ok' => false,
            'message' => 'Invalid username or password.',
        ], 401);
    }

    $_SESSION['user_id'] = (int) $user['id'];

    try {
        $del = $pdo->prepare('DELETE FROM request_attempts WHERE key_name IN (?, ?)');
        $del->execute([$loginKeyIp, $loginKeyUser]);
    } catch (Throwable $e) {
    }

    send_json([
        'ok' => true,
        'authenticated' => true,
        'user' => [
            'id' => (int) $user['id'],
            'username' => $user['username'],
            'role' => $user['role'],
        ],
    ]);
}

if ($action === 'request') {
    try {
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS request_attempts (
                `key_name` VARCHAR(255) NOT NULL PRIMARY KEY,
                `attempts` INT NOT NULL DEFAULT 0,
                `last_attempt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;'
        );

        $ip = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
        $keyIp = 'ip:' . $ip;
        $keyUser = 'user:' . $username;

        $window = 600; // 10 minutes
        $limitIp = 5; // max attempts per IP per window
        $limitUser = 5; // max attempts per username per window

        $pdo->exec('DELETE FROM request_attempts WHERE last_attempt < DATE_SUB(NOW(), INTERVAL ' . (int) $window . ' SECOND)');

        $getAttempts = $pdo->prepare('SELECT attempts FROM request_attempts WHERE key_name = ? LIMIT 1');

        $getAttempts->execute([$keyIp]);
        $ipAttempts = (int) $getAttempts->fetchColumn();

        $getAttempts->execute([$keyUser]);
        $userAttempts = (int) $getAttempts->fetchColumn();

        if ($ipAttempts >= $limitIp) {
            send_json(['ok' => false, 'message' => 'Too many account requests from your IP. Try again later.'], 429);
        }

        if ($userAttempts >= $limitUser) {
            send_json(['ok' => false, 'message' => 'Too many account requests for this username. Try again later.'], 429);
        }

        $upsert = $pdo->prepare('INSERT INTO request_attempts (key_name, attempts, last_attempt) VALUES (?, 1, NOW()) ON DUPLICATE KEY UPDATE attempts = attempts + 1, last_attempt = NOW()');
        $upsert->execute([$keyIp]);
        $upsert->execute([$keyUser]);

        $statement = $pdo->prepare('SELECT COUNT(*) FROM users');
        $statement->execute();
        $userCount = (int) $statement->fetchColumn();

        $duplicateUser = $pdo->prepare('SELECT id FROM users WHERE username = ? LIMIT 1');
        $duplicateUser->execute([$username]);

        if ($duplicateUser->fetchColumn()) {
            send_json([
                'ok' => false,
                'message' => 'That username already exists.',
            ], 409);
        }

        $hash = password_hash($password, PASSWORD_DEFAULT);

        $existingRequestStmt = $pdo->prepare('SELECT id, status FROM account_requests WHERE username = ? LIMIT 1');
        $existingRequestStmt->execute([$username]);
        $existingRequest = $existingRequestStmt->fetch();

        if ($existingRequest) {
            if ($existingRequest['status'] === 'pending') {
                send_json([
                    'ok' => false,
                    'message' => 'That username already has a pending request.',
                ], 409);
            }

            $resubmit = $pdo->prepare('UPDATE account_requests SET password_hash = ?, status = "pending", reviewed_by = NULL, reviewed_at = NULL, created_at = NOW() WHERE id = ?');
            $resubmit->execute([$hash, (int) $existingRequest['id']]);

            send_json([
                'ok' => true,
                'authenticated' => false,
                'message' => 'Your account request was re-submitted for admin review.',
            ]);
        }

        if ($userCount === 0) {
            $insertUser = $pdo->prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, "admin")');
            $insertUser->execute([$username, $hash]);

            $_SESSION['user_id'] = (int) $pdo->lastInsertId();

            send_json([
                'ok' => true,
                'authenticated' => true,
                'message' => 'Initial admin account created.',
                'user' => [
                    'id' => (int) $_SESSION['user_id'],
                    'username' => $username,
                    'role' => 'admin',
                ],
            ]);
        }

        $insertRequest = $pdo->prepare('INSERT INTO account_requests (username, password_hash) VALUES (?, ?)');
        $insertRequest->execute([$username, $hash]);

        send_json([
            'ok' => true,
            'authenticated' => false,
            'message' => 'Your account request was submitted for admin review.',
        ]);
    } catch (PDOException $e) {
        if ((string) $e->getCode() === '23000') {
            send_json(['ok' => false, 'message' => 'That username already exists or has a pending request.'], 409);
        }

        error_log('auth.php request database error: ' . $e->getMessage());
        send_json(['ok' => false, 'message' => 'Server error processing account request. Check server logs.'], 500);
    } catch (Throwable $e) {
        error_log('auth.php request error: ' . $e->getMessage());
        send_json(['ok' => false, 'message' => 'Server error processing account request. Check server logs.'], 500);
    }
}

send_json([
    'ok' => false,
    'message' => 'Unsupported action.',
], 400);