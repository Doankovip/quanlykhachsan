<?php
class BookingDAL {
    private $conn;

    public function __construct($db) {
        $this->conn = $db;
    }

    private function insertBooking($room_id, $customer_name, $phone, $check_in, $check_out, $payment_method = 'cash', $total_price = 0) {
        // ĐÃ THÊM CỘT ngaytra
        $query1 = "INSERT INTO phieuthue (maphong, ngaynhan, ngaytra, hinhthuc, trangthai, tenkh, sdtKH) 
                   VALUES (:maphong, :ngaynhan, :ngaytra, :hinhthuc, 'Chờ xác nhận', :tenkh, :sdtKH)";
        $stmt1 = $this->conn->prepare($query1);
        $stmt1->execute([
            ':maphong' => $room_id, 
            ':ngaynhan' => $check_in, 
            ':ngaytra' => $check_out, // Truyền ngày trả
            ':hinhthuc' => $payment_method, 
            ':tenkh' => $customer_name,
            ':sdtKH' => $phone
        ]);
        
        $booking_id = $this->conn->lastInsertId();

        // Khóa phòng
        $stmt2 = $this->conn->prepare("UPDATE phong SET tinhtrangphong = 'Đã đặt' WHERE maphong = :room_id");
        $stmt2->execute([':room_id' => $room_id]);

        // Tạo Hóa đơn
        $stmt3 = $this->conn->prepare("INSERT INTO hoadon (maphieu, tongtienphong, tongphaitra) VALUES (:maphieu, :tongtien, :tongtien)");
        $stmt3->execute([':maphieu' => $booking_id, ':tongtien' => $total_price]);
    }

    public function createBooking($room_id, $customer_name, $phone, $check_in, $check_out, $payment_method = 'cash', $total_price = 0) {
        try {
            $this->conn->beginTransaction();
            $this->insertBooking($room_id, $customer_name, $phone, $check_in, $check_out, $payment_method, $total_price);
            $this->conn->commit();
            return true;
        } catch (Exception $e) { $this->conn->rollBack(); return false; }
    }

    public function bookMultipleRooms($room_ids, $customer_name, $phone, $check_in, $check_out, $payment_method = 'cash', $total_price = 0) {
        try {
            $this->conn->beginTransaction();
            // Chia đều tiền cho các phòng (để lưu vào hóa đơn từng phòng)
            $price_per_room = count($room_ids) > 0 ? $total_price / count($room_ids) : 0;
            
            foreach ($room_ids as $room_id) {
                $this->insertBooking($room_id, $customer_name, $phone, $check_in, $check_out, $payment_method, $price_per_room); 
            }
            $this->conn->commit();
            return true;
        } catch (Exception $e) { 
            $this->conn->rollBack(); 
            return false; 
        }
    }

    public function getAllBookings($role = 'admin', $username = '') {
        $query = "SELECT 
                    p.maphieu AS id, 
                    r.tenphong AS room_number, 
                    p.tenkh AS customer_name, 
                    p.sdtKH AS phone, 
                    p.ngaynhan AS check_in, 
                    p.ngaytra AS check_out, 
                    p.hinhthuc AS payment_method, 
                    h.tongphaitra AS total_price, 
                    p.ngaydatphong AS created_at, 
                    0 AS cancel_request, 
                    p.trangthai AS status 
                  FROM phieuthue p 
                  JOIN phong r ON p.maphong = r.maphong
                  LEFT JOIN hoadon h ON p.maphieu = h.maphieu";
                  
        if ($role === 'user') { $query .= " WHERE p.tenkh = :username"; }
        $query .= " ORDER BY p.ngaydatphong DESC";
        
        $stmt = $this->conn->prepare($query);
        if ($role === 'user') { $stmt->bindParam(':username', $username); }
        $stmt->execute();
        return $stmt;
    }

    public function cancelBooking($booking_id) {
        try {
            $this->conn->beginTransaction();
            $stmt = $this->conn->prepare("SELECT maphong FROM phieuthue WHERE maphieu = :id");
            $stmt->execute([':id' => $booking_id]);
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            if($row) {
                $this->conn->prepare("DELETE FROM phieuthue WHERE maphieu = :id")->execute([':id' => $booking_id]);
                $this->conn->prepare("UPDATE phong SET tinhtrangphong = 'Trống' WHERE maphong = :rid")->execute([':rid' => $row['maphong']]);
            }
            $this->conn->commit();
            return true;
        } catch (Exception $e) { $this->conn->rollBack(); return false; }
    }
}
?>