<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
require_once 'Database.php';

try {
    $db = (new Database())->getConnection();
    // Thêm cột hinhanh vào SELECT
    $stmt = $db->prepare("SELECT 
        maphong AS id, 
        tenphong AS room_number, 
        loaiphong AS room_type, 
        giaphong AS price_overnight,
        giaphong AS price_daily,
        tinhtrangphong,
        hinhanh AS image_path
    FROM phong ORDER BY tenphong ASC");
    
    $stmt->execute();
    $rooms = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($rooms as &$room) {
        $room['formatted_overnight'] = number_format($room['price_overnight'], 0, ',', '.') . ' VNĐ';
        $room['is_available'] = ($room['tinhtrangphong'] === 'Trống') ? 1 : 0;
        // Nếu trong DB không có ảnh thì dùng ảnh mặc định
        if(empty($room['image_path'])) $room['image_path'] = 'img/default_room.jpg';
    }
    
    echo json_encode($rooms);
} catch (Exception $e) {
    echo json_encode(["error" => "Lỗi PHP: " . $e->getMessage()]);
}
?>