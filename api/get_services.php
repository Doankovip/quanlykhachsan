<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
require_once 'Database.php';

$db = (new Database())->getConnection();
$stmt = $db->query("SELECT madichvu as id, tendichvu as service_name, dongia as price FROM dichvu ORDER BY tendichvu ASC");
echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
?>