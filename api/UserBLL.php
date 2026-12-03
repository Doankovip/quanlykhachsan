<?php
require_once 'UserDAL.php';

class UserBLL {
    private $userDAL;

    public function __construct($db) {
        $this->userDAL = new UserDAL($db);
    }

    public function authenticate($username, $password) {
        // ... (Giữ nguyên code hàm này như cũ)
        if(empty($username) || empty($password)) return false;
        $stmt = $this->userDAL->checkLogin($username, $password);
        if($stmt->rowCount() > 0) {
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            return array("status" => "success", "username" => $row['username'], "role" => $row['role']);
        }
        return array("status" => "error", "message" => "Sai tài khoản hoặc mật khẩu");
    }

    // THÊM MỚI: Logic Đăng ký tài khoản
   // SỬA LẠI: Thêm tham số $phone
    public function registerAccount($username, $password, $phone) {
        if(empty($username) || empty($password) || empty($phone)) {
            return array("status" => "error", "message" => "Vui lòng nhập đầy đủ thông tin.");
        }
        if($this->userDAL->checkUsernameExists($username)) {
            return array("status" => "error", "message" => "Tên đăng nhập này đã tồn tại!");
        }
        // Gọi hàm createUser kèm $phone
        if($this->userDAL->createUser($username, $password, $phone)) {
            return array("status" => "success", "message" => "Đăng ký thành công! Bạn có thể đăng nhập ngay.");
        }
        return array("status" => "error", "message" => "Đã có lỗi xảy ra khi đăng ký.");
    }

// THÊM MỚI: Trả về mảng danh sách người dùng cho API
    public function getAllUsers() {
        $stmt = $this->userDAL->getAllUsers();
        $users_arr = array();
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            array_push($users_arr, $row);
        }
        return $users_arr;
    }


}
?>