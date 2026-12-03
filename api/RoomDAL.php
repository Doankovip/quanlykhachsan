<?php
class RoomDAL {
    private $conn;

    public function __construct($db) {
        $this->conn = $db;
    }

    public function readAllRooms() {
        // Lấy đầy đủ các cột bao gồm 3 loại giá và image_url
        $query = "SELECT id, room_number, room_type, price_overnight, price_daily, price_monthly, is_available, image_url FROM rooms";
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        return $stmt;
    }

    public function createRoom($room_number, $room_type, $p_overnight, $p_daily, $p_monthly, $image_url) {
        $query = "INSERT INTO rooms (room_number, room_type, price_overnight, price_daily, price_monthly, image_url, is_available) 
                  VALUES (:room_number, :room_type, :p_overnight, :p_daily, :p_monthly, :image_url, 1)";
        $stmt = $this->conn->prepare($query);
        return $stmt->execute([
            ':room_number' => $room_number,
            ':room_type' => $room_type,
            ':p_overnight' => $p_overnight,
            ':p_daily' => $p_daily,
            ':p_monthly' => $p_monthly,
            ':image_url' => $image_url
        ]);
    }

    public function deleteRoom($id) {
        $query = "DELETE FROM rooms WHERE id = :id";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':id', $id);
        return $stmt->execute();
    }
}
?>