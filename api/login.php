<?php
require_once 'config.php';

$data = get_json_input();
$username = $data['username'] ?? '';
$password = $data['password'] ?? '';

$stmt = $db->prepare("SELECT * FROM user WHERE username = ?");
$stmt->execute([$username]);
$user = $stmt->fetch();

if ($user && password_verify($password, $user['password_hash'])) {
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['username'] = $user['username'];
    $_SESSION['role'] = $user['role'];
    json_response(['message' => '登录成功', 'role' => $user['role'], 'username' => $user['username']]);
}

json_response(['message' => '用户名或密码错误'], 401);
?>
