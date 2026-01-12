<?php
require_once __DIR__ . '/api/config.php';

echo "Initializing Database...\n";

$queries = [
    "CREATE TABLE IF NOT EXISTS user (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT DEFAULT 'user'
    )",
    "CREATE TABLE IF NOT EXISTS site_content (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        key TEXT UNIQUE,
        value TEXT
    )",
    "CREATE TABLE IF NOT EXISTS schedule (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT,
        studio TEXT,
        date TEXT,
        time_slot TEXT,
        photographer TEXT,
        model_name TEXT,
        qq_number TEXT,
        role_name TEXT,
        created_at TEXT,
        created_by TEXT
    )",
    "CREATE TABLE IF NOT EXISTS photo (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        filename TEXT NOT NULL,
        uploader_id INTEGER,
        uploader_name TEXT,
        status TEXT DEFAULT 'pending',
        category TEXT DEFAULT 'general',
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(uploader_id) REFERENCES user(id)
    )",
    "CREATE TABLE IF NOT EXISTS service (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        price TEXT,
        description TEXT
    )",
    "CREATE TABLE IF NOT EXISTS gear (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        type TEXT,
        specs TEXT
    )",
    "CREATE TABLE IF NOT EXISTS staff (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        role TEXT DEFAULT 'photographer',
        bio TEXT,
        avatar_url TEXT
    )",
    "CREATE TABLE IF NOT EXISTS portfolio_image (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        staff_id INTEGER NOT NULL,
        image_url TEXT,
        FOREIGN KEY(staff_id) REFERENCES staff(id) ON DELETE CASCADE
    )",
    "CREATE TABLE IF NOT EXISTS event (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT,
        content TEXT,
        image_url TEXT,
        date TEXT
    )",
    "CREATE TABLE IF NOT EXISTS guestbook (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT,
        content TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )"
];

foreach ($queries as $q) {
    try {
        $db->exec($q);
        echo "Executed query successfully.\n";
    } catch (PDOException $e) {
        echo "Error: " . $e->getMessage() . "\n";
    }
}

// Init Site Data
$defaults = [
    'hero_title' => '猫 岚 摄 影',
    'hero_image_url' => '',
    'compare_before_url' => '',
    'compare_after_url' => ''
];

foreach ($defaults as $key => $val) {
    $stmt = $db->prepare("SELECT id FROM site_content WHERE key = ?");
    $stmt->execute([$key]);
    if (!$stmt->fetch()) {
        $stmt = $db->prepare("INSERT INTO site_content (key, value) VALUES (?, ?)");
        $stmt->execute([$key, $val]);
        echo "Inserted default content: $key\n";
    }
}

// Init Boss User
$stmt = $db->prepare("SELECT id FROM user WHERE role = 'super_admin'");
$stmt->execute();
if (!$stmt->fetch()) {
    $hash = password_hash('boss888', PASSWORD_DEFAULT);
    $stmt = $db->prepare("INSERT INTO user (username, password_hash, role) VALUES (?, ?, ?)");
    $stmt->execute(['boss', $hash, 'super_admin']);
    echo "Created super_admin user 'boss'.\n";
}

echo "Database initialization complete.\n";
?>
