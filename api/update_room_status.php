<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
require_once 'Database.php';

$data = json_decode(file_get_contents("php://input"));
$db = (new Database())->getConnection();

if(isset($data->id) && isset($data->status)) {
    $stmt = $db->prepare("UPDATE phong SET tinhtrangphong = ? WHERE maphong = ?");
    if($stmt->execute([$data->status, $data->id])) {
        echo json_encode(["status" => "success", "message" => "Cập nhật trạng thái phòng thành công!"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Lỗi hệ thống."]);
    }
}
?>