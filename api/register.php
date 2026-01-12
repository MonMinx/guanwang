<?php
require_once 'config.php';

$data = get_json_input();
$username = $data['username'] ?? '';
$password = $data['password'] ?? '';

if (empty($username) || empty($password)) {
    json_response(['message' => '用户名和密码必填'], 400);
}

$stmt = $db->prepare("SELECT * FROM user WHERE username = ?");
$stmt->execute([$username]);
if ($stmt->fetch()) {
    json_response(['message' => '用户名已存在'], 400);
}

$hash = password_hash($password, PASSWORD_DEFAULT);
$stmt = $db->prepare("INSERT INTO user (username, password_hash, role) VALUES (?, ?, 'user')");
$stmt->execute([$username, $hash]);

json_response(['message' => '注册成功，请登录']);
?>
