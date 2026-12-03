<?php
require_once 'Database.php';
$data = json_decode(file_get_contents("php://input"));
$db = (new Database())->getConnection();

$check = $db->prepare("SELECT COUNT(*) FROM phieuthue WHERE maphong = ?");
$check->execute([$data->id]);
if($check->fetchColumn() > 0) {
    echo json_encode(["status" => "error", "message" => "KHÔNG THỂ XÓA: Phòng đã từng được đặt."]);
    exit;
}

$stmt = $db->prepare("DELETE FROM phong WHERE maphong=?");
if($stmt->execute([$data->id])) {
    echo json_encode(["status" => "success", "message" => "Đã xóa phòng thành công!"]);
}
?>