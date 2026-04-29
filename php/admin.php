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

function require_admin(PDO $pdo): array
{
    if (empty($_SESSION['user_id'])) {
        send_json(['ok' => false, 'message' => 'Authentication required.'], 401);
    }

    $statement = $pdo->prepare('SELECT id, username, role FROM users WHERE id = ? LIMIT 1');
    $statement->execute([$_SESSION['user_id']]);
    $user = $statement->fetch();

    if (!$user || $user['role'] !== 'admin') {
        send_json(['ok' => false, 'message' => 'Admin access required.'], 403);
    }

    return $user;
}

$pdo = get_db_connection();
require_admin($pdo);

$action = $_GET['action'] ?? $_POST['action'] ?? 'list';

if ($action === 'maintenance-list') {
    $statement = $pdo->query('SELECT server_key, server_name, note, updated_at FROM server_maintenance ORDER BY server_name ASC');

    send_json([
        'ok' => true,
        'maintenance' => $statement->fetchAll(),
    ]);
}

if ($action === 'maintenance-toggle') {
    $data = json_decode(file_get_contents('php://input'), true) ?: [];
    $serverKey = trim((string) ($data['server_key'] ?? ''));
    $serverName = trim((string) ($data['server_name'] ?? ''));
    $note = trim((string) ($data['note'] ?? 'Planned downtime'));
    $isMaintenance = (bool) ($data['is_maintenance'] ?? false);

    if ($serverKey === '' || $serverName === '') {
        send_json(['ok' => false, 'error' => 'Server key and name are required.'], 400);
    }

    if ($isMaintenance) {
        if ($note === '') {
            $note = 'Planned downtime';
        }

        $statement = $pdo->prepare('INSERT INTO server_maintenance (server_key, server_name, note, updated_by) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE server_name = VALUES(server_name), note = VALUES(note), updated_by = VALUES(updated_by), updated_at = CURRENT_TIMESTAMP');
        $statement->execute([$serverKey, $serverName, $note, (int) $_SESSION['user_id']]);
    } else {
        $statement = $pdo->prepare('DELETE FROM server_maintenance WHERE server_key = ?');
        $statement->execute([$serverKey]);
    }

    send_json(['ok' => true]);
}

if ($action === 'delete-user') {
    $data = json_decode(file_get_contents('php://input'), true) ?: [];
    $userId = (int) ($data['user_id'] ?? 0);

    if ($userId <= 0) {
        send_json(['ok' => false, 'error' => 'Invalid user ID.'], 400);
    }

    if ($userId === (int) $_SESSION['user_id']) {
        send_json(['ok' => false, 'error' => 'You cannot delete your own account.'], 400);
    }

    try {
        $statement = $pdo->prepare('SELECT role FROM users WHERE id = ? LIMIT 1');
        $statement->execute([$userId]);
        $user = $statement->fetch();

        if (!$user) {
            send_json(['ok' => false, 'error' => 'User not found.'], 404);
        }

        if ($user['role'] === 'admin') {
            send_json(['ok' => false, 'error' => 'Admins cannot delete other admin accounts.'], 400);
        }

        $statement = $pdo->prepare('DELETE FROM users WHERE id = ?');
        $statement->execute([$userId]);

        send_json(['ok' => true]);
    } catch (Throwable $e) {
        send_json(['ok' => false, 'error' => 'Failed to delete user.'], 500);
    }
}

if ($action === 'list') {
    $statement = $pdo->query('SELECT id, username, created_at FROM account_requests WHERE status = "pending" ORDER BY created_at DESC');

    send_json([
        'ok' => true,
        'requests' => $statement->fetchAll(),
    ]);
}

if ($action === 'users') {
    $statement = $pdo->query('SELECT id, username, role, created_at FROM users ORDER BY created_at DESC');

    send_json([
        'ok' => true,
        'users' => $statement->fetchAll(),
    ]);
}

if ($action === 'change-role') {
    $data = json_decode(file_get_contents('php://input'), true);
    $userId = (int) ($data['user_id'] ?? 0);
    $newRole = $data['role'] ?? '';

    if ($userId <= 0 || !in_array($newRole, ['user', 'admin'])) {
        send_json(['ok' => false, 'error' => 'Invalid user ID or role.'], 400);
    }

    try {
        $statement = $pdo->prepare('UPDATE users SET role = ? WHERE id = ?');
        $statement->execute([$newRole, $userId]);

        send_json(['ok' => true]);
    } catch (Throwable $e) {
        send_json(['ok' => false, 'error' => 'Failed to update user role.'], 500);
    }
}

$requestId = (int) ($_POST['id'] ?? json_decode(file_get_contents('php://input'), true)['request_id'] ?? 0);

if ($requestId <= 0) {
    send_json(['ok' => false, 'message' => 'Request ID is required.'], 400);
}

$pdo->beginTransaction();

try {
    $statement = $pdo->prepare('SELECT id, username, password_hash, status FROM account_requests WHERE id = ? LIMIT 1 FOR UPDATE');
    $statement->execute([$requestId]);
    $request = $statement->fetch();

    if (!$request || $request['status'] !== 'pending') {
        $pdo->rollBack();
        send_json(['ok' => false, 'message' => 'Request not found.'], 404);
    }

    if ($action === 'reject') {
        $update = $pdo->prepare('UPDATE account_requests SET status = "rejected", reviewed_by = ?, reviewed_at = NOW() WHERE id = ?');
        $update->execute([$_SESSION['user_id'], $requestId]);
        $pdo->commit();

        send_json(['ok' => true]);
    }

    if ($action !== 'approve') {
        $pdo->rollBack();
        send_json(['ok' => false, 'message' => 'Unsupported action.'], 400);
    }

    $duplicate = $pdo->prepare('SELECT id FROM users WHERE username = ? LIMIT 1');
    $duplicate->execute([$request['username']]);

    if ($duplicate->fetchColumn()) {
        $pdo->rollBack();
        send_json(['ok' => false, 'message' => 'A user with that username already exists.'], 409);
    }

    $insertUser = $pdo->prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, "user")');
    $insertUser->execute([$request['username'], $request['password_hash']]);

    $update = $pdo->prepare('UPDATE account_requests SET status = "approved", reviewed_by = ?, reviewed_at = NOW() WHERE id = ?');
    $update->execute([$_SESSION['user_id'], $requestId]);

    $pdo->commit();

    send_json(['ok' => true]);
} catch (Throwable $exception) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    send_json(['ok' => false, 'message' => 'Unable to update request.'], 500);
}