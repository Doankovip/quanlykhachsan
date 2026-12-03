<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
require_once 'Database.php';

$db = (new Database())->getConnection();
$data = json_decode(file_get_contents("php://input"));

if(isset($data->id)) {
    // Đổi trạng thái thành Chờ hủy để Admin xét duyệt
    $stmt = $db->prepare("UPDATE phieuthue SET trangthai = 'Chờ hủy' WHERE maphieu = ?");
    if($stmt->execute([$data->id])) {
        echo json_encode(["status" => "success", "message" => "Đã gửi yêu cầu hủy phòng đến Quản lý!"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Lỗi hệ thống."]);
    }
}
?>