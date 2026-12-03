<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
require_once 'Database.php';

$db = (new Database())->getConnection();

$query = "SELECT 
            (SELECT COUNT(*) FROM phong) as total_rooms,
            (SELECT COUNT(*) FROM phong WHERE tinhtrangphong = 'Trống') as available_rooms,
            (SELECT COUNT(*) FROM phong WHERE tinhtrangphong != 'Trống') as occupied_rooms,
            (SELECT COUNT(DISTINCT sdtKH) FROM phieuthue) as total_customers";
$stmt = $db->prepare($query);
$stmt->execute();
echo json_encode($stmt->fetch(PDO::FETCH_ASSOC));
?>