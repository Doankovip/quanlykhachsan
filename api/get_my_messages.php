<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
require_once 'Database.php';

$email = $_GET['email'] ?? '';

if (!empty($email)) {
    $db = (new Database())->getConnection();
    // Sắp xếp ASC để tin nhắn cũ hiện trước, tin mới hiện sau (giống khung chat)
    $stmt = $db->prepare("SELECT matinnhan AS id, noidung AS message, ngaygui AS date, phanhoi AS reply, trangthai AS status FROM tinnhan WHERE email = ? ORDER BY ngaygui ASC");
    $stmt->execute([$email]);
    echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
} else {
    echo json_encode([]);
}
?>