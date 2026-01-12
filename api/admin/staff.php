<?php
require_once '../config.php';
check_super_admin();

$method = $_SERVER['REQUEST_METHOD'];
$data = get_json_input();
$id = $_GET['id'] ?? null;

if ($method === 'POST') {
    $role = $data['role'] ?? 'photographer';
    $stmt = $db->prepare("INSERT INTO staff (name, role, bio, avatar_url) VALUES (?, ?, ?, ?)");
    $stmt->execute([$data['name'], $role, $data['bio'], $data['avatar_url']]);
    $staffId = $db->lastInsertId();

    if (isset($data['portfolio']) && is_array($data['portfolio'])) {
        $stmtImg = $db->prepare("INSERT INTO portfolio_image (staff_id, image_url) VALUES (?, ?)");
        foreach ($data['portfolio'] as $url) {
            $stmtImg->execute([$staffId, $url]);
        }
    }
    json_response(['message' => '添加成功']);
}

if ($method === 'DELETE') {
    if (!$id) json_response(['message' => 'Missing ID'], 400);
    // Cascade delete handles portfolio images if foreign keys are on.
    // Explicitly delete to be safe if PRAGMA foreign_keys not working
    $db->prepare("DELETE FROM portfolio_image WHERE staff_id = ?")->execute([$id]);
    $db->prepare("DELETE FROM staff WHERE id = ?")->execute([$id]);
    json_response(['message' => '已删除']);
}
?>
