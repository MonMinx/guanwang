<?php
require_once '../config.php';
check_super_admin();

$id = $_GET['id'] ?? null;
if (!$id) json_response(['message' => 'Missing ID'], 400);

$data = get_json_input();
$url = $data['url'] ?? '';

if ($url) {
    $stmt = $db->prepare("INSERT INTO portfolio_image (staff_id, image_url) VALUES (?, ?)");
    $stmt->execute([$id, $url]);
    json_response(['message' => '添加成功']);
}
json_response(['message' => 'URL Required'], 400);
?>
