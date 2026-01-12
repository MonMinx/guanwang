<?php
require_once '../config.php';
check_admin();

$data = get_json_input();
$id = $data['id'];
$action = $data['action'];

$status = ($action === 'approve') ? 'approved' : 'rejected';
$stmt = $db->prepare("UPDATE photo SET status = ? WHERE id = ?");
$stmt->execute([$status, $id]);

json_response(['message' => 'OK']);
?>
