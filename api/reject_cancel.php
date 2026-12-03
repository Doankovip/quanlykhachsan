<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
require_once 'Database.php';

$db = (new Database())->getConnection();
$data = json_decode(file_get_contents("php://input"));

if(isset($data->id)) {
    // Trả trạng thái về Đã xác nhận trong bảng phieuthue
    $stmt = $db->prepare("UPDATE phieuthue SET trangthai = 'Đã xác nhận' WHERE maphieu = ?");
    if($stmt->execute([$data->id])) {
        echo json_encode(["status" => "success", "message" => "Đã từ chối yêu cầu hủy phòng!"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Lỗi hệ thống."]);
    }
}
?>