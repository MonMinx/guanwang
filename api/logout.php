<?php
require_once 'config.php';
session_destroy();
json_response(['message' => '已退出']);
?>
