<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
require_once 'Database.php';

$booking_id = $_GET['booking_id'] ?? 0;

if ($booking_id > 0) {
    $db = (new Database())->getConnection();
    // Kết nối bảng chitietdichvu và dichvu
    $stmt = $db->prepare("SELECT c.madichvu AS bs_id, d.tendichvu AS service_name, c.soluong AS quantity, c.thanhtien AS price 
                          FROM chitietdichvu c 
                          JOIN dichvu d ON c.madichvu = d.madichvu 
                          WHERE c.maphieu = ?");
    $stmt->execute([$booking_id]);
    echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
} else {
    echo json_encode([]);
}
?>