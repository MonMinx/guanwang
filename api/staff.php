<?php
require_once 'config.php';

$stmt = $db->query("SELECT * FROM staff");
$staff = $stmt->fetchAll();
$result = [];

foreach ($staff as $s) {
    $stmt2 = $db->prepare("SELECT image_url FROM portfolio_image WHERE staff_id = ?");
    $stmt2->execute([$s['id']]);
    $images = $stmt2->fetchAll(PDO::FETCH_COLUMN);

    $result[] = [
        'id' => $s['id'],
        'name' => $s['name'],
        'role' => $s['role'],
        'bio' => $s['bio'],
        'avatar_url' => $s['avatar_url'],
        'portfolio' => $images
    ];
}
json_response($result);
?>
