<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST");

require_once 'Database.php';
require_once 'UserBLL.php';

$database = new Database();
$db = $database->getConnection();
$userBLL = new UserBLL($db);

$data = json_decode(file_get_contents("php://input"));

// Gọi hàm đăng ký và trả kết quả về cho JS
// Cập nhật dòng này để truyền thêm số điện thoại
$phone = isset($data->phone) ? $data->phone : '';
$result = $userBLL->registerAccount($data->username, $data->password, $phone);
echo json_encode($result);
?>