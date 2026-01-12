<?php
require_once 'config.php';

$stmt = $db->query("SELECT * FROM event ORDER BY date DESC");
$events = $stmt->fetchAll();
json_response($events);
?>
