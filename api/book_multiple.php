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

if(empty($data->room_ids) || count($data->room_ids) === 0) {
    echo json_encode(array("status" => "error", "message" => "Chưa chọn phòng nào!"));
    exit;
}

// Nhận thêm phương thức thanh toán và tổng tiền từ JS gửi lên
$payment = isset($data->payment_method) ? $data->payment_method : 'cash';
$total_price = isset($data->total_price) ? $data->total_price : 0;

// Truyền đủ 7 tham số vào hàm
if($bookingDAL->bookMultipleRooms($data->room_ids, $data->customer_name, $data->phone, $data->check_in, $data->check_out, $payment, $total_price)) {
    echo json_encode(array("status" => "success", "message" => "Đã đặt " . count($data->room_ids) . " phòng thành công!"));
} else {
    echo json_encode(array("status" => "error", "message" => "Lỗi CSDL: Không thể lưu thông tin đặt phòng."));
}
?>