<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
require_once 'Database.php';
require_once 'BookingDAL.php';

$database = new Database();
$db = $database->getConnection();
$bookingDAL = new BookingDAL($db);

$stmt = $bookingDAL->getUniqueCustomers();
$customers = array();
while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
    $row['last_booking'] = date("d/m/Y H:i", strtotime($row['last_booking']));
    array_push($customers, $row);
}
echo json_encode($customers);
?>