<?php
require_once '../config.php';
check_admin();

$method = $_SERVER['REQUEST_METHOD'];
$data = get_json_input();
$id = $_GET['id'] ?? null;

if ($method === 'POST') {
    $date = date('Y-m-d');
    $stmt = $db->prepare("INSERT INTO event (title, content, image_url, date) VALUES (?, ?, ?, ?)");
    $stmt->execute([$data['title'], $data['content'], $data['image_url'], $date]);
    json_response(['message' => 'OK']);
}

if ($method === 'DELETE') {
    if (!$id) json_response(['message' => 'Missing ID'], 400);
    $db->prepare("DELETE FROM event WHERE id = ?")->execute([$id]);
    json_response(['message' => 'OK']);
}
?>
