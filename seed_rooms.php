<?php
require_once 'api/Database.php';
$database = new Database();
$db = $database->getConnection();

$room_configs = [
    1 => ['type' => 'Phòng Tiêu chuẩn (Standard)', 'o' => 300000],
    2 => ['type' => 'Phòng Đơn (Single)',         'o' => 400000],
    3 => ['type' => 'Phòng Đôi (Double)',         'o' => 600000],
    4 => ['type' => 'Phòng Gia đình (Family)',    'o' => 900000],
    5 => ['type' => 'Phòng VIP',                  'o' => 1500000]
];

try {
    $db->beginTransaction();
    $db->exec("SET FOREIGN_KEY_CHECKS = 0;");
    $db->exec("TRUNCATE TABLE phong");
    $db->exec("SET FOREIGN_KEY_CHECKS = 1;");

    $query = "INSERT INTO phong (tenphong, loaiphong, giaphong, tinhtrangphong) VALUES (?, ?, ?, 'Trống')";
    $stmt = $db->prepare($query);

    for ($floor = 1; $floor <= 5; $floor++) {
        $c = $room_configs[$floor];
        for ($i = 1; $i <= 30; $i++) {
            $room_no = $floor . sprintf("%02d", $i);
            $stmt->execute([$room_no, $c['type'], $c['o']]);
        }
    }
    
    $db->commit();
    echo "🎉 Đã tạo lại 150 phòng thành công vào bảng Tiếng Việt!";
} catch (Exception $e) { $db->rollBack(); echo "Lỗi: " . $e->getMessage(); }
?>