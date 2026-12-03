<?php
class UserDAL {
    private $conn;

    public function __construct($db) {
        $this->conn = $db;
    }

    public function checkLogin($username, $password) {
        // Dùng AS để dịch manguoidung -> id, tennguoidung -> username
        $query = "SELECT manguoidung AS id, tennguoidung AS username, vaitro AS role FROM nguoidung WHERE tennguoidung = :username AND matkhau = :password";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':username', $username);
        $stmt->bindParam(':password', $password);
        $stmt->execute();
        return $stmt;
    }

    public function checkUsernameExists($username) {
        $query = "SELECT manguoidung FROM nguoidung WHERE tennguoidung = :username";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':username', $username);
        $stmt->execute();
        return $stmt->rowCount() > 0;
    }

    public function createUser($username, $password, $phone) {
        // Đẩy tạm sđt vào cột hoten vì sơ đồ lớp nguoidung không có trường sdt
        $query = "INSERT INTO nguoidung (tennguoidung, matkhau, hoten, vaitro) VALUES (:username, :password, :phone, 'user')";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':username', $username);
        $stmt->bindParam(':password', $password);
        $stmt->bindParam(':phone', $phone); 
        return $stmt->execute();
    }

    public function getAllUsers() {
        $query = "SELECT manguoidung AS id, tennguoidung AS username, hoten AS phone, vaitro AS role FROM nguoidung ORDER BY manguoidung DESC";
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        return $stmt;
    }
}
?>