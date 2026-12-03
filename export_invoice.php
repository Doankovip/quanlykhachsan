<?php
require_once 'api/Database.php';

$id = $_GET['id'] ?? 0;
$strategy_type = $_GET['strategy'] ?? 'thuong'; 

$db = (new Database())->getConnection();

$query = "SELECT p.maphieu AS id, p.tenkh AS customer_name, p.sdtKH AS phone, 
                 r.tenphong AS room_number, r.giaphong AS price_overnight, 
                 p.ngaynhan AS check_in, p.ngaytra AS check_out, 
                 p.hinhthuc AS payment_method, h.tongphaitra AS total_price 
          FROM phieuthue p 
          JOIN phong r ON p.maphong = r.maphong 
          LEFT JOIN hoadon h ON p.maphieu = h.maphieu 
          WHERE p.maphieu = ?";
$stmt = $db->prepare($query);
$stmt->execute([$id]);
$booking = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$booking) { die("Không tìm thấy đơn đặt phòng!"); }

$stmt_srv = $db->prepare("SELECT d.tendichvu AS service_name, c.soluong AS quantity, c.thanhtien AS price 
                          FROM chitietdichvu c 
                          JOIN dichvu d ON c.madichvu = d.madichvu 
                          WHERE c.maphieu = ?");
$stmt_srv->execute([$id]);
$services = $stmt_srv->fetchAll(PDO::FETCH_ASSOC);

interface IChienLuocGia {
    public function tinhTienPhong($soNgay, $giaGoc);
    public function tenChiTiet();
}

class GiaNgayThuong implements IChienLuocGia {
    public function tinhTienPhong($soNgay, $giaGoc) { return $soNgay * $giaGoc; }
    public function tenChiTiet() { return "Giá thực tế khách đặt (Đã áp KM nếu có)"; }
}

class GiaNgayLe implements IChienLuocGia {
    public function tinhTienPhong($soNgay, $giaGoc) { return ($soNgay * $giaGoc) * 1.2; }
    public function tenChiTiet() { return "Giá ngày lễ (Phụ thu 20%)"; }
}

class GiaKhachTour implements IChienLuocGia {
    public function tinhTienPhong($soNgay, $giaGoc) { return ($soNgay * $giaGoc) * 0.9; }
    public function tenChiTiet() { return "Giá khách đi Tour (Giảm 10%)"; }
}

class GiaTheoMua implements IChienLuocGia {
    public function tinhTienPhong($soNgay, $giaGoc) { return ($soNgay * $giaGoc) * 0.85; }
    public function tenChiTiet() { return "Giá ưu đãi theo mùa (Giảm 15%)"; }
}

class XuLyThanhToan {
    private $chienLuoc;
    public function setChienLuoc(IChienLuocGia $chienLuoc) { $this->chienLuoc = $chienLuoc; }
    public function tinhToan($soNgay, $giaGoc) { return $this->chienLuoc->tinhTienPhong($soNgay, $giaGoc); }
    public function getTenChienLuoc() { return $this->chienLuoc->tenChiTiet(); }
}

$checkin = new DateTime($booking['check_in']);
$checkout = new DateTime($booking['check_out']);
$days = $checkin->diff($checkout)->days;
if ($days == 0) $days = 1;

$tongTienDichVu = 0;
foreach($services as $srv) { $tongTienDichVu += $srv['price']; }

$tienPhongThucTe = $booking['total_price'] - $tongTienDichVu;
if ($tienPhongThucTe < 0) $tienPhongThucTe = 0;

$giaGoc = $tienPhongThucTe / $days; 

$thanhToan = new XuLyThanhToan();

switch ($strategy_type) {
    case 'le': $thanhToan->setChienLuoc(new GiaNgayLe()); break;
    case 'tour': $thanhToan->setChienLuoc(new GiaKhachTour()); break;
    case 'mua': $thanhToan->setChienLuoc(new GiaTheoMua()); break;
    default: $thanhToan->setChienLuoc(new GiaNgayThuong()); break;
}

$tienPhongApdungStrategy = $thanhToan->tinhToan($days, $giaGoc);
$tongCongFinal = $tienPhongApdungStrategy + $tongTienDichVu;

$pay_method = isset($booking['payment_method']) ? strtoupper($booking['payment_method']) : 'VNPAY';
if ($pay_method == 'CASH') $pay_method = 'TIỀN MẶT';
?>

<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <title>Hóa đơn - <?php echo $booking['room_number']; ?></title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <style>
        body { font-family: 'Arial', sans-serif; padding: 40px; color: #333; background: #f8fafc; }
        .invoice-box { max-width: 800px; margin: auto; border: 1px solid #eee; padding: 30px; background: white; box-shadow: 0 4px 15px rgba(0, 0, 0, 0.05); border-radius: 8px;}
        .header { display: flex; justify-content: space-between; border-bottom: 2px solid #4f46e5; padding-bottom: 20px; }
        .hotel-info h2 { color: #4f46e5; margin: 0; font-size: 28px;}
        .table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        .table th, .table td { padding: 12px; border-bottom: 1px solid #e2e8f0; text-align: left; }
        .table th { background: #f1f5f9; color: #475569; font-weight: 600; }
        .total { text-align: right; margin-top: 30px; font-size: 22px; font-weight: bold; color: #ef4444; border-top: 2px dashed #cbd5e1; padding-top: 15px; }
        
        .strategy-panel { max-width: 800px; margin: 0 auto 20px auto; padding: 15px; background: #e0e7ff; border-radius: 8px; border: 1px solid #c7d2fe; display: flex; justify-content: space-between; align-items: center; }
        .strategy-panel select { padding: 8px 12px; border-radius: 4px; border: 1px solid #a5b4fc; outline: none; font-weight: 600; color: #4338ca;}
        
        .qr-payment { text-align: center; margin-top: 40px; page-break-inside: avoid; }
        .qr-payment img { width: 160px; height: 160px; object-fit: contain; border: 2px solid #e2e8f0; border-radius: 8px; padding: 8px; background: white; }
        
        @media print { 
            body { background: white; padding: 0; }
            .invoice-box { box-shadow: none; border: none; }
            .no-print { display: none !important; } 
        }
    </style>
</head>
<body>
    
    <div class="strategy-panel no-print">
        <div>
            <strong style="color: #4338ca;"><i class="fa-solid fa-code"></i> Demo Strategy Pattern</strong><br>
            <span style="font-size: 13px; color: #4f46e5;">Thay đổi chiến lược giá để xem thuật toán tự động tính toán lại hóa đơn.</span>
        </div>
        <div style="display: flex; gap: 10px;">
            <select id="strategySelector" onchange="changeStrategy(this.value)">
                <option value="thuong" <?php if($strategy_type=='thuong') echo 'selected'; ?>>Ngày thường (Mặc định)</option>
                <option value="le" <?php if($strategy_type=='le') echo 'selected'; ?>>Ngày Lễ (+20%)</option>
                <option value="tour" <?php if($strategy_type=='tour') echo 'selected'; ?>>Khách Tour (-10%)</option>
                <option value="mua" <?php if($strategy_type=='mua') echo 'selected'; ?>>Theo mùa (-15%)</option>
            </select>
            <button onclick="window.print()" style="padding: 8px 15px; background: #10b981; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: bold;"><i class="fa-solid fa-print"></i> In Hóa Đơn</button>
        </div>
    </div>

    <div class="invoice-box">
        <div class="header">
            <div class="hotel-info">
                <h2><i class="fa-solid fa-hotel"></i> DPN HOTEL</h2>
                <p>Địa chỉ: 123 Đường ABC, Quận 1, TP.HCM</p>
                <p>Điện thoại: 0123.456.789</p>
            </div>
            <div class="invoice-meta" style="text-align: right;">
                <h3 style="color: #1e293b;">HÓA ĐƠN THANH TOÁN</h3>
                <p>Mã đơn: <strong>#BK-<?php echo $booking['id']; ?></strong></p>
                <p>Ngày in: <?php echo date('d/m/Y H:i'); ?></p>
            </div>
        </div>

        <div style="margin-top: 25px; display: flex; justify-content: space-between;">
            <div>
                <p><strong>Khách hàng:</strong> <?php echo $booking['customer_name']; ?></p>
                <p><strong>Số điện thoại:</strong> <?php echo $booking['phone'] ?? 'Chưa cung cấp'; ?></p>
            </div>
            <div style="text-align: right;">
                <p><strong>Phương thức TT:</strong> <span style="font-weight:bold; color: #3b82f6;"><?php echo $pay_method; ?></span></p>
            </div>
        </div>

        <table class="table">
            <thead>
                <tr>
                    <th>Mô tả chi tiết</th>
                    <th style="text-align: center;">Thông số</th>
                    <th style="text-align: right;">Thành tiền</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td>
                        Tiền thuê phòng <strong><?php echo $booking['room_number']; ?></strong><br>
                        <small style="color: #64748b;">(Đơn giá: <?php echo number_format($giaGoc, 0, ',', '.'); ?>đ / đêm)</small>
                    </td>
                    <td style="text-align: center;">
                        <?php echo $days; ?> đêm<br>
                        <small style="color: #8b5cf6; font-weight: bold;">[ <?php echo $thanhToan->getTenChienLuoc(); ?> ]</small>
                    </td>
                    <td style="text-align: right; font-weight: 500;">
                        <?php echo number_format($tienPhongApdungStrategy, 0, ',', '.'); ?> đ
                    </td>
                </tr>
                
                <?php if(count($services) > 0): ?>
                    <tr><td colspan="3" style="background: #fefce8; color: #b45309; font-weight: 600;"><i class="fa-solid fa-mug-hot"></i> Phí dịch vụ phát sinh:</td></tr>
                    <?php foreach($services as $srv): ?>
                    <tr>
                        <td style="padding-left: 20px;"><i style="color:#cbd5e1;" class="fa-solid fa-turn-up fa-rotate-90"></i> <?php echo htmlspecialchars($srv['service_name']); ?></td>
                        <td style="text-align: center;">SL: <?php echo $srv['quantity']; ?></td>
                        <td style="text-align: right; color: #475569;"><?php echo number_format($srv['price'], 0, ',', '.'); ?> đ</td>
                    </tr>
                    <?php endforeach; ?>
                <?php endif; ?>
            </tbody>
        </table>

        <div class="total">
            TỔNG THANH TOÁN: <?php echo number_format($tongCongFinal, 0, ',', '.'); ?> VNĐ
        </div>

        <?php if($pay_method != 'TIỀN MẶT'): ?>
        <div class="qr-payment no-print">
            <p style="font-size: 15px; font-weight: bold; color: #1e293b; margin-bottom: 10px;">Quét mã QR để thanh toán nhanh</p>
            
            <?php 
                $bank_id = "MB"; 
                $account_no = "0123456789"; 
                $account_name = "DPN HOTEL"; // Đã đổi tên chủ tài khoản
                
                $add_info = rawurlencode("THANH TOAN PHONG " . $booking['room_number'] . " " . strtoupper($booking['customer_name']));
                $account_name_encoded = rawurlencode($account_name);
                
                $qr_url = "https://img.vietqr.io/image/{$bank_id}-{$account_no}-compact2.png?amount={$tongCongFinal}&addInfo={$add_info}&accountName={$account_name_encoded}";
            ?>
            
            <img src="<?php echo $qr_url; ?>" alt="Mã QR Thanh Toán" style="width: 250px; height: 280px;">
            
            <p style="font-size: 13px; color: #64748b; margin-top: 10px;">
                Nội dung chuyển khoản: <strong style="color:#ef4444;">THANH TOAN PHONG <?php echo $booking['room_number']; ?> - <?php echo strtoupper($booking['customer_name']); ?></strong>
            </p>
        </div>
        <?php endif; ?>

        <div class="footer" style="margin-top: 50px; text-align: center; color: #64748b;">
            <p>Cảm ơn Quý khách đã sử dụng dịch vụ của DPN Hotel!</p>
            <p>Phần mềm quản lý khách sạn - Đồ án môn học 2026</p>
        </div>
    </div>

    <script>
        function changeStrategy(type) {
            const urlParams = new URLSearchParams(window.location.search);
            urlParams.set('strategy', type);
            window.location.search = urlParams.toString();
        }
    </script>
</body>
</html>