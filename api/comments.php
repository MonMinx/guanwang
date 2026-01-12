<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $stmt = $db->query("SELECT * FROM guestbook ORDER BY timestamp DESC");
    $comments = $stmt->fetchAll();
    $result = [];
    foreach ($comments as $c) {
        $result[] = [
            'user' => $c['username'],
            'content' => $c['content'],
            'time' => date('Y-m-d', strtotime($c['timestamp']))
        ];
    }
    json_response($result);
}

if ($method === 'POST') {
    $data = get_json_input();
    $username = isset($_SESSION['username']) ? $_SESSION['username'] : "匿名";
    $content = $data['content'] ?? '';

    $stmt = $db->prepare("INSERT INTO guestbook (username, content) VALUES (?, ?)");
    $stmt->execute([$username, $content]);
    json_response(['message' => 'OK']);
}
?>
