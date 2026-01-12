<?php
require_once 'config.php';

$stmt = $db->query("SELECT * FROM gear");
$gear = $stmt->fetchAll();
json_response($gear);
?>
