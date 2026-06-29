// admin.js - Secure Admin Panel Interface Manager

let inquiriesData = [];
let statsData = {};
let timelineChart = null;
let statusChart = null;
let activeInquiry = null;

document.addEventListener('DOMContentLoaded', function() {
    verifySession();
    initSidebarNavigation();
    initSearchAndFilter();
    initModalHandlers();
    initLogoutHandler();
    initExportCSV();
});

// 1. Verify Login Session
function verifySession() {
    fetch('/api/admin/status')
        .then(res => res.json())
        .then(data => {
            if (!data.authenticated) {
                window.location.href = '/login';
            } else {
                document.getElementById('admin-welcome').textContent = `Admin Console: ${data.user}`;
                loadDashboardStats();
                loadInquiriesTable();
            }
        })
        .catch(err => {
            console.error('Session verify failed:', err);
            window.location.href = '/login';
        });
}

// 2. Sidebar View Switcher
function initSidebarNavigation() {
    const dashBtn = document.getElementById('menu-dash-btn');
    const inqBtn = document.getElementById('menu-inq-btn');
    const dashView = document.getElementById('dashboard-view');
    const inqView = document.getElementById('inquiries-view');

    if (dashBtn && inqBtn) {
        dashBtn.addEventListener('click', function(e) {
            e.preventDefault();
            dashBtn.classList.add('active');
            inqBtn.classList.remove('active');
            dashView.style.display = 'block';
            inqView.style.display = 'none';
            loadDashboardStats(); // refresh stats & charts
        });

        inqBtn.addEventListener('click', function(e) {
            e.preventDefault();
            inqBtn.classList.add('active');
            dashBtn.classList.remove('active');
            inqView.style.display = 'block';
            dashView.style.display = 'none';
            loadInquiriesTable(); // refresh table data
        });
    }
}

// 3. Load Metrics & Render Analytics Charts
function loadDashboardStats() {
    fetch('/api/admin/stats')
        .then(res => {
            if (res.status === 401) window.location.href = '/login';
            return res.json();
        })
        .then(data => {
            statsData = data;
            
            // Populate metrics counters
            document.getElementById('metric-total').textContent = data.total;
            document.getElementById('metric-new').textContent = data.status_breakdown.New || 0;
            document.getElementById('metric-contacted').textContent = data.status_breakdown.Contacted || 0;
            document.getElementById('metric-resolved').textContent = data.status_breakdown.Resolved || 0;

            renderCharts(data);
        })
        .catch(err => console.error('Error fetching stats:', err));
}

// Render Chart.js graphs using Gold accents
function renderCharts(data) {
    // Chart 1: Timeline (Bar Chart)
    const timelineCtx = document.getElementById('timeline-chart');
    if (timelineCtx) {
        const dates = Object.keys(data.date_breakdown);
        const counts = Object.values(data.date_breakdown);

        if (timelineChart) {
            timelineChart.destroy();
        }

        timelineChart = new Chart(timelineCtx, {
            type: 'bar',
            data: {
                labels: dates.length > 0 ? dates : ['No Submissions'],
                datasets: [{
                    label: 'Inquiries Submitted',
                    data: counts.length > 0 ? counts : [0],
                    backgroundColor: 'rgba(212, 175, 55, 0.65)',
                    borderColor: '#d4af37',
                    borderWidth: 1,
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: {
                        ticks: { color: '#a0a0a0' },
                        grid: { color: 'rgba(255,255,255,0.05)' }
                    },
                    y: {
                        beginAtZero: true,
                        ticks: { color: '#a0a0a0', stepSize: 1 },
                        grid: { color: 'rgba(255,255,255,0.05)' }
                    }
                }
            }
        });
    }

    // Chart 2: Status Breakdown (Doughnut Chart)
    const statusCtx = document.getElementById('status-chart');
    if (statusCtx) {
        const statuses = ['New', 'Contacted', 'Resolved'];
        const statusCounts = [
            data.status_breakdown.New || 0,
            data.status_breakdown.Contacted || 0,
            data.status_breakdown.Resolved || 0
        ];

        if (statusChart) {
            statusChart.destroy();
        }

        statusChart = new Chart(statusCtx, {
            type: 'doughnut',
            data: {
                labels: statuses,
                datasets: [{
                    data: statusCounts,
                    backgroundColor: [
                        'rgba(0, 123, 255, 0.7)',  // Blue for New
                        'rgba(255, 193, 7, 0.7)',  // Yellow for Contacted
                        'rgba(40, 167, 69, 0.7)'   // Green for Resolved
                    ],
                    borderColor: '#121212',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: '#ffffff', padding: 15 }
                    }
                }
            }
        });
    }
}

// 4. Inquiries Table Logic (Fetch & Filter & Render)
function loadInquiriesTable() {
    const tbody = document.getElementById('inquiries-tbody');
    
    fetch('/api/admin/inquiries')
        .then(res => {
            if (res.status === 401) window.location.href = '/login';
            return res.json();
        })
        .then(data => {
            inquiriesData = data;
            renderFilteredInquiries();
        })
        .catch(err => {
            console.error('Error loading inquiries:', err);
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: #dc3545; padding: 2rem;">Error querying database records.</td></tr>';
        });
}

function renderFilteredInquiries() {
    const tbody = document.getElementById('inquiries-tbody');
    const searchVal = document.getElementById('inquiry-search').value.toLowerCase();
    const filterVal = document.getElementById('status-filter').value;

    tbody.innerHTML = '';

    const filtered = inquiriesData.filter(item => {
        const matchesSearch = 
            item.name.toLowerCase().includes(searchVal) ||
            item.email.toLowerCase().includes(searchVal) ||
            (item.company && item.company.toLowerCase().includes(searchVal)) ||
            (item.job_details && item.job_details.toLowerCase().includes(searchVal));
            
        const matchesFilter = filterVal === 'all' || item.status === filterVal;

        return matchesSearch && matchesFilter;
    });

    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: var(--text-muted); padding: 3rem;">No matching inquiries found in database.</td></tr>';
        return;
    }

    filtered.forEach(item => {
        const tr = document.createElement('tr');
        tr.style.cursor = 'pointer';
        
        let badgeClass = 'badge-new';
        if (item.status === 'Contacted') badgeClass = 'badge-contacted';
        if (item.status === 'Resolved') badgeClass = 'badge-resolved';

        tr.innerHTML = `
            <td><strong>${item.name}</strong></td>
            <td>${item.email}</td>
            <td>${item.company || '<span style="color: var(--text-muted)">-</span>'}</td>
            <td>${item.country || '<span style="color: var(--text-muted)">-</span>'}</td>
            <td>${item.created_at}</td>
            <td><span class="badge ${badgeClass}">${item.status}</span></td>
            <td class="actions-cell">
                <button class="action-btn" title="View details" onclick="openDetailsModal(${item.id}); event.stopPropagation();">
                    <i class="fa-solid fa-eye"></i>
                </button>
                <button class="action-btn btn-delete" title="Delete Inquiry" onclick="confirmDelete(${item.id}); event.stopPropagation();">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </td>
        `;

        // Row click triggers open details
        tr.addEventListener('click', () => openDetailsModal(item.id));
        tbody.appendChild(tr);
    });
}

function initSearchAndFilter() {
    const search = document.getElementById('inquiry-search');
    const filter = document.getElementById('status-filter');

    if (search && filter) {
        search.addEventListener('input', renderFilteredInquiries);
        filter.addEventListener('change', renderFilteredInquiries);
    }
}

// 5. Inquiry Details Modal Operations
function initModalHandlers() {
    const modal = document.getElementById('details-modal');
    const closeBtn = document.getElementById('modal-close-btn');
    const closeAction = document.getElementById('modal-close-action');
    const statusSelect = document.getElementById('modal-status-select');

    function closeModal() {
        modal.classList.remove('open');
        activeInquiry = null;
    }

    if (closeBtn && closeAction && modal) {
        closeBtn.addEventListener('click', closeModal);
        closeAction.addEventListener('click', closeModal);
        
        // Clicking outside content closes modal
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeModal();
            }
        });
    }

    // Modal Status dropdown change listener
    if (statusSelect) {
        statusSelect.addEventListener('change', function() {
            if (!activeInquiry) return;
            const newStatus = this.value;

            fetch(`/api/admin/inquiries/${activeInquiry.id}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ status: newStatus })
            })
            .then(res => {
                if (res.ok) {
                    // Update locally
                    activeInquiry.status = newStatus;
                    // Find in database array and update
                    const index = inquiriesData.findIndex(i => i.id === activeInquiry.id);
                    if (index !== -1) {
                        inquiriesData[index].status = newStatus;
                    }
                    renderFilteredInquiries(); // Redraw table
                } else {
                    alert('Failed to update status.');
                }
            })
            .catch(err => console.error('Status update failed:', err));
        });
    }
}

window.openDetailsModal = function(id) {
    const modal = document.getElementById('details-modal');
    const item = inquiriesData.find(i => i.id === id);
    if (!item || !modal) return;

    activeInquiry = item;

    // Populate modal text labels
    document.getElementById('modal-val-name').textContent = item.name;
    document.getElementById('modal-val-email').textContent = item.email;
    document.getElementById('modal-val-phone').textContent = item.phone || '-';
    document.getElementById('modal-val-company').textContent = item.company || '-';
    document.getElementById('modal-val-country').textContent = item.country || '-';
    document.getElementById('modal-val-job-title').textContent = item.job_title || '-';
    document.getElementById('modal-val-details').textContent = item.job_details;

    // Set select status value
    document.getElementById('modal-status-select').value = item.status;

    // Open modal
    modal.classList.add('open');
};

// 6. Delete Operations
window.confirmDelete = function(id) {
    const item = inquiriesData.find(i => i.id === id);
    if (!item) return;

    if (confirm(`Are you sure you want to permanently delete the inquiry submitted by ${item.name}?`)) {
        fetch(`/api/admin/inquiries/${id}`, {
            method: 'DELETE'
        })
        .then(res => {
            if (res.ok) {
                // Remove locally
                inquiriesData = inquiriesData.filter(i => i.id !== id);
                renderFilteredInquiries(); // Redraw table
            } else {
                alert('Inquiry could not be deleted.');
            }
        })
        .catch(err => console.error('Delete error:', err));
    }
};

// 7. Admin Logout
function initLogoutHandler() {
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function(e) {
            e.preventDefault();
            if (confirm('Verify: Do you want to sign out of the Admin Console?')) {
                fetch('/api/admin/logout', { method: 'POST' })
                    .then(() => {
                        window.location.href = '/login';
                    })
                    .catch(err => console.error('Logout error:', err));
            }
        });
    }
}

// 8. Export CSV File Logic
function initExportCSV() {
    const exportBtn = document.getElementById('export-csv-btn');
    if (exportBtn) {
        exportBtn.addEventListener('click', function() {
            if (inquiriesData.length === 0) {
                alert('No inquiry records available to export.');
                return;
            }

            // Headers
            let csvContent = "ID,Name,Email,Phone,Company,Country,Job Title,Status,Date Submitted,Details\n";

            // Add lines
            inquiriesData.forEach(item => {
                const row = [
                    item.id,
                    escapeCSV(item.name),
                    escapeCSV(item.email),
                    escapeCSV(item.phone || ''),
                    escapeCSV(item.company || ''),
                    escapeCSV(item.country || ''),
                    escapeCSV(item.job_title || ''),
                    escapeCSV(item.status),
                    escapeCSV(item.created_at),
                    escapeCSV(item.job_details)
                ];
                csvContent += row.join(",") + "\n";
            });

            // Trigger download file
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.setAttribute("href", url);
            link.setAttribute("download", `ai_solutions_inquiries_${new Date().toISOString().slice(0,10)}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        });
    }
}

function escapeCSV(val) {
    if (val === null || val === undefined) return '';
    let stringVal = String(val);
    // Double quote encapsulation if commas, quotes or linebreaks are present
    if (stringVal.includes(',') || stringVal.includes('"') || stringVal.includes('\n')) {
        stringVal = stringVal.replace(/"/g, '""');
        return `"${stringVal}"`;
    }
    return stringVal;
}
