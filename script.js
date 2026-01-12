let currentUser = null;
let currentRole = null;
let cropper = null;

window.onload = async function() {
    if(localStorage.getItem('darkMode') === 'true') {
        document.body.classList.add('dark-mode');
    }
    try {
        await checkSession();
        await loadSiteContent();
        await loadSchedule();
    } catch (e) { console.error(e); }
    showPage('home');
};

function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    localStorage.setItem('darkMode', document.body.classList.contains('dark-mode'));
}

function toggleMenu() {
    const navLinks = document.querySelector('.nav-links');
    navLinks.classList.toggle('nav-active');
}

function showPage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active-page'));
    document.getElementById(pageId).classList.add('active-page');

    // Close mobile menu if open
    const navLinks = document.querySelector('.nav-links');
    if (navLinks.classList.contains('nav-active')) {
        navLinks.classList.remove('nav-active');
    }

    document.querySelectorAll('.nav-links li').forEach(li => li.classList.remove('active'));
    const nav = document.getElementById('nav-' + pageId);
    if(nav) nav.classList.add('active');

    if(pageId === 'gallery') loadGallery();
    if(pageId === 'guestbook') loadComments();
    if(pageId === 'booking') {
        loadSchedule();
        initTimeSelectors();
    }
    if(pageId === 'services') loadServicesAndGear();
    if(pageId === 'events') loadEvents();
    if(pageId === 'staff') loadStaff();
    if(pageId === 'about') loadAboutUs();
    if(pageId === 'membership' && ['admin', 'super_admin'].includes(currentRole)) {
        loadAdminData();
        loadAdminEvents();
        if(currentRole === 'super_admin') {
            loadUserList();
            loadAdminServicesAndGear();
            loadAdminStaff();
        }
    }
}

function initTimeSelectors() {
    // Populate hours 00-23
    const hours = Array.from({length: 24}, (_, i) => i.toString().padStart(2, '0'));
    const sH = document.getElementById('start-hour');
    const eH = document.getElementById('end-hour');
    if(sH && eH && sH.options.length === 0) {
        hours.forEach(h => {
            sH.add(new Option(h, h));
            eH.add(new Option(h, h));
        });
        // Default to something reasonable
        sH.value = '12'; eH.value = '14';
    }
}

async function checkSession() {
    try {
        const res = await fetch('/api/check_session.php');
        const data = await res.json();
        if (data.is_login) {
            currentUser = data.username;
            currentRole = data.role;
            updateUIForLogin();
        }
    } catch (e) {}
}

function updateUIForLogin() {
    document.getElementById('auth-title').innerText = `当前: ${currentUser} (${currentRole})`;
    document.getElementById('btn-login').style.display = 'none';
    const panel = document.getElementById('admin-panel');
    const badge = document.getElementById('admin-badge');
    if(['admin', 'super_admin'].includes(currentRole)) {
        panel.style.display = 'block';
        document.querySelectorAll('.admin-col').forEach(c => c.style.display = 'table-cell');
        badge.innerText = currentRole === 'super_admin' ? "超级管理面板" : "管理面板";
        badge.style.background = currentRole === 'super_admin' ? "red" : "black";
        document.getElementById('cms-section').style.display = currentRole === 'super_admin' ? 'block' : 'none';
        loadAdminData();
        if(currentRole === 'super_admin') loadUserList();
    }
}

async function handleLogin() {
    const u = document.getElementById('auth-user').value;
    const p = document.getElementById('auth-pass').value;
    const res = await fetch('/api/login.php', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ username: u, password: p }) });
    const data = await res.json();
    if(res.ok) {
        currentUser = data.username; currentRole = data.role;
        alert(`登录成功: ${data.role}`); updateUIForLogin(); showPage('membership');
    } else { alert(data.message); }
}

async function handleRegister() {
    const u = document.getElementById('auth-user').value;
    const p = document.getElementById('auth-pass').value;
    const res = await fetch('/api/register.php', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ username: u, password: p }) });
    alert((await res.json()).message);
}

// 画廊：加载、删除、查看
let allPhotos = [];
let currentFilter = 'all';

async function loadGallery() {
    try {
        const res = await fetch('/api/gallery.php');
        allPhotos = await res.json();
        renderGallery();
    } catch(e) {}
}

function renderGallery() {
    const container = document.getElementById('gallery-list');
    const filtered = currentFilter === 'all' ? allPhotos : allPhotos.filter(p => p.category === currentFilter);

    container.innerHTML = filtered.length ? '' : '<p>暂无图片</p>';
    filtered.forEach(p => {
        let delBtn = '';
        if(['admin', 'super_admin'].includes(currentRole)) {
            delBtn = `<button class="del-photo-btn" onclick="event.stopPropagation(); deleteGalleryPhoto(${p.id})">删除</button>`;
        }
        container.innerHTML += `
            <div class="gallery-item">
                ${delBtn}
                <img src="${p.url}" loading="lazy" onclick="viewImage('${p.url}')">
                <div style="font-size:0.8rem; padding-top:5px; display:flex; justify-content:space-between;">
                    <span>By: ${p.uploader}</span>
                    <span style="background:var(--accent-yellow); padding:0 5px;">${p.category || 'general'}</span>
                </div>
            </div>`;
    });
}

function filterGallery(category, btn) {
    currentFilter = category;
    document.querySelectorAll('.filter-buttons button').forEach(b => b.classList.remove('active'));
    if(btn) btn.classList.add('active');
    renderGallery();
}

async function deleteGalleryPhoto(id) {
    if(!confirm("确认删除此图片？")) return;
    const res = await fetch(`/api/gallery.php?id=${id}`, { method: 'DELETE' });
    if(res.ok) { alert("已删除"); loadGallery(); }
}

function viewImage(url) {
    const box = document.getElementById('lightbox');
    document.getElementById('lightbox-img').src = url;
    box.style.display = 'flex';
}
function closeView() { document.getElementById('lightbox').style.display = 'none'; }

// 上传
async function uploadFile(inputId, type, extraData, callback) {
    if (!currentUser) return alert("请先登录");
    const file = document.getElementById(inputId).files[0];
    if(!file) return alert("请选择文件");
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);
    if(extraData) {
        for(let key in extraData) formData.append(key, extraData[key]);
    }

    try {
        const res = await fetch('/api/upload.php', { method: 'POST', body: formData });
        const data = await res.json();
        if(res.ok && callback) callback(data.url);
        else alert(data.message);
    } catch(e) { alert("上传错误，请重试"); }
}
async function uploadGalleryPhoto() {
    const cat = document.getElementById('gallery-category').value;
    await uploadFile('gallery-upload', 'gallery', {category: cat}, () => { alert("上传成功，等待审核"); loadGallery(); });
}

// 排班 & 日历
let currentYear = new Date().getFullYear();
let currentMonth = new Date().getMonth(); // 0-11
let allSchedules = [];

// New Add Schedule Logic
function openAddScheduleModal(dateStr) {
    document.getElementById('new-schedule-date').value = dateStr;
    document.getElementById('edit-schedule-id').value = ''; // Clear ID for new
    document.getElementById('add-schedule-title').innerText = "添加排班";
    document.getElementById('btn-save-schedule').innerText = "确认添加";

    // Reset fields
    document.getElementById('new-schedule-photographer').value = '';
    document.getElementById('new-schedule-model').value = '';
    document.getElementById('new-schedule-qq').value = '';
    document.getElementById('new-schedule-role').value = '';

    // Default time
    document.getElementById('start-hour').value = '12';
    document.getElementById('end-hour').value = '14';
    document.getElementById('start-min').value = '00';
    document.getElementById('end-min').value = '00';

    // Hide details modal, show add modal
    document.getElementById('schedule-modal').style.display = 'none';
    document.getElementById('add-schedule-modal').style.display = 'flex';
}

function openEditScheduleModal(s) {
    if(currentRole !== 'super_admin') return;

    document.getElementById('new-schedule-date').value = s.date;
    document.getElementById('edit-schedule-id').value = s.id;
    document.getElementById('add-schedule-title').innerText = "修改排班 (超级管理员)";
    document.getElementById('btn-save-schedule').innerText = "保存修改";

    // Fill fields
    document.getElementById('new-schedule-type').value = s.type;
    document.getElementById('new-schedule-studio').value = s.studio;
    document.getElementById('new-schedule-photographer').value = s.photographer;
    document.getElementById('new-schedule-model').value = s.model_name;
    document.getElementById('new-schedule-qq').value = s.qq_number;
    document.getElementById('new-schedule-role').value = s.role_name;

    // Parse time slot "12:00-14:30"
    const parts = s.time_slot.split('-');
    if(parts.length === 2) {
        const start = parts[0].split(':');
        const end = parts[1].split(':');
        if(start.length===2 && end.length===2) {
            document.getElementById('start-hour').value = start[0];
            document.getElementById('start-min').value = start[1];
            document.getElementById('end-hour').value = end[0];
            document.getElementById('end-min').value = end[1];
        }
    }

    // Hide details modal, show add modal
    document.getElementById('schedule-modal').style.display = 'none';
    document.getElementById('add-schedule-modal').style.display = 'flex';
}

function closeAddScheduleModal() {
    document.getElementById('add-schedule-modal').style.display = 'none';
}

async function submitNewSchedule() {
    const id = document.getElementById('edit-schedule-id').value;
    const date = document.getElementById('new-schedule-date').value;
    const type = document.getElementById('new-schedule-type').value;
    const studio = document.getElementById('new-schedule-studio').value;

    const sH = document.getElementById('start-hour').value;
    const sM = document.getElementById('start-min').value;
    const eH = document.getElementById('end-hour').value;
    const eM = document.getElementById('end-min').value;
    const time_slot = `${sH}:${sM}-${eH}:${eM}`;

    const photographer = document.getElementById('new-schedule-photographer').value;
    const model = document.getElementById('new-schedule-model').value;
    const qq = document.getElementById('new-schedule-qq').value;
    const role = document.getElementById('new-schedule-role').value;

    const data = { type, studio, date, time_slot, photographer, model_name: model, qq_number: qq, role_name: role };

    try {
        let res;
        if(id) {
            // Update
            res = await fetch(`/api/admin/schedule.php?id=${id}`, { method: 'PUT', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data) });
        } else {
            // Create
            res = await fetch('/api/admin/schedule.php', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data) });
        }

        if(res.ok) {
            alert(id ? "修改成功" : "添加成功");
            closeAddScheduleModal();
            loadSchedule(); // Reloads calendar
            // Optionally reopen the details modal for that date
            setTimeout(() => openScheduleModal(date), 500);
        } else {
            const err = await res.json();
            alert("操作失败: " + (err.message || ""));
        }
    } catch(e) { alert("Error: " + e); }
}

async function loadSchedule() {
    // Load Staff Profiles First (used for photographers bar in schedule)
    // We can reuse loadStaff logic but simplify
    const res = await fetch('/api/staff.php');
    const staffList = await res.json();
    const pBar = document.getElementById('photographers-bar');
    if(pBar) {
        // Only show photographers here? Or all staff? Usually photographers for schedule
        const photogs = staffList.filter(s => s.role === 'photographer');
        pBar.innerHTML = photogs.map(p => `
            <div class="staff-card" onclick="openStaffModal(${p.id})">
                <img src="${p.avatar_url || 'https://via.placeholder.com/80'}" class="staff-avatar">
                <div style="font-weight:bold;">${p.name}</div>
                <div style="font-size:0.8rem;">${p.role === 'photographer' ? '摄影师' : '化妆师'}</div>
            </div>
        `).join('');
    }

    // Load Schedule Data
    const sRes = await fetch('/api/schedule.php');
    allSchedules = await sRes.json();
    renderCalendar(currentYear, currentMonth);
}

function renderCalendar(year, month) {
    const date = new Date(year, month, 1);
    const monthName = date.toLocaleString('zh-CN', { month: 'long', year: 'numeric' });
    document.getElementById('current-month-label').innerText = monthName;

    const calendarView = document.getElementById('calendar-view');
    calendarView.innerHTML = '';

    // Days in Month
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayIndex = date.getDay(); // 0=Sun

    // Empty slots
    for(let i=0; i<firstDayIndex; i++) {
        calendarView.innerHTML += `<div class="calendar-day empty"></div>`;
    }

    // Days
    for(let i=1; i<=daysInMonth; i++) {
        // Format date string YYYY-MM-DD to match DB
        const monthStr = (month + 1).toString().padStart(2, '0');
        const dayStr = i.toString().padStart(2, '0');
        const dateStr = `${year}-${monthStr}-${dayStr}`;

        // Filter schedules for this day and Sort by time
        const daySchedules = allSchedules
            .filter(s => s.date === dateStr)
            .sort((a, b) => a.time_slot.localeCompare(b.time_slot));

        let content = `<div class="day-number">${i}</div>`;
        daySchedules.forEach(s => {
             // Determine color class
             let studioClass = 'studio-wuying';
             if (s.studio === '圣诞棚') studioClass = 'studio-shengdan';
             if (s.studio === '赛博棚') studioClass = 'studio-saibo';

             // Full info for tooltip
             const tooltip = `时间: ${s.time_slot}\n影棚: ${s.studio}\n摄影师: ${s.photographer}\n角色: ${s.role_name}\n模特: ${s.model_name}`;

             content += `
                <div class="schedule-item ${studioClass}" title="${tooltip}">
                    <div class="view-pc">
                        <span style="font-weight:bold;">${s.time_slot}</span> ${s.photographer}
                    </div>
                    <div class="view-mobile">
                        <span class="mobile-time">${s.time_slot}</span>
                        <span class="mobile-info">${s.studio} | 摄影:${s.photographer}</span>
                    </div>
                </div>`;
        });

        calendarView.innerHTML += `<div class="calendar-day" onclick="openScheduleModal('${dateStr}')">${content}</div>`;
    }
}

function openScheduleModal(dateStr) {
    const daySchedules = allSchedules
        .filter(s => s.date === dateStr)
        .sort((a, b) => a.time_slot.localeCompare(b.time_slot));
    const modal = document.getElementById('schedule-modal');
    const body = document.getElementById('schedule-modal-body');
    const actions = document.getElementById('schedule-admin-actions');

    let html = `<h4 style="margin-bottom:15px; border-bottom:2px solid black;">${dateStr}</h4>`;

    if(daySchedules.length === 0) {
        html += `<p>暂无排班</p>`;
    } else {
        html += daySchedules.map(s => {
            let studioClass = 'studio-wuying';
            if (s.studio === '圣诞棚') studioClass = 'studio-shengdan';
            if (s.studio === '赛博棚') studioClass = 'studio-saibo';

            // Serialize object for edit function
            const sJson = JSON.stringify(s).replace(/"/g, '&quot;');

            return `
            <div style="border:2px solid var(--main-black); padding:10px; margin-bottom:10px; position:relative;" class="${studioClass}">
                ${currentRole === 'super_admin' ? `
                    <div style="position:absolute; top:5px; right:5px; display:flex; gap:5px;">
                        <button onclick="openEditScheduleModal(${sJson})" style="background:white; color:black; border:1px solid black; cursor:pointer; padding:0 5px;">修改</button>
                        <button onclick="deleteSchedule(${s.id})" style="background:red; color:white; border:1px solid black; cursor:pointer; padding:0 5px;">删除</button>
                    </div>
                ` : ''}

                <div><b>${s.time_slot}</b> <span style="background:white; padding:0 3px; border:1px solid black;">${s.type}</span></div>
                <div>影棚: ${s.studio}</div>
                <div>摄影: ${s.photographer}</div>
                <div>模特: ${s.model_name} / ${s.role_name}</div>
                ${['admin', 'super_admin'].includes(currentRole) ? `<div style="font-size:0.8rem; color:#1a1a1a;">QQ: ${s.qq_number}</div>` : ''}
                ${currentRole === 'super_admin' && s.created_by ? `<div style="font-size:0.8rem; color:#333; margin-top:5px; border-top:1px dashed black;">操作员: ${s.created_by}</div>` : ''}
            </div>
        `}).join('');
    }
    body.innerHTML = html;

    // Admin Add Button
    if(['admin', 'super_admin'].includes(currentRole)) {
        actions.innerHTML = `<button class="brutal-btn sm full" style="background:var(--accent-blue);" onclick="openAddScheduleModal('${dateStr}')">+ 添加排班</button>`;
    } else {
        actions.innerHTML = '';
    }

    modal.style.display = 'flex';
}
function closeScheduleModal() { document.getElementById('schedule-modal').style.display = 'none'; }

function changeMonth(offset) {
    currentMonth += offset;
    if(currentMonth > 11) { currentMonth = 0; currentYear++; }
    if(currentMonth < 0) { currentMonth = 11; currentYear--; }
    renderCalendar(currentYear, currentMonth);
}

async function deleteSchedule(id) { if(confirm("确认删除此排班?")) { await fetch(`/api/admin/schedule.php?id=${id}`, { method: 'DELETE' }); loadSchedule(); } }

// Staff (Photographer & MUA) Logic
let allStaff = [];

async function loadStaff() {
    const res = await fetch('/api/staff.php');
    allStaff = await res.json();

    const pList = document.getElementById('photographer-list');
    const mList = document.getElementById('mua-list');

    if(pList) {
        pList.innerHTML = allStaff.filter(s => s.role === 'photographer').map(s => createStaffCard(s)).join('');
    }
    if(mList) {
        mList.innerHTML = allStaff.filter(s => s.role === 'makeup_artist').map(s => createStaffCard(s)).join('');
    }
}

function createStaffCard(s) {
    return `
        <div class="staff-card" onclick="openStaffModal(${s.id})">
            <img src="${s.avatar_url || 'https://via.placeholder.com/80'}" class="staff-avatar">
            <div style="font-weight:bold;">${s.name}</div>
            <div style="font-size:0.8rem; color:#666;">${s.bio || '...'}</div>
        </div>
    `;
}

function openStaffModal(id) {
    const s = allStaff.find(x => x.id === id);
    if(!s) return;

    document.getElementById('staff-modal-name').innerText = s.name;
    document.getElementById('staff-modal-bio').innerText = s.bio || "暂无简介";

    const grid = document.getElementById('staff-portfolio-grid');
    grid.innerHTML = s.portfolio && s.portfolio.length
        ? s.portfolio.map(url => `<img src="${url}" style="width:100%; border:1px solid #ccc;" onclick="viewImage('${url}')">`).join('')
        : '<p>暂无作品展示</p>';

    // Setup Admin Upload
    const adminUpload = document.getElementById('staff-admin-upload');
    if(['admin', 'super_admin'].includes(currentRole) && currentRole === 'super_admin') {
        adminUpload.style.display = 'block';
        // Attach ID to upload button
        document.getElementById('staff-portfolio-upload').setAttribute('data-staff-id', s.id);
    } else {
        adminUpload.style.display = 'none';
    }

    document.getElementById('staff-modal').style.display = 'flex';
}
function closeStaffModal() { document.getElementById('staff-modal').style.display = 'none'; }

async function uploadStaffPortfolio() {
    const input = document.getElementById('staff-portfolio-upload');
    const staffId = input.getAttribute('data-staff-id');
    if(!staffId) return;

    await uploadFile('staff-portfolio-upload', 'portfolio', {}, async (url) => {
        // Save link to DB
        await fetch(`/api/admin/staff_portfolio.php?id=${staffId}`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ url })
        });
        alert("添加成功");
        // Reload
        await loadStaff();
        openStaffModal(parseInt(staffId));
    });
}

// Staff Admin
async function loadAdminStaff() {
    const res = await fetch('/api/staff.php');
    const list = await res.json();
    const container = document.getElementById('admin-staff-list');
    container.innerHTML = list.map(s => `
        <div style="border-bottom:1px solid #eee; padding:5px; display:flex; justify-content:space-between; align-items:center;">
            <div style="display:flex; align-items:center; gap:10px;">
                <img src="${s.avatar_url || ''}" style="width:40px;height:40px;border-radius:50%;">
                <span><b>${s.name}</b> (${s.role === 'photographer' ? '摄影' : '化妆'})</span>
            </div>
            <button style="color:red;" onclick="deleteStaff(${s.id})">删除</button>
        </div>
    `).join('');
}

async function addStaff() {
    const name = document.getElementById('new-staff-name').value;
    const role = document.getElementById('new-staff-role').value;
    const bio = document.getElementById('new-staff-bio').value;
    const fileInput = document.getElementById('new-staff-avatar');

    if(!name) return alert("姓名必填");

    let avatarUrl = '';
    if(fileInput.files.length > 0) {
        const formData = new FormData();
        formData.append('file', fileInput.files[0]);
        formData.append('type', 'avatar');
        try {
            const res = await fetch('/api/upload.php', { method: 'POST', body: formData });
            if(res.ok) {
                avatarUrl = (await res.json()).url;
            } else {
                return alert("头像上传失败");
            }
        } catch(e) { return alert("头像上传出错"); }
    }

    await fetch('/api/admin/staff.php', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ name, role, bio, avatar_url: avatarUrl })
    });

    loadAdminStaff();
    document.getElementById('new-staff-name').value = '';
    document.getElementById('new-staff-bio').value = '';
    fileInput.value = '';
}

async function deleteStaff(id) {
    if(confirm("确认删除该成员?")) { await fetch(`/api/admin/staff.php?id=${id}`, { method: 'DELETE' }); loadAdminStaff(); }
}

// About Us Logic
async function loadAboutUs() {
    const res = await fetch('/api/content.php');
    const data = await res.json();

    document.getElementById('about-content-display').innerText = data.about_content || "暂无介绍...";
    const qrImg = document.getElementById('about-qr-code');
    if(data.about_qr_url) {
        qrImg.src = data.about_qr_url;
        qrImg.style.display = 'block';
    } else {
        qrImg.style.display = 'none';
    }

    // Populate admin fields if admin
    if(document.getElementById('edit-about-content')) {
        document.getElementById('edit-about-content').value = data.about_content || '';
    }
}

async function saveAboutUs() {
    const content = document.getElementById('edit-about-content').value;
    const fileInput = document.getElementById('edit-about-qr');

    let qrUrl = null;
    if(fileInput.files.length > 0) {
        const formData = new FormData();
        formData.append('file', fileInput.files[0]);
        formData.append('type', 'qr');
        const res = await fetch('/api/upload.php', { method: 'POST', body: formData });
        if(res.ok) {
            qrUrl = (await res.json()).url;
        }
    }

    const payload = { about_content: content };
    if(qrUrl) payload.about_qr_url = qrUrl;

    await fetch('/api/admin/update_content.php', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(payload)
    });
    alert("保存成功");
    loadAboutUs();
}

// Event Logic
async function loadEvents() {
    const res = await fetch('/api/events.php');
    const events = await res.json();
    const list = document.getElementById('events-list');
    if(!events.length) { list.innerHTML = '<p>暂无活动</p>'; return; }
    list.innerHTML = events.map(e => `
        <div style="border:3px solid var(--main-black); padding:20px; background:var(--card-bg); color:var(--text-color); box-shadow:6px 6px 0 var(--accent-blue);">
            <div style="border-bottom:2px solid var(--main-black); font-weight:bold; margin-bottom:10px; font-size:1.2rem;">
                ${e.title} <span style="float:right; font-size:0.8rem; background:var(--accent-yellow); color:#1a1a1a; padding:2px;">${e.date}</span>
            </div>
            ${e.image_url ? `<img src="${e.image_url}" style="max-width:100%; border:2px solid var(--main-black); margin-bottom:10px; display:block;">` : ''}
            <div style="white-space: pre-wrap;">${e.content}</div>
        </div>
    `).join('');
}

async function loadAdminEvents() {
    const res = await fetch('/api/events.php');
    const events = await res.json();
    const list = document.getElementById('admin-event-list');
    list.innerHTML = events.map(e => `
        <div style="border-bottom:1px solid #eee; padding:5px; display:flex; justify-content:space-between;">
            <span>${e.title} (${e.date})</span>
            <button style="color:red;" onclick="deleteEvent(${e.id})">删除</button>
        </div>
    `).join('');
}

async function addEvent() {
    const title = document.getElementById('new-event-title').value;
    const content = document.getElementById('new-event-content').value;
    const fileInput = document.getElementById('new-event-image');

    if(!title) return alert("标题必填");

    let imageUrl = '';
    if(fileInput.files.length > 0) {
        const formData = new FormData();
        formData.append('file', fileInput.files[0]);
        formData.append('type', 'event');
        try {
            const res = await fetch('/api/upload.php', { method: 'POST', body: formData });
            if(res.ok) {
                imageUrl = (await res.json()).url;
            } else {
                return alert("图片上传失败");
            }
        } catch(e) { return alert("上传出错"); }
    }

    await fetch('/api/admin/events.php', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ title, content, image_url: imageUrl })
    });

    document.getElementById('new-event-title').value = '';
    document.getElementById('new-event-content').value = '';
    fileInput.value = '';
    loadAdminEvents();
}

async function deleteEvent(id) {
    if(confirm("确认删除活动?")) { await fetch(`/api/admin/events.php?id=${id}`, { method: 'DELETE' }); loadAdminEvents(); }
}

// BOSS 管理
async function createStaff() {
    const u = document.getElementById('new-staff-user').value;
    const p = document.getElementById('new-staff-pass').value;
    if(!u||!p) return alert("请输入用户名和密码");
    const res = await fetch('/api/admin/create_staff.php', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ username: u, password: p }) });
    alert((await res.json()).message);
    if(res.ok) { document.getElementById('new-staff-user').value=''; loadUserList(); }
}

async function loadUserList() {
    const res = await fetch('/api/admin/users.php');
    const div = document.getElementById('user-list-area');
    div.innerHTML = '';
    (await res.json()).forEach(u => {
        const del = u.role!=='super_admin' ? `<button onclick="deleteUser(${u.id})" style="color:red">删</button>` : '';
        div.innerHTML += `<div style="padding:5px; border-bottom:1px solid #eee; display:flex; justify-content:space-between;"><span>[${u.role}] ${u.username}</span> ${del}</div>`;
    });
}
async function deleteUser(id) { if(confirm("确认删除用户?")) { await fetch(`/api/admin/users.php?id=${id}`, { method: 'DELETE' }); loadUserList(); } }

// 裁切
function openCropper(input) {
    const file = input.files[0];
    if(!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        document.getElementById('image-to-crop').src = e.target.result;
        document.getElementById('crop-modal').style.display = 'flex';
        if(cropper) cropper.destroy();
        cropper = new Cropper(document.getElementById('image-to-crop'), { viewMode: 1, autoCropArea: 1 });
    };
    reader.readAsDataURL(file);
}
function cancelCrop() { document.getElementById('crop-modal').style.display = 'none'; if(cropper) cropper.destroy(); }
function confirmCrop() {
    if(!cropper) return;
    cropper.getCroppedCanvas().toBlob(async (blob) => {
        const formData = new FormData();
        formData.append('file', blob, 'hero.jpg');
        formData.append('type', 'hero');
        const res = await fetch('/api/upload.php', { method: 'POST', body: formData });
        if(res.ok) {
            const data = await res.json();
            await fetch('/api/admin/update_content.php', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ hero_image_url: data.url }) });
            alert("更换成功"); cancelCrop(); loadSiteContent();
        }
    }, 'image/jpeg');
}

// 杂项
async function loadSiteContent() {
    const res = await fetch('/api/content.php');
    const d = await res.json();
    if(d.hero_title) document.getElementById('hero_title').innerText = d.hero_title;
    if(d.hero_image_url) { document.getElementById('hero_main_img').src = d.hero_image_url; document.getElementById('hero_main_img').style.display='block'; document.getElementById('hero_placeholder').style.display='none'; }
}

async function saveSiteContent() { await fetch('/api/admin/update_content.php', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ hero_title: document.getElementById('edit_hero_title').value }) }); alert("保存成功"); loadSiteContent(); }

async function loadAdminData() {
    const res = await fetch('/api/admin/pending_photos.php');
    const list = document.getElementById('admin-photo-list');
    list.innerHTML = '';
    (await res.json()).forEach(p => list.innerHTML += `<div style="border:1px solid #ccc;margin:5px;padding:5px;"><img src="${p.url}" style="height:50px;"> <button onclick="reviewPhoto(${p.id},'approve')">✔</button> <button onclick="reviewPhoto(${p.id},'reject')">✖</button></div>`);
}
async function reviewPhoto(id, action) { await fetch('/api/admin/review_photo.php', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ id, action }) }); loadAdminData(); }

// Services & Gear Logic
async function loadServicesAndGear() {
    // Public View
    const sRes = await fetch('/api/services.php');
    const services = await sRes.json();
    const sList = document.getElementById('services-list');
    if(sList) {
        sList.innerHTML = services.map(s => `
            <div style="border:3px solid var(--main-black); padding:20px; background:white; box-shadow:6px 6px 0 var(--accent-blue);">
                <h3 style="border-bottom:2px solid black; margin-bottom:10px;">${s.name}</h3>
                <div style="font-size:1.5rem; font-weight:bold; color:var(--accent-red); margin-bottom:10px;">${s.price}</div>
                <p>${s.description}</p>
                <button class="brutal-btn sm full" style="margin-top:15px;" onclick="showPage('booking')">预订</button>
            </div>
        `).join('');
    }

    const gRes = await fetch('/api/gear.php');
    const gear = await gRes.json();
    const gBody = document.getElementById('gear-list-body');
    if(gBody) {
        gBody.innerHTML = gear.map(g => `<tr><td><b>${g.name}</b></td><td>${g.type}</td><td>${g.specs}</td></tr>`).join('');
    }
}

async function loadAdminServicesAndGear() {
    // Admin View
    const sRes = await fetch('/api/services.php');
    const services = await sRes.json();
    const sList = document.getElementById('admin-service-list');
    sList.innerHTML = services.map(s => `
        <div style="border-bottom:1px solid #eee; padding:5px; display:flex; justify-content:space-between;">
            <span><b>${s.name}</b> (${s.price})</span>
            <button style="color:red;" onclick="deleteService(${s.id})">删除</button>
        </div>`).join('');

    const gRes = await fetch('/api/gear.php');
    const gear = await gRes.json();
    const gList = document.getElementById('admin-gear-list');
    gList.innerHTML = gear.map(g => `
        <div style="border-bottom:1px solid #eee; padding:5px; display:flex; justify-content:space-between;">
            <span>[${g.type}] ${g.name}</span>
            <button style="color:red;" onclick="deleteGear(${g.id})">删除</button>
        </div>`).join('');
}

async function addService() {
    const name = document.getElementById('new-service-name').value;
    const price = document.getElementById('new-service-price').value;
    const desc = document.getElementById('new-service-desc').value;
    if(!name || !price) return alert("名称和价格必填");
    await fetch('/api/admin/services.php', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ name, price, description: desc }) });
    loadAdminServicesAndGear();
    document.getElementById('new-service-name').value = '';
}
async function deleteService(id) {
    if(confirm("确认删除服务?")) { await fetch(`/api/admin/services.php?id=${id}`, { method: 'DELETE' }); loadAdminServicesAndGear(); }
}

async function addGear() {
    const name = document.getElementById('new-gear-name').value;
    const type = document.getElementById('new-gear-type').value;
    const specs = document.getElementById('new-gear-specs').value;
    if(!name) return alert("名称必填");
    await fetch('/api/admin/gear.php', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ name, type, specs }) });
    loadAdminServicesAndGear();
    document.getElementById('new-gear-name').value = '';
}
async function deleteGear(id) {
    if(confirm("确认删除器材?")) { await fetch(`/api/admin/gear.php?id=${id}`, { method: 'DELETE' }); loadAdminServicesAndGear(); }
}

async function addComment() {
    const v = document.getElementById('comment-input').value;
    if(v) {
        await fetch('/api/comments.php', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ content: v }) });
        document.getElementById('comment-input').value='';
        loadComments();
    }
}

function escapeHtml(text) {
    if (!text) return text;
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

async function loadComments() {
    const res = await fetch('/api/comments.php');
    const list = document.getElementById('commentsList');
    list.innerHTML = '';
    // Reverse to show oldest first (top) like a chat, or keep newest first?
    // Chats usually have newest at bottom. Let's reverse the array from API (which is desc)
    const comments = (await res.json()).reverse();

    comments.forEach(c => {
        const isMe = (currentUser && c.user === currentUser);
        const typeClass = isMe ? 'me' : 'other';

        list.innerHTML += `
            <div class="chat-bubble ${typeClass}">
                <span class="user">${escapeHtml(c.user)}</span>
                <div class="content">${escapeHtml(c.content)}</div>
                <span class="time">${c.time}</span>
            </div>`;
    });
    // Scroll to bottom
    list.scrollTop = list.scrollHeight;
}

function toggleAuthMode(mode) {
    const isLogin = mode === 'login';
    document.getElementById('btn-login').style.display = isLogin ? 'block' : 'none';
    document.getElementById('btn-register').style.display = isLogin ? 'none' : 'block';
    document.getElementById('auth-title').innerText = isLogin ? "用户登录" : "注册新账号";
}
