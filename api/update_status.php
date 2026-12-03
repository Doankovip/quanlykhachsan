<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST");
require_once 'Database.php';

$data = json_decode(file_get_contents("php://input"));
$db = (new Database())->getConnection();

if(isset($data->id) && isset($data->status)) {
    try {
        $db->beginTransaction();
        
        // 1. Cập nhật trạng thái phiếu thuê
        $stmt = $db->prepare("UPDATE phieuthue SET trangthai = ? WHERE maphieu = ?");
        $stmt->execute([$data->status, $data->id]);

        // 2. LOGIC ĐÓNG/MỞ PHÒNG THÔNG MINH
        $stmt2 = $db->prepare("SELECT maphong FROM phieuthue WHERE maphieu = ?");
        $stmt2->execute([$data->id]);
        $row = $stmt2->fetch(PDO::FETCH_ASSOC);
        
        if($row) {
            if($data->status === 'Đã hủy') {
                // Hủy đơn -> Phòng trống ngay
                $stmt3 = $db->prepare("UPDATE phong SET tinhtrangphong = 'Trống' WHERE maphong = ?");
                $stmt3->execute([$row['maphong']]);
            } else if ($data->status === 'Hoàn thành') {
                // Khách trả phòng -> Phòng chuyển sang Đang dọn dẹp
                $stmt3 = $db->prepare("UPDATE phong SET tinhtrangphong = 'Đang dọn dẹp' WHERE maphong = ?");
                $stmt3->execute([$row['maphong']]);
            } else if ($data->status === 'Chờ xác nhận' || $data->status === 'Đã xác nhận') {
                $stmt3 = $db->prepare("UPDATE phong SET tinhtrangphong = 'Đang thuê' WHERE maphong = ?");
                $stmt3->execute([$row['maphong']]);
            }
        }

        $db->commit();
        echo json_encode(["status" => "success", "message" => "Đã cập nhật trạng thái"]);
    } catch (Exception $e) {
        $db->rollBack();
        echo json_encode(["status" => "error", "message" => "Lỗi CSDL"]);
    }
}
?>