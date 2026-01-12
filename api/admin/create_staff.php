<?php
require_once '../config.php';
check_super_admin();

$data = get_json_input();
$username = $data['username'];
$password = $data['password'];

$stmt = $db->prepare("SELECT id FROM user WHERE username = ?");
$stmt->execute([$username]);
if ($stmt->fetch()) {
    json_response(['message' => '已存在'], 400);
}

$hash = password_hash($password, PASSWORD_DEFAULT);
$stmt = $db->prepare("INSERT INTO user (username, password_hash, role) VALUES (?, ?, 'admin')");
$stmt->execute([$username, $hash]);

json_response(['message' => '创建成功']);
?>
