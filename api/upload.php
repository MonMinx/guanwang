<?php
require_once 'config.php';
$user = check_login();

if (!isset($_FILES['file'])) {
    json_response(['message' => '无文件'], 400);
}

$file = $_FILES['file'];
$ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
$allowed = ['png', 'jpg', 'jpeg', 'gif', 'webp'];

if (!in_array($ext, $allowed)) {
    json_response(['message' => '格式不支持'], 400);
}

$filename = uniqid() . '.' . $ext; // Keep original ext for simplicity, or force jpg if we process
$destination = UPLOAD_FOLDER . '/' . $filename;

// Image processing (Resizing) using GD if available
$processed = false;
if (extension_loaded('gd')) {
    try {
        list($width, $height) = getimagesize($file['tmp_name']);
        if ($width) {
            $max_width = 1920;
            if ($width > $max_width) {
                $ratio = $max_width / $width;
                $new_height = intval($height * $ratio);

                $src = null;
                switch($ext) {
                    case 'jpg': case 'jpeg': $src = imagecreatefromjpeg($file['tmp_name']); break;
                    case 'png': $src = imagecreatefrompng($file['tmp_name']); break;
                    case 'gif': $src = imagecreatefromgif($file['tmp_name']); break;
                    case 'webp': $src = imagecreatefromwebp($file['tmp_name']); break;
                }

                if ($src) {
                    $dst = imagecreatetruecolor($max_width, $new_height);
                    imagecopyresampled($dst, $src, 0, 0, 0, 0, $max_width, $new_height, $width, $height);

                    // Always save as JPG for consistency or keep format?
                    // Python code saved as JPG. Let's force JPG for resized.
                    $filename = uniqid() . '.jpg';
                    $destination = UPLOAD_FOLDER . '/' . $filename;
                    imagejpeg($dst, $destination, 85);
                    imagedestroy($src);
                    imagedestroy($dst);
                    $processed = true;
                }
            }
        }
    } catch (Exception $e) {
        // Fallback to move_uploaded_file
    }
}

if (!$processed) {
    if (!move_uploaded_file($file['tmp_name'], $destination)) {
        json_response(['message' => '保存失败'], 500);
    }
}

$url = '/static/uploads/' . $filename;
$type = $_POST['type'] ?? '';

if ($type === 'gallery') {
    $category = $_POST['category'] ?? 'general';
    $stmt = $db->prepare("INSERT INTO photo (filename, uploader_id, uploader_name, status, category) VALUES (?, ?, ?, 'pending', ?)");
    $stmt->execute([$filename, $user['id'], $user['username'], $category]);
    json_response(['message' => '上传成功，待审核', 'url' => $url]);
}

json_response(['message' => '上传成功', 'url' => $url]);
?>
