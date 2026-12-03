<?php
require_once 'Database.php';
$data = json_decode(file_get_contents("php://input"));
$db = (new Database())->getConnection();

// Nếu Admin không nhập ảnh, dùng ảnh mặc định
$hinhanh = !empty($data->image_path) ? $data->image_path : 'img/default_room.jpg';

// Thêm cột hinhanh vào câu lệnh INSERT
$stmt = $db->prepare("INSERT INTO phong (tenphong, loaiphong, giaphong, hinhanh, tinhtrangphong) VALUES (?, ?, ?, ?, 'Trống')");

if($stmt->execute([$data->room_number, $data->room_type, $data->price, $hinhanh])) {
    echo json_encode(["status" => "success", "message" => "Thêm phòng thành công!"]);
} else {
    echo json_encode(["status" => "error", "message" => "Lỗi khi thêm phòng."]);
}
?>