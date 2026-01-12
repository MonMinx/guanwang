<?php
require_once 'config.php';

$stmt = $db->query("SELECT * FROM schedule ORDER BY date DESC, time_slot ASC");
$schedules = $stmt->fetchAll();

$result = [];
foreach ($schedules as $s) {
    $result[] = [
        'id' => $s['id'],
        'type' => $s['type'],
        'studio' => $s['studio'],
        'date' => $s['date'],
        'time_slot' => $s['time_slot'],
        'photographer' => $s['photographer'],
        'model_name' => $s['model_name'],
        'qq_number' => $s['qq_number'],
        'role_name' => $s['role_name'],
        'created_at' => $s['created_at'],
        'created_by' => $s['created_by'] ?? null
    ];
}
json_response($result);
?>
