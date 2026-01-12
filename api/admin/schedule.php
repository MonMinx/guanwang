<?php
require_once '../config.php';
$user = check_admin(); // Admin or Super Admin

$method = $_SERVER['REQUEST_METHOD'];
$data = get_json_input();
$id = $_GET['id'] ?? null;

if ($method === 'POST') {
    // Add Schedule
    $stmt = $db->prepare("INSERT INTO schedule (type, studio, date, time_slot, photographer, model_name, qq_number, role_name, created_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    $created_at = date('Y/m/d H:i');
    $stmt->execute([
        $data['type'], $data['studio'], $data['date'], $data['time_slot'],
        $data['photographer'], $data['model_name'], $data['qq_number'], $data['role_name'],
        $created_at, $user['username']
    ]);
    json_response(['message' => 'OK']);
}

if ($method === 'PUT') {
    check_super_admin(); // Only Super Admin can update
    if (!$id) json_response(['message' => 'Missing ID'], 400);

    $stmt = $db->prepare("UPDATE schedule SET type=?, studio=?, date=?, time_slot=?, photographer=?, model_name=?, qq_number=?, role_name=? WHERE id=?");
    $stmt->execute([
        $data['type'], $data['studio'], $data['date'], $data['time_slot'],
        $data['photographer'], $data['model_name'], $data['qq_number'], $data['role_name'],
        $id
    ]);
    json_response(['message' => '修改成功']);
}

if ($method === 'DELETE') {
    check_super_admin(); // Only Super Admin can delete
    if (!$id) json_response(['message' => 'Missing ID'], 400);

    $stmt = $db->prepare("DELETE FROM schedule WHERE id = ?");
    $stmt->execute([$id]);
    json_response(['message' => '操作成功']);
}
?>
