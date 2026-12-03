<?php
require_once 'BookingDAL.php';

class BookingBLL {
    private $bookingDAL;

    public function __construct($db) {
        $this->bookingDAL = new BookingDAL($db);
    }

   public function bookRoom($data) {
        if(empty($data->room_id) || empty($data->customer_name) || empty($data->phone) || empty($data->check_in) || empty($data->check_out)) {
            return array("status" => "error", "message" => "Vui lòng điền đầy đủ thông tin!");
        }
        if($data->check_in >= $data->check_out) {
            return array("status" => "error", "message" => "Ngày trả phòng phải sau ngày nhận phòng!");
        }
        
        $payment = isset($data->payment_method) ? $data->payment_method : 'vnpay';
        $total = isset($data->total_price) ? $data->total_price : 0;

        if($this->bookingDAL->createBooking($data->room_id, $data->customer_name, $data->phone, $data->check_in, $data->check_out, $payment, $total)) {
            return array("status" => "success", "message" => "Đặt phòng thành công!");
        } else {
            return array("status" => "error", "message" => "Lỗi hệ thống, không thể đặt phòng.");
        }
    }

    // BỔ SUNG: Hàm xử lý mảng đặt nhiều phòng
    public function bookMultipleRooms($data) {
        if(empty($data->room_ids) || empty($data->customer_name) || empty($data->phone) || empty($data->check_in) || empty($data->check_out)) {
            return array("status" => "error", "message" => "Vui lòng điền đầy đủ thông tin!");
        }
        if($data->check_in >= $data->check_out) {
            return array("status" => "error", "message" => "Ngày trả phòng phải sau ngày nhận phòng!");
        }
        if($this->bookingDAL->bookMultipleRooms($data->room_ids, $data->customer_name, $data->phone, $data->check_in, $data->check_out)) {
            return array("status" => "success", "message" => "Tuyệt vời! Đã đặt thành công " . count($data->room_ids) . " phòng!");
        } else {
            return array("status" => "error", "message" => "Lỗi hệ thống, không thể đặt nhiều phòng.");
        }
    }

    public function getBookingList($role, $username) {
        $stmt = $this->bookingDAL->getAllBookings($role, $username);
        $bookings_arr = array();
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $row['check_in'] = date("d/m/Y", strtotime($row['check_in']));
            $row['check_out'] = date("d/m/Y", strtotime($row['check_out']));
            $row['created_at'] = date("d/m/Y H:i", strtotime($row['created_at']));
            array_push($bookings_arr, $row);
        }
        return $bookings_arr;
    }
}
?>