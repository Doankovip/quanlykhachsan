<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
require_once 'Database.php';

$data = json_decode(file_get_contents("php://input"));
$db = (new Database())->getConnection();

if(!empty($data->name) && !empty($data->email) && !empty($data->message)) {
    $stmt = $db->prepare("INSERT INTO tinnhan (tenkh, email, noidung) VALUES (?, ?, ?)");
    if($stmt->execute([$data->name, $data->email, $data->message])) {
        echo json_encode(["status" => "success", "message" => "Gửi tin nhắn thành công!"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Lỗi khi gửi tin nhắn."]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Vui lòng điền đủ thông tin."]);
}
?>