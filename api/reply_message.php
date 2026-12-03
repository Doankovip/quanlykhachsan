<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
require_once 'Database.php';

$data = json_decode(file_get_contents("php://input"));
$db = (new Database())->getConnection();

if(isset($data->id) && isset($data->reply)) {
    $stmt = $db->prepare("UPDATE tinnhan SET phanhoi = ?, trangthai = 'Đã trả lời' WHERE matinnhan = ?");
    if($stmt->execute([$data->reply, $data->id])) {
        echo json_encode(["status" => "success", "message" => "Đã gửi phản hồi!"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Lỗi hệ thống."]);
    }
}
?>