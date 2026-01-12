<?php
require_once 'config.php';

$stmt = $db->query("SELECT * FROM site_content");
$contents = $stmt->fetchAll();
$result = [];
foreach ($contents as $c) {
    $result[$c['key']] = $c['value'];
}
json_response($result);
?>
