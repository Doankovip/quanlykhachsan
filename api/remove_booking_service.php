<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST");
require_once 'Database.php';

$data = json_decode(file_get_contents("php://input"));
$db = (new Database())->getConnection();

if(isset($data->bs_id) && isset($data->booking_id) && isset($data->price)) {
    try {
        $db->beginTransaction();
        
        // 1. Trừ tiền khỏi tổng hóa đơn
        $stmt1 = $db->prepare("UPDATE hoadon SET tongtiendichvu = tongtiendichvu - ?, tongphaitra = tongphaitra - ? WHERE maphieu = ?");
        $stmt1->execute([$data->price, $data->price, $data->booking_id]);

        // 2. Xóa dịch vụ khỏi bảng chitietdichvu
        $stmt2 = $db->prepare("DELETE FROM chitietdichvu WHERE madichvu = ? AND maphieu = ?");
        $stmt2->execute([$data->bs_id, $data->booking_id]);

        $db->commit();
        echo json_encode(["status" => "success", "message" => "Đã xóa dịch vụ!"]);
    } catch (Exception $e) {
        $db->rollBack();
        echo json_encode(["status" => "error", "message" => "Lỗi CSDL khi xóa."]);
    }
}
?>