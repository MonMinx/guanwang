<?php
require_once '../config.php';
check_super_admin();

$data = get_json_input();
foreach ($data as $k => $v) {
    $stmt = $db->prepare("SELECT id FROM site_content WHERE key = ?");
    $stmt->execute([$k]);
    if ($stmt->fetch()) {
        $stmt = $db->prepare("UPDATE site_content SET value = ? WHERE key = ?");
        $stmt->execute([$v, $k]);
    } else {
        $stmt = $db->prepare("INSERT INTO site_content (key, value) VALUES (?, ?)");
        $stmt->execute([$k, $v]);
    }
}
json_response(['message' => 'OK']);
?>
