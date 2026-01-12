<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $stmt = $db->query("SELECT * FROM photo WHERE status = 'approved' ORDER BY timestamp DESC");
    $photos = $stmt->fetchAll();
    $result = [];
    foreach ($photos as $p) {
        $result[] = [
            'id' => $p['id'],
            'url' => '/static/uploads/' . $p['filename'],
            'uploader' => $p['uploader_name'],
            'category' => $p['category']
        ];
    }
    json_response($result);
}

if ($method === 'DELETE') {
    $user = check_admin();
    $id = $_GET['id'] ?? 0;

    $stmt = $db->prepare("SELECT * FROM photo WHERE id = ?");
    $stmt->execute([$id]);
    $photo = $stmt->fetch();

    if ($photo) {
        $db->prepare("DELETE FROM photo WHERE id = ?")->execute([$id]);
        // Optional: delete file from disk
        // unlink(UPLOAD_FOLDER . '/' . $photo['filename']);
        json_response(['message' => '已删除']);
    }
    json_response(['message' => '未找到'], 404);
}
?>
