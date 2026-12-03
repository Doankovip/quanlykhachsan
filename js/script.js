// Đọc giỏ hàng từ localStorage khi tải trang
let cart = JSON.parse(localStorage.getItem('hotel_cart')) || []; 
let currentUserOrderFilter = 'all'; 
let allRoomsData = []; 
let currentFloorFilter = 'all'; 

document.addEventListener("DOMContentLoaded", function() {
    const role = sessionStorage.getItem('user_role');
    const username = sessionStorage.getItem('current_user');

    if (!role) { window.location.href = 'login.html'; return; }
    document.getElementById('userNameDisplay').innerText = username;

    const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=f1f5f9&color=4f46e5&bold=true`;
    const avatarImg = document.getElementById('userAvatar');
    if (avatarImg) avatarImg.src = avatarUrl;

    updateCartUI();
    fetchRooms();

    // Gắn sự kiện lọc
    const searchInput = document.getElementById('searchRoom');
    const typeFilter = document.getElementById('filterType');
    const priceFilter = document.getElementById('filterPrice');
    if (searchInput) searchInput.addEventListener('input', applyRoomFilters);
    if (typeFilter) typeFilter.addEventListener('change', applyRoomFilters);
    if (priceFilter) priceFilter.addEventListener('change', applyRoomFilters);

    // XỬ LÝ THÊM VÀO GIỎ HÀNG
    const addToCartForm = document.getElementById('addToCartForm');
    if(addToCartForm) {
        addToCartForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const checkIn = document.getElementById('bookCheckIn').value;
            const checkOut = document.getElementById('bookCheckOut').value;
            
            if(new Date(checkIn) >= new Date(checkOut)) {
                showToast('Lỗi ngày tháng!', 'Ngày trả phòng phải sau ngày nhận phòng!', 'error'); return;
            }

            const roomData = {
                id: document.getElementById('bookRoomId').value,
                number: document.getElementById('detailRoomNumber').innerText,
                type: document.getElementById('detailRoomType').innerText,
                priceRaw: parseFloat(document.getElementById('bookRoomRawPrice').value),
                priceStr: document.getElementById('detailPrice').innerText,
                image: document.getElementById('detailMainImage').src,
                checkIn: checkIn,
                checkOut: checkOut,
                nights: Math.ceil((new Date(checkOut) - new Date(checkIn)) / (1000 * 60 * 60 * 24))
            };

            if(cart.find(item => item.id === roomData.id)) {
                showToast('Chú ý!', 'Phòng này đã có trong giỏ hàng!', 'error'); return;
            }

            cart.push(roomData);
            localStorage.setItem('hotel_cart', JSON.stringify(cart)); 
            updateCartUI();
            closeModal();
            showToast('Thành công!', `Phòng ${roomData.number} đã được thêm vào giỏ hàng.`, 'success');
        });
    }

    // XỬ LÝ THANH TOÁN
    const checkoutForm = document.getElementById('checkoutForm');
    if(checkoutForm) {
        checkoutForm.addEventListener('submit', function(e) {
            e.preventDefault();
            if(cart.length === 0) { 
                showToast('Chú ý!', 'Giỏ hàng của bạn đang trống!', 'error'); return; 
            }

            const customerName = document.getElementById('chkName').value;
            const phone = document.getElementById('chkPhone').value;
            const paymentMethod = document.querySelector('input[name="payment"]:checked').value; 
            
            const roomIds = cart.map(item => item.id);
            const checkIn = cart[0].checkIn;
            const checkOut = cart[0].checkOut;
            let totalPrice = 0;
            
            cart.forEach(item => {
                let itemTotal = item.priceRaw * item.nights;
                if(currentDiscountPercent > 0) itemTotal -= (itemTotal * currentDiscountPercent / 100);
                totalPrice += itemTotal;
            });

            fetch('api/book_multiple.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    room_ids: roomIds, customer_name: customerName, phone: phone,
                    check_in: checkIn, check_out: checkOut, payment_method: paymentMethod, total_price: totalPrice         
                })
            })
            .then(res => res.json())
            .then(data => {
                if(data.status === 'success') {
                    if (appliedCouponCode !== '') {
                        const currentUser = sessionStorage.getItem('current_user') || 'guest';
                        const usedCoupons = JSON.parse(localStorage.getItem(`used_coupons_${currentUser}`)) || [];
                        usedCoupons.push(appliedCouponCode);
                        localStorage.setItem(`used_coupons_${currentUser}`, JSON.stringify(usedCoupons));

                        let availableCoupons = JSON.parse(localStorage.getItem('hotel_coupons')) || [];
                        let cpIndex = availableCoupons.findIndex(c => c.code === appliedCouponCode);
                        if(cpIndex !== -1) {
                            availableCoupons[cpIndex].qty -= 1;
                            localStorage.setItem('hotel_coupons', JSON.stringify(availableCoupons));
                        }
                    }
                    
                    showToast('Đặt phòng thành công!', 'Hệ thống đã ghi nhận đơn hàng của bạn.', 'success');
                    cart = []; 
                    localStorage.removeItem('hotel_cart'); 
                    updateCartUI();
                    closeCheckoutModal();
                    fetchRooms();
                    if(sessionStorage.getItem('user_role') === 'user') { openUserProfile('orders'); }
                } else {
                    showToast('Đặt phòng thất bại', data.message, 'error');
                }
            })
            .catch(err => showToast('Lỗi kết nối', 'Không thể kết nối đến máy chủ!', 'error'));
        });
    }

    // XỬ LÝ FORM LIÊN HỆ
    const contactForm = document.getElementById('contactForm');
    if(contactForm) {
        contactForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const name = document.getElementById('ctName').value;
            const email = document.getElementById('ctEmail').value;
            const message = document.getElementById('ctMessage').value;

            fetch('api/send_message.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: name, email: email, message: message })
            })
            .then(res => res.json())
            .then(data => {
                if(data.status === 'success') {
                    showToast('Gửi thành công!', 'Cảm ơn bạn đã liên hệ. Chúng tôi sẽ phản hồi sớm nhất có thể.', 'success');
                    closeContactModal();
                    contactForm.reset();
                } else {
                    showToast('Lỗi!', data.message, 'error');
                }
            })
            .catch(err => showToast('Lỗi kết nối', 'Không thể gửi tin nhắn lúc này.', 'error'));
        });
    }
});

function logout() { sessionStorage.clear(); window.location.href = 'login.html'; }
function formatVND(amount) { return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " đ"; }

function fetchRooms() {
    fetch('api/get_rooms.php').then(res => res.json()).then(data => {
        allRoomsData = data; 
        renderRooms(data);   
    });
}

function selectFloor(floor, btnElement) {
    currentFloorFilter = floor;
    document.querySelectorAll('.floor-tab').forEach(btn => btn.classList.remove('active'));
    btnElement.classList.add('active');
    applyRoomFilters();
}

function applyRoomFilters() {
    const searchText = document.getElementById('searchRoom').value.toLowerCase().trim();
    const typeFilter = document.getElementById('filterType').value;
    const priceFilter = document.getElementById('filterPrice').value;

    let filteredData = allRoomsData.filter(room => {
        const matchesSearch = room.room_number.toLowerCase().includes(searchText) || room.room_type.toLowerCase().includes(searchText);
        const matchesType = (typeFilter === 'all') || room.room_type.toLowerCase().includes(typeFilter.toLowerCase());

        let matchesPrice = true;
        const price = parseFloat(room.price_overnight || room.price_daily);
        if (priceFilter !== 'all') {
            const [min, max] = priceFilter.split('-').map(Number);
            matchesPrice = (price >= min && price <= max);
        }

        let matchesFloor = true;
        if (currentFloorFilter !== 'all') {
            const roomFloor = Math.floor(parseInt(room.room_number) / 100);
            matchesFloor = (roomFloor === currentFloorFilter);
        }
        return matchesSearch && matchesType && matchesPrice && matchesFloor;
    });

    renderRooms(filteredData);
    const container = document.getElementById('roomData');
    if (filteredData.length === 0) {
        container.innerHTML = `<div style="grid-column: 1 / -1; text-align: center; padding: 50px; color: #64748b;">
            <i class="fa-solid fa-magnifying-glass" style="font-size: 40px; margin-bottom: 15px; color: #cbd5e1;"></i>
            <h3 style="color: #1e293b; margin-bottom: 5px;">Không tìm thấy phòng phù hợp!</h3>
            <p>Vui lòng thử lại với từ khóa, bộ lọc hoặc tầng khác.</p>
        </div>`;
    }
}

function resetFilters() {
    document.getElementById('searchRoom').value = '';
    document.getElementById('filterType').value = 'all';
    document.getElementById('filterPrice').value = 'all';
    currentFloorFilter = 'all';
    document.querySelectorAll('.floor-tab').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.floor-tab')[0].classList.add('active'); 
    renderRooms(allRoomsData); 
}

function renderRooms(rooms) {
    const container = document.getElementById('roomData');
    if (!container) return;
    container.innerHTML = '';
    
    rooms.forEach(room => {
        const floor = Math.floor(parseInt(room.room_number) / 100);
        let amenities = ['<i class="fa-solid fa-wifi"></i> WiFi', '<i class="fa-solid fa-tv"></i> TV', '<i class="fa-solid fa-snowflake"></i> Điều hòa'];
        let adults = 2, children = 1; 
        let type = room.room_type.toLowerCase();
        
        if (type.includes('đơn') || type.includes('single')) { adults = 1; children = 0; } 
        else if (type.includes('gia đình') || type.includes('family')) { adults = 4; children = 2; } 
        else if (type.includes('vip')) { 
            adults = 2; children = 2; 
            amenities.push('<i class="fa-solid fa-bath"></i> Bồn tắm', '<i class="fa-solid fa-martini-glass"></i> Mini Bar'); 
        }

        const tagsHtml = amenities.map(tag => `<span class="amenity-tag">${tag}</span>`).join('');
        
        // LOGIC TRẠNG THÁI PHÒNG MỚI (HOUSEKEEPING)
        const isRoomAvailable = (room.is_available == 1 || room.is_available === "1" || room.is_available === true);
        const isCleaning = (room.tinhtrangphong === 'Đang dọn dẹp');
        
        let statusBtn = '';
        if (isRoomAvailable) {
            statusBtn = `<button class="btn-book-now" onclick="openModal(${room.id}, '${room.room_number}', '${room.room_type}', ${room.price_overnight}, '${room.formatted_overnight}', '${room.image_path}', ${floor})">Đặt ngay</button>`;
        } else if (isCleaning) {
            statusBtn = `<button class="btn-book-now" style="color: #f59e0b; border-color: #fcd34d; background: #fffbeb;" disabled><i class="fa-solid fa-broom"></i> Đang dọn dẹp</button>`;
        } else {
            statusBtn = `<button class="btn-book-now" style="color: #ef4444; border-color: #fca5a5; background: #fef2f2;" disabled>Đã có khách</button>`;
        }

        container.innerHTML += `
            <div class="room-card">
                <div class="card-img-wrapper">
                    <div class="floor-badge"><i class="fa-solid fa-location-dot"></i> Tầng ${floor}</div>
                    <img src="${room.image_path}" onerror="this.src='img/phong_doi.jpg'">
                </div>
                <div class="card-body">
                    <div class="card-title-row">
                        <h3 class="card-title">${room.room_type} <br> at DPN Hotel</h3>
                        <div class="card-price-box"><strong>${room.formatted_overnight}</strong><span>/ đêm</span></div>
                    </div>
                    <div class="room-type">${room.room_type}</div>
                    <div class="capacity-info">
                        <span><i class="fa-regular fa-user"></i> ${adults} người lớn</span>
                        <span><i class="fa-solid fa-child"></i> ${children} trẻ em</span>
                    </div>
                    <p class="room-desc">Giảm giá Genius tại chỗ nghỉ này tùy thuộc vào ngày đặt phòng, ngày lưu trú và các ưu đãi hiện hành.</p>
                    <div class="amenity-title">Tiện nghi:</div>
                    <div class="amenities-list">${tagsHtml}</div>
                    <div class="card-footer">${statusBtn}</div>
                </div>
            </div>`;
    });
}

function openModal(roomId, roomNumber, roomType, priceRaw, priceStr, imagePath, floor) {
    document.getElementById('bookingModal').style.display = 'flex';
    document.getElementById('bookRoomId').value = roomId;
    document.getElementById('bookRoomRawPrice').value = priceRaw;
    document.getElementById('detailMainImage').src = imagePath;
    document.querySelectorAll('.detail-thumb').forEach(img => img.src = imagePath);
    document.getElementById('detailFloor').innerText = floor;
    document.getElementById('detailRoomNumber').innerText = roomNumber;
    document.getElementById('detailRoomType').innerText = roomType;
    document.getElementById('detailPrice').innerText = priceStr;
    
    let maxAdults = 2, maxChildren = 1; 
    let type = roomType.toLowerCase();
    if (type.includes('đơn') || type.includes('single')) { maxAdults = 1; maxChildren = 0; } 
    else if (type.includes('gia đình') || type.includes('family')) { maxAdults = 4; maxChildren = 2; } 
    else if (type.includes('vip')) { maxAdults = 2; maxChildren = 2; }

    const selects = document.querySelectorAll('.guest-selection select');
    if (selects.length >= 2) {
        let adultHtml = '';
        for(let i = 1; i <= maxAdults; i++) { adultHtml += `<option value="${i}" ${i === maxAdults ? 'selected' : ''}>${i}</option>`; }
        selects[0].innerHTML = adultHtml;

        let childHtml = '<option value="0" selected>0</option>';
        for(let i = 1; i <= maxChildren; i++) { childHtml += `<option value="${i}">${i}</option>`; }
        selects[1].innerHTML = childHtml;
    }

    const today = new Date().toISOString().split('T')[0];
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    document.getElementById('bookCheckIn').value = today;
    document.getElementById('bookCheckOut').value = tomorrow;
}

function closeModal() { document.getElementById('bookingModal').style.display = 'none'; }

function updateCartUI() {
    document.getElementById('navCartCount').innerText = cart.length;
    const cartContainer = document.getElementById('cartItemsContainer');
    let totalNights = 0, totalPrice = 0;
    
    if(cartContainer) {
        document.getElementById('cartCountHeader').innerText = cart.length;
        cartContainer.innerHTML = '';
        if(cart.length === 0) { cartContainer.innerHTML = '<p style="text-align:center; color:#64748b; padding: 20px;">Giỏ hàng trống</p>'; }
        
        cart.forEach((item, index) => {
            const itemTotal = item.priceRaw * item.nights;
            totalNights += item.nights; totalPrice += itemTotal;
            
            cartContainer.innerHTML += `
                <div class="cart-item">
                    <img src="${item.image}" class="cart-item-img">
                    <div class="cart-item-info">
                        <div class="cart-item-title">DPN Hotel - Phòng ${item.number}</div>
                        <div class="cart-item-details">
                            <div><i class="fa-regular fa-calendar"></i> Nhận: ${item.checkIn}</div>
                            <div><i class="fa-regular fa-calendar-check"></i> Trả: ${item.checkOut}</div>
                            <div><i class="fa-regular fa-moon"></i> ${item.nights} đêm</div>
                        </div>
                        <div class="cart-item-price">${formatVND(itemTotal)}</div>
                    </div>
                    <button class="btn-remove-cart" onclick="removeFromCart(${index})"><i class="fa-solid fa-trash-can"></i></button>
                </div>`;
        });
        
        document.getElementById('cartTotalRooms').innerText = `${cart.length} phòng`;
        document.getElementById('cartTotalNights').innerText = `${totalNights} đêm`;
        document.getElementById('cartTotalPrice').innerText = formatVND(totalPrice);
    }
}

function removeFromCart(index) { 
    cart.splice(index, 1); 
    localStorage.setItem('hotel_cart', JSON.stringify(cart)); 
    updateCartUI(); 
}

function openCartModal() { updateCartUI(); document.getElementById('cartModal').style.display = 'flex'; }
function closeCartModal() { document.getElementById('cartModal').style.display = 'none'; }

let currentDiscountPercent = 0;

function openCheckoutModal() {
    if(cart.length === 0) { 
        showToast('Chú ý!', 'Giỏ hàng của bạn đang trống!', 'error'); return; 
    }
    closeCartModal();
    document.getElementById('checkoutModal').style.display = 'flex';
    
    const list = document.getElementById('checkoutItemsList');
    list.innerHTML = '';
    let totalNights = 0, totalPrice = 0;
    
    cart.forEach(item => {
        totalNights += item.nights; totalPrice += (item.priceRaw * item.nights);
        list.innerHTML += `
            <div class="chk-item">
                <img src="${item.image}">
                <div class="chk-item-text">
                    <h4>Phòng ${item.number}</h4>
                    <p>${item.checkIn} - ${item.checkOut} (${item.nights} đêm)</p>
                    <p style="color:var(--danger); font-weight:600;">${formatVND(item.priceRaw * item.nights)}</p>
                </div>
            </div>`;
    });
    
    document.getElementById('chkRoomCountBadge').innerText = cart.length;
    document.getElementById('chkTotalNights').innerText = `${totalNights} đêm`;
    document.getElementById('chkTotalPriceLeft').innerText = formatVND(totalPrice);
    document.getElementById('chkSummaryRooms').innerText = `${cart.length} phòng`;
    document.getElementById('chkSummaryNights').innerText = `${totalNights} đêm`;
    document.getElementById('chkSubtotal').innerText = formatVND(totalPrice);
    document.getElementById('chkSubtotal').dataset.rawTotal = totalPrice;
    
    currentDiscountPercent = 0;
    document.getElementById('chkDiscountCode').value = '';
    document.getElementById('chkDiscountRow').style.display = 'none';
    document.getElementById('discountMessage').style.display = 'none';
    document.getElementById('chkFinalPrice').innerText = formatVND(totalPrice);
    document.getElementById('chkName').value = sessionStorage.getItem('current_user') || '';
}

let appliedCouponCode = ''; 

function applyDiscount() {
    const codeInput = document.getElementById('chkDiscountCode').value.trim().toUpperCase();
    const messageDiv = document.getElementById('discountMessage');
    const rawTotal = parseFloat(document.getElementById('chkSubtotal').dataset.rawTotal);
    const currentUser = sessionStorage.getItem('current_user') || 'guest';
    const availableCoupons = JSON.parse(localStorage.getItem('hotel_coupons')) || [];
    const usedCoupons = JSON.parse(localStorage.getItem(`used_coupons_${currentUser}`)) || [];
    const couponObj = availableCoupons.find(c => c.code === codeInput);

    if (!couponObj) { showDiscountError('Mã giảm giá không tồn tại!'); return; }
    if (usedCoupons.includes(codeInput)) { showDiscountError('Bạn đã sử dụng mã giảm giá này rồi!'); return; }
    if (couponObj.qty <= 0) { showDiscountError('Mã giảm giá này đã hết lượt sử dụng!'); return; }

    currentDiscountPercent = couponObj.percent;
    appliedCouponCode = codeInput; 
    const discountAmount = (rawTotal * currentDiscountPercent) / 100;
    const finalPrice = rawTotal - discountAmount;
    
    messageDiv.style.display = 'block';
    messageDiv.style.color = '#10b981';
    messageDiv.innerHTML = `<i class="fa-solid fa-circle-check"></i> Đã áp dụng mã giảm ${currentDiscountPercent}%`;
    document.getElementById('chkDiscountRow').style.display = 'flex';
    document.getElementById('chkDiscountAmount').innerText = `- ${formatVND(discountAmount)}`;
    document.getElementById('chkFinalPrice').innerText = formatVND(finalPrice);
}

function showDiscountError(msg) {
    currentDiscountPercent = 0;
    appliedCouponCode = '';
    const messageDiv = document.getElementById('discountMessage');
    messageDiv.style.display = 'block';
    messageDiv.style.color = '#ef4444';
    messageDiv.innerHTML = `<i class="fa-solid fa-circle-xmark"></i> ${msg}`;
    const rawTotal = parseFloat(document.getElementById('chkSubtotal').dataset.rawTotal);
    document.getElementById('chkDiscountRow').style.display = 'none';
    document.getElementById('chkFinalPrice').innerText = formatVND(rawTotal);
}

function closeCheckoutModal() { document.getElementById('checkoutModal').style.display = 'none'; }

function openUserProfile(defaultTab = 'info') {
    const modal = document.getElementById('userProfileModal');
    if(!modal) return;
    
    currentUserOrderFilter = 'all';
    const orderTabs = document.querySelectorAll('.profile-tabs .profile-tab');
    if(orderTabs.length > 0) {
        orderTabs.forEach(el => el.classList.remove('active'));
        orderTabs[0].classList.add('active'); 
    }

    modal.style.display = 'flex';
    const username = sessionStorage.getItem('current_user') || 'Người dùng';
    document.getElementById('profileName').innerText = username;
    
    const email = username.toLowerCase().replace(/\s/g, '') + '@gmail.com';
    document.getElementById('profileEmail').innerText = email;
    
    const avatarImg = document.getElementById('profileAvatar');
    if(avatarImg) avatarImg.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=ffffff&color=ef4444&bold=true`;
    
    loadProfileInfo(username, email);
    switchProfileTab(defaultTab);
    
    const menuItems = document.querySelectorAll('.profile-menu-item');
    if (menuItems.length > 2) {
        if (defaultTab === 'orders') setActiveMenuItem(menuItems[1]);
        else if (defaultTab === 'messages') setActiveMenuItem(menuItems[2]);
        else setActiveMenuItem(menuItems[0]);

        if (defaultTab === 'orders') fetchUserProfileBookings();
        if (defaultTab === 'messages') fetchUserMessages();
    }
    
    document.querySelectorAll('.profile-menu-item').forEach(item => {
        item.onclick = function(e) {
            e.preventDefault();
            const text = this.innerText.trim();
            if (text.includes('Thông tin cá nhân')) {
                switchProfileTab('info');
                setActiveMenuItem(this);
            } else if (text.includes('Đơn hàng của tôi')) {
                switchProfileTab('orders');
                setActiveMenuItem(this);
                fetchUserProfileBookings(); 
            } else if (text.includes('Hộp thư hỗ trợ')) { 
                switchProfileTab('messages');
                setActiveMenuItem(this);
                fetchUserMessages(); 
            } else if (text.includes('Đăng xuất')) {
                logout();
            }
        };
    });

    const profileForm = document.getElementById('profileInfoForm');
    if(profileForm) {
        profileForm.onsubmit = function(e) {
            e.preventDefault();
            saveProfileInfo(username);
        };
    }
}

function switchProfileTab(tab) {
    const infoTab = document.getElementById('profileInfoTab');
    const ordersTab = document.getElementById('profileOrdersTab');
    const messagesTab = document.getElementById('profileMessagesTab');
    
    if(infoTab && ordersTab && messagesTab) {
        infoTab.classList.remove('active');
        ordersTab.classList.remove('active');
        messagesTab.classList.remove('active');

        if (tab === 'info') infoTab.classList.add('active');
        else if (tab === 'orders') ordersTab.classList.add('active');
        else if (tab === 'messages') messagesTab.classList.add('active');
    }
}

function setActiveMenuItem(activeItem) {
    document.querySelectorAll('.profile-menu-item').forEach(item => item.classList.remove('active'));
    activeItem.classList.add('active');
}

function loadProfileInfo(username, defaultEmail) {
    const saved = localStorage.getItem(`user_profile_${username}`);
    let profile = saved ? JSON.parse(saved) : { fullName: username, phone: '', address: '', birthdate: '' };
    
    if(document.getElementById('profileFullName')) document.getElementById('profileFullName').value = profile.fullName || username;
    if(document.getElementById('profilePhone')) document.getElementById('profilePhone').value = profile.phone || '';
    if(document.getElementById('profileAddress')) document.getElementById('profileAddress').value = profile.address || '';
    if(document.getElementById('profileBirthdate')) document.getElementById('profileBirthdate').value = profile.birthdate || '';
    if(document.getElementById('profileEmailInput')) document.getElementById('profileEmailInput').value = defaultEmail;
    if(document.getElementById('profileName')) document.getElementById('profileName').innerText = profile.fullName || username;
}

function saveProfileInfo(username) {
    const fullName = document.getElementById('profileFullName').value.trim();
    const phone = document.getElementById('profilePhone').value.trim();
    const address = document.getElementById('profileAddress').value.trim();
    const birthdate = document.getElementById('profileBirthdate').value;
    
    if (!fullName) { 
        showToast('Lỗi!', 'Vui lòng nhập họ tên.', 'error'); return; 
    }
    
    const profileData = { fullName, phone, address, birthdate };
    localStorage.setItem(`user_profile_${username}`, JSON.stringify(profileData));
    
    document.getElementById('profileName').innerText = fullName;
    document.getElementById('userNameDisplay').innerText = fullName; 
    showToast('Thành công!', 'Thông tin cá nhân của bạn đã được cập nhật.', 'success');
}

function closeUserProfile() { document.getElementById('userProfileModal').style.display = 'none'; }

function filterUserOrders(type, btnElement) {
    currentUserOrderFilter = type;
    document.querySelectorAll('.profile-tabs .profile-tab').forEach(btn => btn.classList.remove('active'));
    if(btnElement) btnElement.classList.add('active');
    fetchUserProfileBookings();
}

function fetchUserProfileBookings() {
    const tbody = document.getElementById('profileBookingsData');
    if(!tbody) return;
    const userRole = sessionStorage.getItem('user_role');
    const username = sessionStorage.getItem('current_user');
    tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; padding: 40px; color: #64748b;"><i class="fa-solid fa-spinner fa-spin"></i> Đang tải dữ liệu...</td></tr>';

    fetch(`api/get_bookings.php?role=${userRole}&username=${username}`).then(res => res.json()).then(data => {
        tbody.innerHTML = ''; 
        
        let displayData = data;
        if (currentUserOrderFilter === 'pending') {
            displayData = data.filter(b => {
                let st = b.status || 'Chờ xác nhận';
                if (b.cancel_request == 1 && st !== 'Đã hủy') st = 'Chờ hủy';
                return st === 'Chờ xác nhận' || st === 'Chờ hủy';
            });
        }

        if(displayData.length === 0) { 
            tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; padding: 40px; color: #64748b;">Không có đơn hàng nào trong mục này.</td></tr>'; 
            return; 
        }
        
        displayData.forEach(b => {
            const orderId = `68D65${b.id}A3917`;
            let currentStatus = b.status || 'Chờ xác nhận';
            if (b.cancel_request == 1 && currentStatus !== 'Đã hủy') { currentStatus = 'Chờ hủy'; }

            let statusHtml = ''; 
            let actionHtml = '';

            if (currentStatus === 'Chờ hủy') {
                statusHtml = `<span class="status-badge-outline status-pending" style="color:#f59e0b; border-color:#fcd34d;"><i class="fa-regular fa-clock"></i> Chờ hủy</span>`;
                actionHtml = `<button class="btn-profile-action btn-detail-blue" onclick="printInvoice(${b.id})">Chi tiết</button>`;
            } else if (currentStatus === 'Đã hủy') {
                statusHtml = `<span class="status-badge-outline" style="color:#ef4444; border-color:#fca5a5; background:#fef2f2;">Đã hủy</span>`;
                actionHtml = `<button class="btn-profile-action btn-detail-blue" onclick="printInvoice(${b.id})">Chi tiết</button>`;
            } else if (currentStatus === 'Hoàn thành') {
                statusHtml = `<span class="status-badge-outline" style="color:#10b981; border-color:#6ee7b7; background:#ecfdf5;">Hoàn thành</span>`;
                actionHtml = `<button class="btn-profile-action btn-detail-blue" onclick="printInvoice(${b.id})">Chi tiết</button>`;
            } else if (currentStatus === 'Đã xác nhận') {
                statusHtml = `<span class="status-badge-outline" style="color:#3b82f6; border-color:#93c5fd; background:#eff6ff;">Đã xác nhận</span>`;
                actionHtml = `
                    <button class="btn-profile-action" style="background:#f59e0b; color:white; border:none;" title="Gọi thêm dịch vụ" onclick="openCustomerServiceModal(${b.id})"><i class="fa-solid fa-bell-concierge"></i> Dịch vụ</button>
                    <button class="btn-profile-action btn-detail-blue" onclick="printInvoice(${b.id})">Chi tiết</button>`;
            } else { 
                statusHtml = `<span class="status-badge-outline status-pending"><i class="fa-regular fa-clock"></i> Chờ xác nhận</span>`;
                actionHtml = `
                    <button class="btn-profile-action" style="background:#f59e0b; color:white; border:none;" title="Gọi thêm dịch vụ" onclick="openCustomerServiceModal(${b.id})"><i class="fa-solid fa-bell-concierge"></i> Dịch vụ</button>
                    <button class="btn-profile-action btn-detail-blue" onclick="printInvoice(${b.id})">Chi tiết</button>
                    <button class="btn-profile-action btn-cancel-outline" onclick="requestCancel(${b.id})">Hủy đơn</button>`;
            }

            let payText = b.payment_method || 'vnpay';
            let payHtml = '';
            if (payText === 'vnpay') payHtml = '<span style="border: 1px solid #93c5fd; color: #3b82f6; padding: 3px 8px; border-radius: 4px; font-size: 10px; font-weight: 600;">VNPay</span>';
            else if (payText === 'momo') payHtml = '<span style="border: 1px solid #f9a8d4; color: #db2777; padding: 3px 8px; border-radius: 4px; font-size: 10px; font-weight: 600;">MoMo</span>';
            else if (payText === 'zalopay') payHtml = '<span style="border: 1px solid #6ee7b7; color: #059669; padding: 3px 8px; border-radius: 4px; font-size: 10px; font-weight: 600;">ZaloPay</span>';
            else payHtml = '<span style="border: 1px solid #cbd5e1; color: #475569; padding: 3px 8px; border-radius: 4px; font-size: 10px; font-weight: 600;">Tiền mặt</span>';
            
            let priceFormat = formatVND(b.total_price || 350000);

            tbody.innerHTML += `
                <tr>
                    <td style="font-weight: 600; color: #475569;">${orderId}</td>
                    <td>${b.created_at.split(' ')[0]}</td>
                    <td><strong style="color: #1e293b;">DPN Hotel</strong><br><span style="color:#64748b; font-size:11px;">Phòng ${b.room_number}</span></td>
                    <td><div style="color:#10b981; margin-bottom:3px;">Nhận: ${b.check_in}</div><div style="color:#ef4444;">Trả: ${b.check_out}</div></td>
                    <td style="font-weight: 700; color: #ef4444;">${priceFormat}</td>
                    <td>${payHtml}</td>
                    <td>${statusHtml}</td>
                    <td style="display:flex; gap:5px; justify-content:center;">${actionHtml}</td>
                </tr>`;
        });
    });
}

// 1. HÀM LẤY VÀ HIỂN THỊ TIN NHẮN (DẠNG CHAT)
function fetchUserMessages() {
    const username = sessionStorage.getItem('current_user');
    const email = username.toLowerCase().replace(/\s/g, '') + '@gmail.com';
    const container = document.getElementById('userMessagesList');
    if(!container) return;

    container.innerHTML = '<div style="text-align:center; padding:20px; color:#64748b;"><i class="fa-solid fa-spinner fa-spin"></i> Đang tải...</div>';

    fetch(`api/get_my_messages.php?email=${encodeURIComponent(email)}`)
    .then(res => res.json())
    .then(data => {
        container.innerHTML = '';
        if(data.length === 0) {
            container.innerHTML = '<div style="text-align:center; margin:auto; color:#64748b;"><i class="fa-regular fa-envelope" style="font-size: 40px; color: #cbd5e1; margin-bottom: 10px;"></i><br>Bạn chưa có tin nhắn nào. Hãy bắt đầu trò chuyện!</div>';
            return;
        }

        data.forEach(msg => {
            let date = new Date(msg.date).toLocaleString('vi-VN');
            
            // Bong bóng chat của Khách (Bên phải)
            container.innerHTML += `
                <div style="display: flex; flex-direction: column; align-items: flex-end;">
                    <div style="background: #3b82f6; color: white; padding: 12px 16px; border-radius: 12px 0 12px 12px; max-width: 80%; box-shadow: 0 2px 5px rgba(59,130,246,0.2);">
                        <p style="font-size: 14px; line-height: 1.5; margin: 0;">${msg.message}</p>
                    </div>
                    <span style="font-size: 11px; color: #94a3b8; margin-top: 4px; margin-right: 5px;">Bạn - ${date}</span>
                </div>
            `;

            // Bong bóng chat của Admin (Bên trái)
            if(msg.reply) {
                container.innerHTML += `
                    <div style="display: flex; flex-direction: column; align-items: flex-start; margin-bottom: 10px;">
                        <div style="display: flex; gap: 8px; align-items: flex-end;">
                            <div style="width: 30px; height: 30px; background: #ef4444; color: white; border-radius: 50%; display: flex; justify-content: center; align-items: center; font-size: 12px;"><i class="fa-solid fa-hotel"></i></div>
                            <div style="background: #ffffff; color: #1e293b; padding: 12px 16px; border-radius: 0 12px 12px 12px; max-width: 80%; border: 1px solid #e2e8f0; box-shadow: 0 2px 5px rgba(0,0,0,0.05);">
                                <p style="font-size: 14px; line-height: 1.5; margin: 0;">${msg.reply}</p>
                            </div>
                        </div>
                        <span style="font-size: 11px; color: #94a3b8; margin-top: 4px; margin-left: 40px;">Lễ tân DPN Hotel</span>
                    </div>
                `;
            }
        });

        // Tự động cuộn xuống tin nhắn mới nhất
        container.scrollTop = container.scrollHeight;
    })
    .catch(err => {
        container.innerHTML = '<p style="text-align:center; color: #ef4444;">Lỗi khi tải tin nhắn.</p>';
    });
}

// 2. HÀM GỬI TIN NHẮN MỚI TỪ KHUNG CHAT
function sendChatMessage() {
    const input = document.getElementById('chatMessageInput');
    const message = input.value.trim();
    if(!message) return;

    const username = sessionStorage.getItem('current_user') || 'Khách hàng';
    const email = username.toLowerCase().replace(/\s/g, '') + '@gmail.com';

    input.disabled = true; // Khóa ô nhập để tránh spam

    fetch('api/send_message.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: username, email: email, message: message })
    })
    .then(res => res.json())
    .then(data => {
        if(data.status === 'success') {
            input.value = ''; // Xóa ô nhập
            input.disabled = false;
            fetchUserMessages(); // Load lại khung chat để thấy tin nhắn vừa gửi
        } else {
            showToast('Lỗi!', data.message, 'error');
            input.disabled = false;
        }
    })
    .catch(err => {
        showToast('Lỗi kết nối', 'Không thể gửi tin nhắn lúc này.', 'error');
        input.disabled = false;
    });
}

function printInvoice(id) { window.open(`export_invoice.php?id=${id}`, '_blank', 'width=900,height=800'); }
function requestCancel(id) { 
    fetch('api/request_cancel.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: id }) })
    .then(() => fetchUserProfileBookings()); 
}

function openCustomerServiceModal(bookingId) {
    document.getElementById('customerServiceModal').style.display = 'flex';
    document.getElementById('custSrvBookingId').value = bookingId;
    document.getElementById('custSrvQty').value = 1;
    
    fetch('api/get_services.php')
        .then(res => res.json())
        .then(data => {
            const select = document.getElementById('custSrvSelect');
            select.innerHTML = '';
            data.forEach(s => {
                select.innerHTML += `<option value="${s.id}">${s.service_name} - ${formatVND(s.price)}</option>`;
            });
        })
        .catch(err => showToast('Lỗi!', 'Không thể tải danh sách dịch vụ.', 'error'));
}

function closeCustomerServiceModal() { document.getElementById('customerServiceModal').style.display = 'none'; }

function submitCustomerService() {
    const booking_id = document.getElementById('custSrvBookingId').value;
    const service_id = document.getElementById('custSrvSelect').value;
    const quantity = document.getElementById('custSrvQty').value;

    fetch('api/add_booking_service.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ booking_id, service_id, quantity })
    })
    .then(res => res.json())
    .then(data => {
        if(data.status === 'success') {
            showToast('Thành công!', 'Ghi nhận dịch vụ thành công! Khách sạn sẽ sớm chuẩn bị cho bạn.', 'success');
            closeCustomerServiceModal();
            fetchUserProfileBookings(); 
        } else {
            showToast('Lỗi!', data.message, 'error');
        }
    })
    .catch(err => showToast('Lỗi kết nối', 'Có lỗi xảy ra khi gọi dịch vụ!', 'error'));
}

// CÁC HÀM MODAL GIỚI THIỆU & LIÊN HỆ
function openAboutModal() { document.getElementById('aboutModal').style.display = 'flex'; }
function closeAboutModal() { document.getElementById('aboutModal').style.display = 'none'; }

function openContactModal() { document.getElementById('contactModal').style.display = 'flex'; }
function closeContactModal() { document.getElementById('contactModal').style.display = 'none'; }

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