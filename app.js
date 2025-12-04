// State
let html5QrcodeScanner = null;
let isScanning = false;
let apiUrl = localStorage.getItem('event_api_url') || '';
let currentScanMode = 'scan_entry'; // 'scan_entry' or 'scan_food'

// DOM Elements
const views = {
    scan: document.getElementById('scan-view'),
    spot: document.getElementById('spot-view')
};
const tabs = document.querySelectorAll('.tab');
const modeBtns = document.querySelectorAll('.mode-btn');
const resultCard = document.getElementById('result-card');
const scannerWrapper = document.querySelector('.scanner-wrapper');
const settingsModal = document.getElementById('settings-modal');

// Init
document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    initModes();
    initSettings();
    initSpotForm();

    // Start scanner if on scan view
    if (views.scan.classList.contains('active')) {
        startScanner();
    }
});

// Tabs Logic
function initTabs() {
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            const targetId = tab.dataset.target;
            Object.values(views).forEach(view => view.classList.remove('active'));
            document.getElementById(targetId).classList.add('active');

            if (targetId === 'scan-view') {
                startScanner();
            } else {
                stopScanner();
            }
        });
    });
}

// Mode Switcher Logic
function initModes() {
    modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            modeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentScanMode = btn.dataset.mode;

            // Reset scanner UI if needed
            hideResult();
            if (!isScanning) startScanner();
        });
    });
}

// Scanner Logic
function startScanner() {
    if (isScanning) return;
    if (!apiUrl) {
        showSettings();
        return;
    }

    hideResult();
    scannerWrapper.style.display = 'block';

    html5QrcodeScanner = new Html5Qrcode("reader");
    const config = { fps: 10, qrbox: { width: 250, height: 250 } };

    html5QrcodeScanner.start(
        { facingMode: "environment" },
        config,
        onScanSuccess,
        onScanFailure
    ).then(() => {
        isScanning = true;
    }).catch(err => {
        console.error("Error starting scanner", err);
        // alert("Camera permission denied or error.");
    });
}

function stopScanner() {
    if (html5QrcodeScanner && isScanning) {
        html5QrcodeScanner.stop().then(() => {
            html5QrcodeScanner.clear();
            isScanning = false;
        }).catch(err => console.error("Failed to stop scanner", err));
    }
}

function onScanSuccess(decodedText, decodedResult) {
    stopScanner();
    scannerWrapper.style.display = 'none';
    verifyAttendance(decodedText);
}

function onScanFailure(error) {
    // console.warn(`Code scan error = ${error}`);
}

// API Interaction
async function verifyAttendance(id) {
    showResult('loading', 'Verifying...', id);

    try {
        const url = `${apiUrl}?action=${currentScanMode}&id=${encodeURIComponent(id)}`;
        const response = await fetch(url);
        const data = await response.json();

        if (data.status === 'success') {
            showResult('success', data.message, data.name, data);
        } else if (data.status === 'warning') {
            showResult('warning', data.message, data.name, data);
        } else {
            showResult('error', data.message, data.name || 'Unknown');
        }
    } catch (err) {
        console.error(err);
        showResult('error', 'Network Error', 'Please check connection');
    }
}

// Spot Registration
function initSpotForm() {
    const form = document.getElementById('spot-form');
    const isMemberSelect = document.getElementById('isMember');
    const memberIdGroup = document.getElementById('member-id-group');

    // Toggle Member ID field
    isMemberSelect.addEventListener('change', () => {
        if (isMemberSelect.value === 'Yes') {
            memberIdGroup.classList.remove('hidden');
        } else {
            memberIdGroup.classList.add('hidden');
        }
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (!apiUrl) {
            showSettings();
            return;
        }

        const btn = form.querySelector('button');
        const originalText = btn.innerText;
        btn.innerText = 'Registering...';
        btn.disabled = true;

        const formData = new FormData();
        formData.append('action', 'spot_register');
        formData.append('name', document.getElementById('name').value);
        formData.append('phone', document.getElementById('phone').value);
        formData.append('email', document.getElementById('email').value);
        formData.append('payment', document.getElementById('payment').value);
        formData.append('isMember', document.getElementById('isMember').value);
        formData.append('memberId', document.getElementById('memberId').value);

        try {
            const response = await fetch(apiUrl, {
                method: 'POST',
                body: formData
            });
            const data = await response.json();

            if (data.status === 'success') {
                // Show QR code instead of alert
                showQRCode(data.id);
                form.reset();
                memberIdGroup.classList.add('hidden');
            } else {
                alert('Error: ' + data.message);
            }
        } catch (err) {
            alert('Network Error. Check console.');
            console.error(err);
        } finally {
            btn.innerText = originalText;
            btn.disabled = false;
        }
    });
}

// UI Helpers
function showResult(type, title, message, details = null) {
    resultCard.classList.remove('hidden');
    resultCard.className = `result-card status-${type}`;

    document.getElementById('status-title').innerText = title;
    document.getElementById('participant-name').innerText = message;

    // Update details if available
    if (details && (details.payment || details.member)) {
        document.getElementById('detail-payment').innerText = details.payment || '-';
        document.getElementById('detail-member').innerText = details.member || '-';
        document.querySelector('.details-grid').style.display = 'flex';
    } else {
        document.querySelector('.details-grid').style.display = 'none';
    }

    // Message
    const msgEl = document.getElementById('status-message');
    if (type === 'loading') msgEl.innerText = 'Please wait...';
    else if (type === 'success') msgEl.innerText = currentScanMode === 'scan_entry' ? 'Entry Approved' : 'Food Approved';
    else if (type === 'warning') msgEl.innerText = details && details.time ? `Scanned at: ${new Date(details.time).toLocaleTimeString()}` : 'Already Scanned';
    else msgEl.innerText = 'Action Required';
}

function hideResult() {
    resultCard.classList.add('hidden');
}

document.getElementById('scan-again-btn').addEventListener('click', () => {
    hideResult();
    startScanner();
});

// Settings Logic
function initSettings() {
    const btn = document.getElementById('settings-btn');
    const close = document.getElementById('close-settings');
    const save = document.getElementById('save-settings');
    const input = document.getElementById('api-url-input');

    btn.addEventListener('click', showSettings);
    close.addEventListener('click', hideSettings);

    save.addEventListener('click', () => {
        const url = input.value.trim();
        if (url) {
            localStorage.setItem('event_api_url', url);
            apiUrl = url;
            hideSettings();
            if (views.scan.classList.contains('active')) {
                startScanner();
            }
        }
    });

    if (apiUrl) input.value = apiUrl;
}

function showSettings() {
    settingsModal.classList.remove('hidden');
}

function hideSettings() {
    settingsModal.classList.add('hidden');
}

// QR Code Generation
let currentQRCode = null;

function showQRCode(uniqueId) {
    const qrResult = document.getElementById('qr-result');
    const qrDisplay = document.getElementById('qr-code-display');
    const idDisplay = document.getElementById('generated-id');
    const spotForm = document.getElementById('spot-form');

    // Hide form, show QR result
    spotForm.style.display = 'none';
    qrResult.classList.remove('hidden');

    // Set ID
    idDisplay.textContent = uniqueId;

    // Clear previous QR code
    qrDisplay.innerHTML = '';

    // Generate new QR code
    currentQRCode = new QRCode(qrDisplay, {
        text: uniqueId,
        width: 256,
        height: 256,
        colorDark: "#000000",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.H
    });
}

// Download QR Code
document.getElementById('download-qr-btn').addEventListener('click', () => {
    const qrDisplay = document.getElementById('qr-code-display');
    const canvas = qrDisplay.querySelector('canvas');
    const uniqueId = document.getElementById('generated-id').textContent;

    if (canvas) {
        // Convert canvas to blob and download
        canvas.toBlob((blob) => {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `QR_${uniqueId}.png`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        });
    }
});

// New Registration
document.getElementById('new-registration-btn').addEventListener('click', () => {
    const qrResult = document.getElementById('qr-result');
    const spotForm = document.getElementById('spot-form');

    qrResult.classList.add('hidden');
    spotForm.style.display = 'block';
});

// Register Service Worker for PWA
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/service-worker.js')
            .then((registration) => {
                console.log('ServiceWorker registered:', registration.scope);
            })
            .catch((error) => {
                console.log('ServiceWorker registration failed:', error);
            });
    });
}
