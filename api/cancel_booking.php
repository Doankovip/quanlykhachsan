<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST");
require_once 'Database.php';
require_once 'BookingDAL.php';

$database = new Database();
$db = $database->getConnection();
$bookingDAL = new BookingDAL($db);
$data = json_decode(file_get_contents("php://input"));

if($bookingDAL->cancelBooking($data->id)) {
    echo json_encode(array("status" => "success", "message" => "Đã hủy lượt đặt phòng và cập nhật lại trạng thái phòng!"));
} else {
    echo json_encode(array("status" => "error", "message" => "Lỗi hệ thống khi hủy."));
}
?>