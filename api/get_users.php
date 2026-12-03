<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
require_once 'Database.php';

try {
    $db = (new Database())->getConnection();
    // Chuyển đổi tên cột từ Tiếng Việt sang Tiếng Anh để Giao diện hiển thị được
    $stmt = $db->prepare("SELECT manguoidung AS id, tennguoidung AS username, hoten AS full_name, vaitro AS role, email FROM nguoidung ORDER BY vaitro ASC, manguoidung DESC");
    $stmt->execute();
    echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
} catch (Exception $e) {
    echo json_encode([]); 
}
?>