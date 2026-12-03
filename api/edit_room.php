<?php
require_once 'Database.php';
$data = json_decode(file_get_contents("php://input"));
$db = (new Database())->getConnection();

$hinhanh = !empty($data->image_path) ? $data->image_path : 'img/default_room.jpg';

// Thêm cập nhật cột hinhanh vào câu lệnh UPDATE
$stmt = $db->prepare("UPDATE phong SET tenphong=?, loaiphong=?, giaphong=?, hinhanh=? WHERE maphong=?");

if($stmt->execute([$data->room_number, $data->room_type, $data->price, $hinhanh, $data->id])) {
    echo json_encode(["status" => "success", "message" => "Cập nhật phòng thành công!"]);
} else {
    echo json_encode(["status" => "error", "message" => "Lỗi khi cập nhật phòng."]);
}
?>