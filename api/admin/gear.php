<?php
require_once '../config.php';
check_super_admin();

$method = $_SERVER['REQUEST_METHOD'];
$data = get_json_input();
$id = $_GET['id'] ?? null;

if ($method === 'POST') {
    $stmt = $db->prepare("INSERT INTO gear (name, type, specs) VALUES (?, ?, ?)");
    $stmt->execute([$data['name'], $data['type'], $data['specs']]);
    json_response(['message' => 'OK']);
}

if ($method === 'DELETE') {
    if (!$id) json_response(['message' => 'Missing ID'], 400);
    $db->prepare("DELETE FROM gear WHERE id = ?")->execute([$id]);
    json_response(['message' => 'OK']);
}
?>
