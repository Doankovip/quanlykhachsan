<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
require_once 'Database.php';
require_once 'BookingBLL.php';

$database = new Database();
$db = $database->getConnection();
$bookingBLL = new BookingBLL($db);

$role = isset($_GET['role']) ? $_GET['role'] : 'admin';
$username = isset($_GET['username']) ? $_GET['username'] : '';

$result = $bookingBLL->getBookingList($role, $username);
echo json_encode($result);
?>