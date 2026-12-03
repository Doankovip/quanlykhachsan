// BIẾN LƯU TRỮ TOÀN CỤC ĐỂ ĐỒNG BỘ UI
let currentBookings = [];
let revenueChartInstance = null;
let occupancyChartInstance = null;
let roomTypeChartInstance = null;

document.addEventListener("DOMContentLoaded", function() {
    const role = sessionStorage.getItem('user_role');
    const username = sessionStorage.getItem('current_user');

    if (!role || role === 'user') { 
        showToast('Từ chối truy cập', 'Bạn không có quyền truy cập trang quản trị!', 'error');
        setTimeout(() => { window.location.href = 'index.html'; }, 1500);
        return; 
    }

    const avatarImg = document.getElementById('adminAvatar');
    if (avatarImg) avatarImg.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=ffffff&color=6366f1&bold=true`;

    fetchRooms();
    fetchBookings();
    fetchUsers(); 
    initCoupons();
});

function logout() { sessionStorage.clear(); window.location.href = 'login.html'; }
function formatVND(amount) { return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " đ"; }

function switchAdminTab(tabId) {
    document.querySelectorAll('.admin-tab-content').forEach(tab => tab.style.display = 'none');
    document.querySelectorAll('.admin-nav li').forEach(item => item.classList.remove('active'));

    document.getElementById('tab-' + tabId).style.display = 'block';
    document.getElementById('nav-' + tabId).classList.add('active');
    
    if(tabId === 'dashboard') updateDashboardStats();
    if(tabId === 'messages') fetchMessages();
    if(tabId === 'housekeeping') fetchHousekeeping(); // THÊM DÒNG NÀY
}

// ==========================================
// QUẢN LÝ BUỒNG PHÒNG (HOUSEKEEPING)
// ==========================================
function fetchHousekeeping() {
    fetch('api/get_rooms.php').then(res => res.json()).then(data => {
        const container = document.getElementById('housekeepingGrid');
        if(!container) return;
        container.innerHTML = '';
        
        data.forEach(room => {
            let status = room.tinhtrangphong; 
            let color = '#cbd5e1'; 
            let btn = '';
            
            if(status === 'Trống') { 
                color = '#10b981'; // Xanh lá
            } else if(status === 'Đang thuê' || status === 'Đã đặt') { 
                color = '#ef4444'; // Đỏ
            } else if(status === 'Đang dọn dẹp') { 
                color = '#f59e0b'; // Vàng cam
                btn = `<button class="btn-primary" style="margin-top:10px; width:100%; font-size:12px; padding:6px;" onclick="markRoomClean(${room.id})"><i class="fa-solid fa-check"></i> Đã dọn xong</button>`;
            }

            container.innerHTML += `
                <div style="background: white; border: 1px solid #e2e8f0; border-top: 4px solid ${color}; padding: 15px; border-radius: 8px; text-align: center; box-shadow: 0 2px 5px rgba(0,0,0,0.05); transition: 0.2s;" onmouseover="this.style.transform='translateY(-3px)'" onmouseout="this.style.transform='translateY(0)'">
                    <h3 style="font-size: 20px; margin-bottom: 5px; color: #1e293b;">${room.room_number}</h3>
                    <p style="font-size: 11px; color: #64748b; margin-bottom: 8px; height: 30px; overflow: hidden;">${room.room_type}</p>
                    <span style="font-size: 12px; font-weight: 700; color: ${color};">${status.toUpperCase()}</span>
                    ${btn}
                </div>
            `;
        });
    });
}

function markRoomClean(id) {
    fetch('api/update_room_status.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id, status: 'Trống' })
    })
    .then(res => res.json())
    .then(data => {
        if(data.status === 'success') {
            showToast('Thành công', 'Phòng đã sẵn sàng đón khách mới!', 'success');
            fetchHousekeeping(); 
            fetchRooms(); 
        }
    });
}

// ==========================================
// QUẢN LÝ PHÒNG (ĐÃ PHÂN QUYỀN CHỈ ADMIN)
// ==========================================
function fetchRooms() {
    fetch('api/get_rooms.php').then(res => res.json()).then(data => {
        const total = data.length;
        const available = data.filter(r => r.is_available == 1 || r.is_available === "1" || r.is_available === true).length;
        const occupied = total - available;

        if(document.getElementById('statTotalRoomsBox')) {
            document.getElementById('statTotalRoomsBox').innerText = total;
            document.getElementById('statOccupiedRoomsBox').innerText = occupied;
            document.getElementById('statAvailableBadge').innerText = available;
            document.getElementById('statOccupiedBadge').innerText = occupied;
        }
        
        const occupancy = total > 0 ? Math.round((occupied / total) * 100) : 0;
        if(document.getElementById('statOccupancy')) document.getElementById('statOccupancy').innerText = `${occupancy}%`;

        renderAdminMiniCharts(data, available, occupied);

        const tbody = document.getElementById('adminRoomsData');
        if(tbody) {
            tbody.innerHTML = '';
            const currentRole = sessionStorage.getItem('user_role');
            const addBtn = document.querySelector('button[onclick="openAddRoomModal()"]');
            if(addBtn) {
                if(currentRole !== 'admin') addBtn.style.display = 'none'; 
                else addBtn.style.display = 'inline-flex'; 
            }

            data.forEach(room => {
                const floor = Math.floor(parseInt(room.room_number) / 100);
                let capacity = "2 NL, 1 TE";
                let type = room.room_type.toLowerCase();
                if (type.includes('đơn') || type.includes('single')) capacity = "1 NL, 0 TE";
                else if (type.includes('gia đình') || type.includes('family')) capacity = "4 NL, 2 TE";
                else if (type.includes('vip')) capacity = "2 NL, 2 TE";

                const priceRaw = room.price_overnight || room.price_daily || 300000;
                let actionButtons = '';
                if (currentRole === 'admin') {
                    actionButtons = `
                        <button class="btn-action btn-edit" title="Sửa phòng" onclick="openEditRoomModal(${room.id}, '${room.room_number}', '${room.room_type}', ${priceRaw}, '${room.image_path}')"><i class="fa-solid fa-pen-to-square"></i></button>
                        <button class="btn-action btn-del" title="Xóa phòng" onclick="deleteRoom(${room.id}, '${room.room_number}')"><i class="fa-solid fa-trash-can"></i></button>
                    `;
                } else {
                    actionButtons = `<span style="font-size: 12px; color: #94a3b8; font-style: italic;"><i class="fa-solid fa-lock"></i> Chỉ Admin</span>`;
                }

                tbody.innerHTML += `
                    <tr>
                        <td><img src="${room.image_path}" class="td-img" onerror="this.src='img/phong_doi.jpg'"></td>
                        <td style="font-weight: 600; color: #475569;">${room.room_number}</td>
                        <td style="color: #64748b;">${room.room_type}</td>
                        <td style="font-weight: 600; color: #475569;">${room.formatted_overnight}</td>
                        <td style="color: #64748b;">${floor}</td>
                        <td style="color: #64748b;">${capacity}</td>
                        <td style="text-align: center;">${actionButtons}</td>
                    </tr>`;
            });
        }
    });
}

function renderAdminMiniCharts(roomsData, availableCount, occupiedCount) {
    // 1. BIỂU ĐỒ TRẠNG THÁI PHÒNG (Doughnut)
    const ctxOccupancy = document.getElementById('occupancyChart');
    if (ctxOccupancy) {
        if (occupancyChartInstance) occupancyChartInstance.destroy();
        occupancyChartInstance = new Chart(ctxOccupancy, {
            type: 'doughnut',
            data: {
                labels: ['Đang sử dụng', 'Phòng trống'],
                datasets: [{
                    data: [occupiedCount, availableCount],
                    backgroundColor: ['#f59e0b', '#10b981'],
                    borderWidth: 0,
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '70%',
                plugins: {
                    legend: { position: 'bottom', labels: { boxWidth: 12, font: {size: 11} } }
                }
            }
        });
    }

    // 2. BIỂU ĐỒ PHÂN BỔ LOẠI PHÒNG (Pie)
    const ctxRoomType = document.getElementById('roomTypeChart');
    if (ctxRoomType) {
        if (roomTypeChartInstance) roomTypeChartInstance.destroy();
        
        const typeCounts = {};
        roomsData.forEach(room => {
            let typeName = room.room_type.replace('Phòng ', '').replace(' (Standard)', '').replace(' (Single)', '').replace(' (Double)', '').replace(' (Family)', '');
            typeCounts[typeName] = (typeCounts[typeName] || 0) + 1;
        });

        roomTypeChartInstance = new Chart(ctxRoomType, {
            type: 'pie',
            data: {
                labels: Object.keys(typeCounts),
                datasets: [{
                    data: Object.values(typeCounts),
                    backgroundColor: ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'right', labels: { boxWidth: 12, font: {size: 11} } }
                }
            }
        });
    }
}

// BẢO MẬT 2 LỚP: Chặn mã độc thao tác qua F12 Console
function openAddRoomModal() {
    if(sessionStorage.getItem('user_role') !== 'admin') { 
        showToast('Từ chối', 'Chỉ có Admin mới được quyền Thêm phòng!', 'error'); 
        return; 
    }
    document.getElementById('roomModal').style.display = 'flex';
    document.getElementById('roomModalTitle').innerText = 'Thêm Phòng Mới';
    document.getElementById('manageRoomId').value = '';
    document.getElementById('rmNumber').value = '';
    document.getElementById('rmPrice').value = '';
    document.getElementById('rmImage').value = 'img/phong_doi.jpg';
}

function openEditRoomModal(id, number, type, price, image) {
    if(sessionStorage.getItem('user_role') !== 'admin') { 
        showToast('Từ chối', 'Chỉ có Admin mới được quyền Sửa thông tin phòng!', 'error'); 
        return; 
    }
    document.getElementById('roomModal').style.display = 'flex';
    document.getElementById('roomModalTitle').innerText = 'Sửa Thông Tin Phòng';
    document.getElementById('manageRoomId').value = id;
    document.getElementById('rmNumber').value = number;
    document.getElementById('rmType').value = type;
    document.getElementById('rmPrice').value = price;
    document.getElementById('rmImage').value = image;
}

function closeRoomModal() { document.getElementById('roomModal').style.display = 'none'; }

function saveRoom() {
    if(sessionStorage.getItem('user_role') !== 'admin') return; 
    
    const id = document.getElementById('manageRoomId').value;
    const number = document.getElementById('rmNumber').value;
    const type = document.getElementById('rmType').value;
    const price = document.getElementById('rmPrice').value;
    const image = document.getElementById('rmImage').value;

    if(!number || !price) { 
        showToast('Chú ý', 'Vui lòng nhập đủ Số phòng và Giá tiền!', 'error'); 
        return; 
    }

    const apiURL = id ? 'api/edit_room.php' : 'api/add_room.php';
    fetch(apiURL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id, room_number: number, room_type: type, price: price, image_path: image })
    })
    .then(res => res.json())
    .then(data => {
        if(data.status === 'success') {
            closeRoomModal(); 
            fetchRooms(); 
            showToast('Thành công', data.message, 'success');
        } else { 
            showToast('Lỗi', data.message, 'error'); 
        }
    });
}

function deleteRoom(id, number) {
    if(sessionStorage.getItem('user_role') !== 'admin') { 
        showToast('Từ chối', 'Chỉ có Admin mới được quyền Xóa phòng!', 'error'); 
        return; 
    }
    
    if(confirm(`Xóa vĩnh viễn Phòng ${number}?`)) {
        fetch('api/delete_room.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: id })
        })
        .then(res => res.json())
        .then(data => {
            if(data.status === 'success') { 
                fetchRooms(); 
                showToast('Thành công', 'Đã xóa phòng thành công!', 'success');
            }
            else { 
                showToast('Lỗi', data.message, 'error'); 
            }
        });
    }
}

// ==========================================
// QUẢN LÝ ĐƠN HÀNG & THỐNG KÊ 
// ==========================================
function fetchBookings() {
    fetch(`api/get_bookings.php?role=admin&username=`).then(res => res.json()).then(data => {
        currentBookings = data;
        renderBookingsTable();
        updateDashboardStats(); 
    });
}

function renderBookingsTable() {
    const tbody = document.getElementById('adminBookingsData');
    if(!tbody) return;
    tbody.innerHTML = ''; 
    if(currentBookings.length === 0) { tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;">Trống</td></tr>'; return; }
    
    currentBookings.forEach(b => { 
        let status = b.status || 'Chờ xác nhận';
        if (b.cancel_request == 1 && status !== 'Đã hủy') status = 'Chờ hủy';

        let statusBadge = ''; 
        let statusSelect = '';
        
        if (status === 'Chờ hủy') {
            statusBadge = `<span class="badge-status bg-warning text-warning">Chờ hủy</span>`;
            statusSelect = `<select class="status-select" onchange="handleStatusChange(${b.id}, this.value)"><option value="Chờ hủy">Chờ hủy</option><option value="Đã hủy">Duyệt hủy</option></select>`;
        } else if (status === 'Đã hủy') {
            statusBadge = `<span class="badge-status" style="background:#fef2f2; color:#ef4444; border:1px solid #fca5a5;">Đã hủy</span>`;
            statusSelect = `<select class="status-select" disabled><option>Đã hủy</option></select>`;
        } else {
            const bClass = status === 'Hoàn thành' ? 'bg-success' : (status === 'Đã xác nhận' ? 'bg-blue' : 'bg-warning');
            statusBadge = `<span class="badge-status ${bClass}">${status}</span>`;
            statusSelect = `
                <select class="status-select" onchange="handleStatusChange(${b.id}, this.value)">
                    <option value="Chờ xác nhận" ${status==='Chờ xác nhận'?'selected':''}>Chờ xác nhận</option>
                    <option value="Đã xác nhận" ${status==='Đã xác nhận'?'selected':''}>Đã xác nhận</option>
                    <option value="Hoàn thành" ${status==='Hoàn thành'?'selected':''}>Hoàn thành</option>
                    <option value="Đã hủy" ${status==='Đã hủy'?'selected':''}>Đã hủy</option>
                </select>`;
        }

        let payText = b.payment_method || 'vnpay';
        let payHtml = `<span style="border: 1px solid #cbd5e1; color: #475569; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">${payText.toUpperCase()}</span>`;
        
        tbody.innerHTML += `
            <tr>
                <td>
                    <div style="display:flex; align-items:center; gap:12px;">
                        <img src="https://ui-avatars.com/api/?name=${b.customer_name}&background=f1f5f9&color=94a3b8" style="width:36px; border-radius:50%;">
                        <div><strong style="color:#1e293b;">${b.customer_name}</strong><br><span style="font-size:11px; color:#64748b;">${b.customer_name.toLowerCase().replace(/\s/g, '')}@gmail.com</span></div>
                    </div>
                </td>
                <td><strong style="color:#1e293b;">DPN Hotel</strong><br><span style="font-size:12px; color:#64748b;">Phòng ${b.room_number}</span></td>
                <td style="color:#64748b; font-size:12px;">${b.check_in}<br>đến ${b.check_out}</td>
                <td>${payHtml}</td>
                <td>${statusBadge}</td>
                <td style="font-weight: 700; color: #1e293b;">${formatVND(b.total_price || 350000)}</td>
                <td style="text-align: center; display:flex; gap:8px; justify-content:center; align-items:center;">
                    <button class="btn-action btn-edit" style="background:#f59e0b;" title="Dịch vụ" onclick="openServiceModal(${b.id})"><i class="fa-solid fa-mug-hot"></i></button>
                    <button class="btn-detail-blue" onclick="window.open('export_invoice.php?id=${b.id}')"><i class="fa-solid fa-eye"></i> Xem</button>
                    ${statusSelect}
                </td>
            </tr>`; 
    });
}

window.handleStatusChange = function(id, newStatus) {
    if(newStatus === 'Đã hủy' && !confirm("Xác nhận hủy đơn hàng này? Phòng sẽ được giải phóng lập tức.")) { fetchBookings(); return; }
    fetch('api/update_status.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id, status: newStatus })
    })
    .then(res => res.json())
    .then(data => { 
        if(data.status === 'success') { 
            fetchBookings(); 
            fetchRooms(); 
            showToast('Cập nhật thành công', 'Trạng thái đơn hàng đã được thay đổi.', 'success');
        } 
    });
}

function updateDashboardStats() {
    const filter = document.getElementById('dashboardFilter')?.value || 'month';
    
    let pending = 0, confirmed = 0, completed = 0, cancelled = 0, revenue = 0;
    let totalOrdersInPeriod = 0; 

    const now = new Date();
    const currentMonth = now.getMonth(); 
    const currentYear = now.getFullYear();
    const currentQuarter = Math.floor(currentMonth / 3); 

    let chartRev, chartBook, chartLabels;

    if (filter === 'month') {
        const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
        chartRev = Array(daysInMonth).fill(0);
        chartBook = Array(daysInMonth).fill(0);
        chartLabels = Array.from({length: daysInMonth}, (_, i) => `Ngày ${i + 1}`);
    } else {
        chartRev = Array(3).fill(0);
        chartBook = Array(3).fill(0);
        const startMonth = currentQuarter * 3 + 1;
        chartLabels = [`Tháng ${startMonth}`, `Tháng ${startMonth + 1}`, `Tháng ${startMonth + 2}`];
    }

    currentBookings.forEach(b => {
        let bMonth = currentMonth;
        let bYear = currentYear;
        let bDay = 1;

        if (b.created_at) {
            let dateStr = b.created_at.split(' ')[0]; 
            if (dateStr.includes('/')) {
                let parts = dateStr.split('/');
                if (parts[2].length === 4) { 
                    bDay = parseInt(parts[0]);
                    bMonth = parseInt(parts[1]) - 1; 
                    bYear = parseInt(parts[2]);
                } else {
                    bYear = parseInt(parts[0]);
                    bMonth = parseInt(parts[1]) - 1;
                    bDay = parseInt(parts[2]);
                }
            } else if (dateStr.includes('-')) {
                let parts = dateStr.split('-');
                if (parts[0].length === 4) {
                    bYear = parseInt(parts[0]);
                    bMonth = parseInt(parts[1]) - 1;
                    bDay = parseInt(parts[2]);
                }
            }
        }

        const bQuarter = Math.floor(bMonth / 3);

        let isIncluded = false;
        if (filter === 'month' && bYear === currentYear && bMonth === currentMonth) {
            isIncluded = true;
        } else if (filter === 'quarter' && bYear === currentYear && bQuarter === currentQuarter) {
            isIncluded = true;
        }

        if (isIncluded) {
            totalOrdersInPeriod++;
            let status = b.status || 'Chờ xác nhận';
            if (b.cancel_request == 1 && status !== 'Đã hủy') status = 'Chờ hủy';
            const price = parseFloat(b.total_price) || 350000;

            if (status === 'Chờ xác nhận') pending++;
            else if (status === 'Đã xác nhận') confirmed++;
            else if (status === 'Đã hủy' || status === 'Chờ hủy') cancelled++;
            else if (status === 'Hoàn thành') {
                completed++; 
                revenue += price;
                
                if (filter === 'month') {
                    chartRev[bDay - 1] += price; 
                    chartBook[bDay - 1] += 1;
                } else {
                    const monthIndex = bMonth % 3; 
                    chartRev[monthIndex] += price;
                    chartBook[monthIndex] += 1;
                }
            }
        }
    });

    if(document.getElementById('sumTotalOrders')) document.getElementById('sumTotalOrders').innerText = totalOrdersInPeriod;
    if(document.getElementById('sumPending')) document.getElementById('sumPending').innerText = pending;
    if(document.getElementById('sumConfirmed')) document.getElementById('sumConfirmed').innerText = confirmed;
    if(document.getElementById('sumCompleted')) document.getElementById('sumCompleted').innerText = completed;
    if(document.getElementById('sumCancelled')) document.getElementById('sumCancelled').innerText = cancelled;
    if(document.getElementById('statTotalBookings')) document.getElementById('statTotalBookings').innerText = completed; 
    if(document.getElementById('statRevenue')) document.getElementById('statRevenue').innerText = formatVND(revenue);
    if(document.getElementById('sumRevenueMini')) document.getElementById('sumRevenueMini').innerText = formatVND(revenue);

    renderChart(chartRev, chartBook, chartLabels);
}

function renderChart(rev, book, labels) {
    const ctx = document.getElementById('revenueChart'); 
    if(!ctx) return;
    if (revenueChartInstance) { revenueChartInstance.destroy(); }
    
    revenueChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                { label: 'Doanh thu (VNĐ)', data: rev, backgroundColor: '#3b82f6', yAxisID: 'y' },
                { label: 'Số lượng đặt', data: book, backgroundColor: '#10b981', yAxisID: 'y1' }
            ]
        },
        options: { 
            responsive: true, 
            maintainAspectRatio: false, 
            scales: { 
                y: { type: 'linear', display: true, position: 'left', beginAtZero: true },
                y1: { type: 'linear', display: true, position: 'right', beginAtZero: true, ticks: { stepSize: 1 } } 
            },
            plugins: { legend: { display: false } }
        }
    });
}

// ==========================================
// QUẢN LÝ NGƯỜI DÙNG & MÃ GIẢM GIÁ & HỘP THƯ
// ==========================================
function fetchUsers() {
    fetch('api/get_users.php').then(res => res.json()).then(data => {
        const customerCount = data.filter(u => !u.role || u.role === 'user').length;
        if (document.getElementById('statTotalCustomers')) document.getElementById('statTotalCustomers').innerText = customerCount;

        const tbody = document.getElementById('adminUsersData'); 
        if(!tbody) return;
        tbody.innerHTML = '';

        const currentRole = sessionStorage.getItem('user_role');
        let displayData = data; 
        
        if (currentRole === 'receptionist') {
            displayData = data.filter(u => !u.role || u.role === 'user');
        } else if (currentRole === 'manager') {
            displayData = data.filter(u => !u.role || u.role === 'user' || u.role === 'receptionist');
        }

        if(displayData.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Chưa có dữ liệu.</td></tr>';
            return;
        }

        displayData.forEach((user, index) => {
            let badge = '';
            if (user.role === 'admin') badge = 'bg-blue';
            else if (user.role === 'manager') badge = 'bg-purple';
            else if (user.role === 'receptionist') badge = 'bg-warning';
            else badge = 'bg-success';
            
            let displayRole = user.role || 'user';
            const mockEmail = user.username.toLowerCase().replace(/\s/g, '') + '@gmail.com';

            tbody.innerHTML += `
                <tr>
                    <td>${index + 1}</td>
                    <td style="font-weight:600; color:#1e293b;">${user.username}</td>
                    <td style="color:#64748b;">${mockEmail}</td>
                    <td style="color:#64748b;">${user.phone || 'Chưa cập nhật'}</td>
                    <td><span class="badge-status ${badge}">${displayRole}</span></td>
                    <td style="text-align:center;">
                        <button class="btn-action btn-del" onclick="showToast('Thông báo', 'Tính năng xóa người dùng đang phát triển!', 'success')"><i class="fa-solid fa-trash-can"></i></button>
                    </td>
                </tr>`;
        });
    });
}

function initCoupons() {
    let coupons = localStorage.getItem('hotel_coupons');
    if (!coupons) {
        coupons = [{ code: 'SUMMER2026', percent: 10, qty: 100 }, { code: 'ADHOTEL', percent: 20, qty: 50 }];
        localStorage.setItem('hotel_coupons', JSON.stringify(coupons));
    }
    renderCoupons();
}

function renderCoupons() {
    const tbody = document.getElementById('adminCouponsData'); if(!tbody) return;
    const coupons = JSON.parse(localStorage.getItem('hotel_coupons')) || [];
    tbody.innerHTML = '';
    coupons.forEach((cp, index) => {
        tbody.innerHTML += `<tr><td style="font-weight:600;">${cp.code}</td><td>${cp.percent}%</td><td>${cp.qty}</td><td>Vô thời hạn</td><td>0 đ</td><td style="text-align:center;"><button class="btn-action btn-del" onclick="deleteCoupon(${index})"><i class="fa-solid fa-trash-can"></i></button></td></tr>`;
    });
}
function openCouponModal() { document.getElementById('couponModal').style.display = 'flex'; }
function closeCouponModal() { document.getElementById('couponModal').style.display = 'none'; }
function saveCoupon() {
    const code = document.getElementById('cpCode').value.trim().toUpperCase();
    const percent = parseInt(document.getElementById('cpPercent').value);
    const qty = parseInt(document.getElementById('cpQty').value);
    if(!code || !percent) return showToast('Chú ý', 'Vui lòng nhập đủ Mã và Phần trăm!', 'error');
    
    let coupons = JSON.parse(localStorage.getItem('hotel_coupons')) || [];
    coupons.push({ code, percent, qty });
    localStorage.setItem('hotel_coupons', JSON.stringify(coupons));
    closeCouponModal(); 
    renderCoupons();
    showToast('Thành công', 'Đã thêm mã giảm giá mới!', 'success');
}
function deleteCoupon(index) {
    if(confirm('Xóa mã giảm giá này?')) {
        let coupons = JSON.parse(localStorage.getItem('hotel_coupons')) || [];
        coupons.splice(index, 1); localStorage.setItem('hotel_coupons', JSON.stringify(coupons));
        renderCoupons();
        showToast('Thành công', 'Đã xóa mã giảm giá!', 'success');
    }
}

function openServiceModal(bookingId) {
    document.getElementById('serviceModal').style.display = 'flex';
    document.getElementById('srvBookingId').value = bookingId;
    document.getElementById('srvQty').value = 1;
    
    const listContainer = document.getElementById('existingServicesList');
    listContainer.innerHTML = 'Đang tải...';

    fetch(`api/get_booking_services.php?booking_id=${bookingId}`)
        .then(res => res.json())
        .then(data => {
            if(data.length === 0) { listContainer.innerHTML = 'Chưa có dịch vụ.'; }
            else {
                let html = '<table style="width:100%; font-size:13px;">';
                let totalSrv = 0;
                data.forEach(item => {
                    html += `<tr><td>${item.service_name}</td><td>x${item.quantity}</td><td style="text-align:right;">${formatVND(item.price)}</td><td><button onclick="removeService(${item.bs_id}, ${bookingId}, ${item.price})" style="color:red; border:none; background:none; cursor:pointer;"><i class="fa-solid fa-circle-minus"></i></button></td></tr>`;
                    totalSrv += parseFloat(item.price);
                });
                html += `<tr><td colspan="2"><b>Tổng:</b></td><td style="text-align:right; color:red;"><b>${formatVND(totalSrv)}</b></td><td></td></tr></table>`;
                listContainer.innerHTML = html;
            }
        });

    fetch('api/get_services.php').then(res => res.json()).then(data => {
        const select = document.getElementById('srvSelect'); select.innerHTML = '';
        data.forEach(s => { select.innerHTML += `<option value="${s.id}">${s.service_name} - ${formatVND(s.price)}</option>`; });
    });
}

function closeServiceModal() { document.getElementById('serviceModal').style.display = 'none'; }

function saveBookingService() {
    const booking_id = document.getElementById('srvBookingId').value;
    const service_id = document.getElementById('srvSelect').value;
    const quantity = document.getElementById('srvQty').value;
    fetch('api/add_booking_service.php', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ booking_id, service_id, quantity })
    }).then(() => { 
        openServiceModal(booking_id); 
        fetchBookings(); 
        showToast('Thành công', 'Đã thêm dịch vụ vào hóa đơn!', 'success');
    });
}

function removeService(bs_id, booking_id, price) {
    if(confirm("Xóa dịch vụ này?")) {
        fetch('api/remove_booking_service.php', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ bs_id, booking_id, price })
        }).then(() => { 
            openServiceModal(booking_id); 
            fetchBookings(); 
            showToast('Thành công', 'Đã xóa dịch vụ khỏi hóa đơn!', 'success');
        });
    }
}

// QUẢN LÝ HỘP THƯ KHÁCH HÀNG
function fetchMessages() {
    fetch('api/get_messages.php').then(res => res.json()).then(data => {
        const tbody = document.getElementById('adminMessagesData');
        if(!tbody) return;
        tbody.innerHTML = '';
        
        if(data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Hộp thư trống.</td></tr>';
            return;
        }

        data.forEach(msg => {
            let badge = msg.status === 'Đã trả lời' ? 'bg-success' : 'bg-warning';
            let date = new Date(msg.date).toLocaleString('vi-VN');
            
            tbody.innerHTML += `
                <tr>
                    <td>
                        <strong style="color:#1e293b;">${msg.name}</strong><br>
                        <span style="font-size:12px; color:#64748b;">${msg.email}</span>
                    </td>
                    <td style="max-width: 300px;">
                        <div style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${msg.message}</div>
                    </td>
                    <td style="font-size: 12px; color:#64748b;">${date}</td>
                    <td><span class="badge-status ${badge}">${msg.status}</span></td>
                    <td style="text-align: center;">
                        <button class="btn-action btn-edit" onclick="openReplyModal(${msg.id}, '${msg.name}', '${msg.email}', '${msg.message.replace(/'/g, "\\'")}', '${msg.reply ? msg.reply.replace(/'/g, "\\'") : ''}')"><i class="fa-solid fa-reply"></i> Xem / Trả lời</button>
                    </td>
                </tr>`;
        });
    });
}

function openReplyModal(id, name, email, message, oldReply) {
    document.getElementById('replyMessageModal').style.display = 'flex';
    document.getElementById('replyMsgId').value = id;
    document.getElementById('replyMsgName').innerText = name;
    document.getElementById('replyMsgEmail').innerText = email;
    document.getElementById('replyMsgContent').innerText = message;
    document.getElementById('replyMsgText').value = oldReply || '';
}

function closeReplyModal() { document.getElementById('replyMessageModal').style.display = 'none'; }

function sendReply() {
    const id = document.getElementById('replyMsgId').value;
    const reply = document.getElementById('replyMsgText').value.trim();

    if(!reply) {
        showToast('Chú ý', 'Vui lòng nhập nội dung phản hồi!', 'error');
        return;
    }

    fetch('api/reply_message.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id, reply: reply })
    })
    .then(res => res.json())
    .then(data => {
        if(data.status === 'success') {
            showToast('Thành công', 'Đã gửi phản hồi cho khách hàng!', 'success');
            closeReplyModal();
            fetchMessages(); 
        } else {
            showToast('Lỗi', data.message, 'error');
        }
    });
}

// XUẤT BÁO CÁO
function exportDashboardPDF() {
    const element = document.getElementById('tab-dashboard');
    const actionBtns = document.querySelector('.export-actions');
    if(actionBtns) actionBtns.style.display = 'none';

    const opt = { margin: 0.2, filename: 'Bao_Cao_DPN_Hotel.pdf', html2canvas: { scale: 2 }, jsPDF: { unit: 'in', format: 'a4', orientation: 'landscape' } };
    html2pdf().set(opt).from(element).save().then(() => {
        if(actionBtns) actionBtns.style.display = 'flex';
        showToast('Thành công', 'Đã xuất báo cáo PDF!', 'success');
    });
}

function exportDashboardExcel() {
    const excelData = [
        ["BÁO CÁO THỐNG KÊ - DPN HOTEL"],
        ["Tổng Doanh thu", document.getElementById('statRevenue').innerText],
        ["Tổng đơn", document.getElementById('statTotalBookings').innerText],
        [],
        ["Mã Đơn", "Khách Hàng", "Phòng", "Ngày Nhận", "Ngày Trả", "Tổng Tiền", "Trạng Thái"]
    ];

    currentBookings.forEach(b => {
        let status = b.status || 'Chờ xác nhận';
        if (b.cancel_request == 1 && status !== 'Đã hủy') status = 'Chờ hủy';
        excelData.push(["BK-" + b.id, b.customer_name, b.room_number, b.check_in, b.check_out, b.total_price, status]);
    });

    const ws = XLSX.utils.aoa_to_sheet(excelData);
    ws['!cols'] = [{wch: 10}, {wch: 20}, {wch: 10}, {wch: 15}, {wch: 15}, {wch: 15}, {wch: 15}];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Thong_Ke");
    XLSX.writeFile(wb, "Bao_Cao_DPN_Hotel.xlsx");
    showToast('Thành công', 'Đã xuất báo cáo Excel!', 'success');
}

// HÀM HIỂN THỊ THÔNG BÁO ĐẸP (TOAST)
function showToast(title, message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const isSuccess = type === 'success';
    const borderColor = isSuccess ? '#10b981' : '#ef4444'; 
    const bgColor = isSuccess ? '#ecfdf5' : '#fef2f2';
    const iconColor = isSuccess ? '#10b981' : '#ef4444';
    const iconClass = isSuccess ? 'fa-check' : 'fa-exclamation-triangle';

    const toast = document.createElement('div');
    toast.className = 'custom-toast';
    toast.style.borderLeftColor = borderColor; 
    
    toast.innerHTML = `
        <div class="toast-icon" style="background: ${bgColor}; color: ${iconColor};">
            <i class="fa-solid ${iconClass}"></i>
        </div>
        <div class="toast-content">
            <h4>${title}</h4>
            <p>${message}</p>
        </div>
    `;
    
    container.appendChild(toast);
    setTimeout(() => { toast.classList.add('show'); }, 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 400);
    }, 3500);
}