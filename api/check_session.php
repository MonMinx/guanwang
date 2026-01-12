<?php
require_once 'config.php';

if (isset($_SESSION['user_id'])) {
    json_response(['is_login' => true, 'username' => $_SESSION['username'], 'role' => $_SESSION['role']]);
}
json_response(['is_login' => false]);
?>
