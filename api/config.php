<?php
session_start();

// Database Configuration
define('DB_FILE', __DIR__ . '/../catlan.db');
define('UPLOAD_FOLDER', __DIR__ . '/../static/uploads');

// Ensure upload folder exists
if (!file_exists(UPLOAD_FOLDER)) {
    mkdir(UPLOAD_FOLDER, 0777, true);
}

// Connect to SQLite
try {
    $db = new PDO('sqlite:' . DB_FILE);
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $db->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    // Enable Foreign Keys
    $db->exec("PRAGMA foreign_keys = ON;");
} catch (PDOException $e) {
    json_response(['message' => 'Database connection failed: ' . $e->getMessage()], 500);
}

// Helper Functions

function json_response($data, $status = 200) {
    header('Content-Type: application/json');
    http_response_code($status);
    echo json_encode($data);
    exit;
}

function get_json_input() {
    $content = file_get_contents('php://input');
    return json_decode($content, true);
}

function check_login() {
    if (!isset($_SESSION['user_id'])) {
        json_response(['message' => 'Unauthorized'], 401);
    }
    return ['id' => $_SESSION['user_id'], 'username' => $_SESSION['username'], 'role' => $_SESSION['role']];
}

function check_admin() {
    $user = check_login();
    if (!in_array($user['role'], ['admin', 'super_admin'])) {
        json_response(['message' => 'Forbidden'], 403);
    }
    return $user;
}

function check_super_admin() {
    $user = check_login();
    if ($user['role'] !== 'super_admin') {
        json_response(['message' => 'Forbidden: Super Admin Only'], 403);
    }
    return $user;
}

// Password Hashing (compatible with Werkzeug's generate_password_hash? No, PHP uses password_hash)
// Since we are resetting the DB/environment, we don't need to match Python's hashing exactly.
// We will use standard PHP password_hash/verify.

?>
