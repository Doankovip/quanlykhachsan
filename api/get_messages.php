<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
require_once 'Database.php';

$db = (new Database())->getConnection();
$stmt = $db->query("SELECT matinnhan AS id, tenkh AS name, email, noidung AS message, ngaygui AS date, phanhoi AS reply, trangthai AS status FROM tinnhan ORDER BY ngaygui DESC");
echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
?>