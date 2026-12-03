<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
require_once 'Database.php';

$data = json_decode(file_get_contents("php://input"));
$db = (new Database())->getConnection();

// Lấy giá của dịch vụ
$stmt = $db->prepare("SELECT dongia FROM dichvu WHERE madichvu = ?");
$stmt->execute([$data->service_id]);
$service = $stmt->fetch(PDO::FETCH_ASSOC);

if($service) {
    $total_service_price = $service['dongia'] * $data->quantity;

    // Thêm vào bảng chitietdichvu
    $stmt2 = $db->prepare("INSERT INTO chitietdichvu (maphieu, madichvu, soluong, thanhtien) VALUES (?, ?, ?, ?)");
    $stmt2->execute([$data->booking_id, $data->service_id, $data->quantity, $total_service_price]);

    // Cộng dồn tiền vào bảng hoadon
    $stmt3 = $db->prepare("UPDATE hoadon SET tongtiendichvu = tongtiendichvu + ?, tongphaitra = tongphaitra + ? WHERE maphieu = ?");
    $stmt3->execute([$total_service_price, $total_service_price, $data->booking_id]);

    echo json_encode(["status" => "success", "message" => "Thêm dịch vụ thành công!"]);
} else {
    echo json_encode(["status" => "error", "message" => "Không tìm thấy dịch vụ."]);
}
?>