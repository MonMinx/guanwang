<?php
require_once '../config.php';
check_admin();

$stmt = $db->query("SELECT * FROM photo WHERE status = 'pending'");
$photos = $stmt->fetchAll();

$result = [];
foreach ($photos as $p) {
    $result[] = [
        'id' => $p['id'],
        'url' => '/static/uploads/' . $p['filename'],
        'uploader' => $p['uploader_name']
    ];
}
json_response($result);
?>
