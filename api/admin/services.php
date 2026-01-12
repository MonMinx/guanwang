<?php
require_once '../config.php';
check_super_admin();

$method = $_SERVER['REQUEST_METHOD'];
$data = get_json_input();
$id = $_GET['id'] ?? null;

if ($method === 'POST') {
    $stmt = $db->prepare("INSERT INTO service (name, price, description) VALUES (?, ?, ?)");
    $stmt->execute([$data['name'], $data['price'], $data['description']]);
    json_response(['message' => 'OK']);
}

if ($method === 'DELETE') {
    if (!$id) json_response(['message' => 'Missing ID'], 400);
    $db->prepare("DELETE FROM service WHERE id = ?")->execute([$id]);
    json_response(['message' => 'OK']);
}
?>
