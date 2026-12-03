<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST");

require_once 'Database.php';
require_once 'BookingBLL.php';

$database = new Database();
$db = $database->getConnection();
$bookingBLL = new BookingBLL($db);

$data = json_decode(file_get_contents("php://input"));

$result = $bookingBLL->bookRoom($data);
echo json_encode($result);
?>