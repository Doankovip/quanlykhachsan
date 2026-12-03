<?php
require_once 'RoomDAL.php';

class RoomBLL {
    private $roomDAL;

    public function __construct($db) {
        $this->roomDAL = new RoomDAL($db);
    }

    public function getProcessedRooms() {
        $stmt = $this->roomDAL->readAllRooms();
        $rooms_arr = array();
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            // Định dạng tiền tệ VNĐ cho 3 loại giá
            $row['formatted_overnight'] = number_format($row['price_overnight'], 0, ',', '.') . ' VNĐ';
            $row['formatted_daily'] = number_format($row['price_daily'], 0, ',', '.') . ' VNĐ';
            $row['formatted_monthly'] = number_format($row['price_monthly'], 0, ',', '.') . ' VNĐ';
            
            // Tạo đường dẫn ảnh từ thư mục img/
            $img_name = !empty($row['image_url']) ? $row['image_url'] : 'default_room.jpg';
            $row['image_path'] = 'img/' . $img_name;
            
            $row['status_text'] = $row['is_available'] ? 'Trống' : 'Đang thuê';
            array_push($rooms_arr, $row);
        }
        return $rooms_arr;
    }

    public function addRoom($data) {
        if(!empty($data->room_number) && !empty($data->room_type)) {
            $img = !empty($data->image_url) ? $data->image_url : 'default_room.jpg';
            return $this->roomDAL->createRoom(
                $data->room_number, $data->room_type, 
                $data->price_overnight, $data->price_daily, $data->price_monthly, $img
            );
        }
        return false;
    }

    public function removeRoom($id) {
        return $this->roomDAL->deleteRoom($id);
    }
}
?>