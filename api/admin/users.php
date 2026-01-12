<?php
require_once '../config.php';
check_super_admin();

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $stmt = $db->query("SELECT id, username, role FROM user");
    $users = $stmt->fetchAll();
    json_response($users);
}

if ($method === 'DELETE') {
    $id = $_GET['id'] ?? null;
    if (!$id) json_response(['message' => 'ID Required'], 400);

    $stmt = $db->prepare("SELECT role FROM user WHERE id = ?");
    $stmt->execute([$id]);
    $u = $stmt->fetch();

    if ($u) {
        if ($u['role'] === 'super_admin') {
            json_response(['message' => '不能删BOSS'], 400);
        }
        $db->prepare("DELETE FROM user WHERE id = ?")->execute([$id]);
        json_response(['message' => '已删除']);
    }
    json_response(['message' => '未找到'], 404);
}
?>
