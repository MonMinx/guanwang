<?php
require_once 'config.php';

$stmt = $db->query("SELECT * FROM service");
$services = $stmt->fetchAll();
json_response($services);
?>
