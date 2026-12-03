<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
require_once 'Database.php';

$data = json_decode(file_get_contents("php://input"));

if(isset($data->username) && isset($data->password)) {
    try {
        $db = (new Database())->getConnection();
        
        // SỬ DỤNG BẢNG MỚI: nguoidung, với các cột: tennguoidung, matkhau
        $stmt = $db->prepare("SELECT * FROM nguoidung WHERE tennguoidung = ? AND matkhau = ?");
        $stmt->execute([$data->username, $data->password]);
        
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if($user) {
            // Ép ngược lại key tiếng Anh để Javascript ở giao diện vẫn đọc được bình thường
            echo json_encode([
                "status" => "success", 
                "role" => $user['vaitro'], 
                "username" => $user['tennguoidung']
            ]);
        } else {
            echo json_encode(["status" => "error", "message" => "Sai tài khoản hoặc mật khẩu!"]);
        }
    } catch (Exception $e) {
        // Báo lỗi chi tiết nếu CSDL có vấn đề
        echo json_encode(["status" => "error", "message" => "Lỗi CSDL: " . $e->getMessage()]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Vui lòng nhập đủ thông tin!"]);
}
?>