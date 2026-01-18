const TIME_SLOTS = ["09:00", "09:15", "09:30", "09:45", "10:00", "10:15", "10:30", "10:45", "11:00", "11:15", "11:30", "11:45"];
let selectedSlot = null;

document.addEventListener('DOMContentLoaded', () => {
    const datePicker = document.getElementById('datePicker');
    const slotContainer = document.getElementById('slotContainer');
    const formArea = document.getElementById('formArea');
    const nameInput = document.getElementById('userName');
    const phoneInput = document.getElementById('userPhone');
    const step2 = document.getElementById('step2');
    const cancelSection = document.getElementById('cancelSection');
    const toggleLink = document.getElementById('toggleCancelLink');
    const customModal = document.getElementById('customModal');
    const cancelIdInput = document.getElementById('cancelId');
    const cancelPhoneInput = document.getElementById('cancelPhoneInput');

    const today = new Date().toISOString().split('T')[0];
    datePicker.min = today;
    datePicker.value = ""; 

    const formatPhone = (input) => {
        let v = input.value.replace(/\D/g, '').slice(0, 10);
        let f = '';
        if (v.length > 0) f += v.substring(0, 3);
        if (v.length > 3) f += ' ' + v.substring(3, 6);
        if (v.length > 6) f += ' ' + v.substring(6, 10);
        input.value = f;
    };

    nameInput.addEventListener('input', (e) => e.target.value = e.target.value.replace(/[^a-zA-Z\s]/g, ''));
    phoneInput.addEventListener('input', (e) => formatPhone(e.target));
    cancelPhoneInput.addEventListener('input', (e) => formatPhone(e.target));

    // --- MUTUAL EXCLUSION LOGIC ---

    // 1. When user touches/focuses the Calendar: Wipe Cancellation Info
    datePicker.addEventListener('focus', () => {
        if (cancelSection.classList.contains('show')) {
            cancelSection.classList.remove('show');
            toggleLink.innerText = "Cancel an existing appointment";
        }
        // Reset cancellation values
        cancelIdInput.value = "";
        cancelPhoneInput.value = "";
    });

    datePicker.addEventListener('change', () => {
        renderSlots();
    });

    // 2. When user clicks "Cancel Appointment": Wipe Booking Progress
    window.toggleCancelSection = function() {
        cancelSection.classList.toggle('show');
        const isShowing = cancelSection.classList.contains('show');
        toggleLink.innerText = isShowing ? "Hide cancel options" : "Cancel an existing appointment";

        if (isShowing) {
            // Reset Booking State
            datePicker.value = "";
            selectedSlot = null;
            nameInput.value = "";
            phoneInput.value = "";
            
            // Hide booking UI
            step2.classList.add('hidden');
            formArea.classList.add('hidden');
            
            // Clear any visually selected slots in the grid
            document.querySelectorAll('.slot').forEach(s => s.classList.remove('selected'));
        }
    };

    window.showModal = function(title, msg, isError = false) {
        document.getElementById('modalTitle').innerText = title;
        document.getElementById('modalMessage').innerHTML = msg;
        const icon = document.getElementById('modalIcon');
        icon.innerText = isError ? "✕" : "✔";
        icon.style.background = isError ? "#fee2e2" : "#dcfce7";
        icon.style.color = isError ? "#dc2626" : "#16a34a";
        customModal.classList.remove('hidden');
    };

    window.closeModal = function() {
        customModal.classList.add('hidden');
        nameInput.value = '';
        phoneInput.value = '';
        datePicker.value = ''; 
        cancelIdInput.value = '';
        cancelPhoneInput.value = '';
        renderSlots();
    };

    window.renderSlots = function() {
        const selectedDate = datePicker.value;
        if (!selectedDate) {
            step2.classList.add('hidden');
            formArea.classList.add('hidden');
            return;
        }

        const db = JSON.parse(localStorage.getItem('clinic_bookings') || '{}');
        const bookedTodayRaw = db[selectedDate] || [];
        const bookedTimes = bookedTodayRaw.map(item => item.split('|')[0]);

        step2.classList.remove('hidden');
        slotContainer.innerHTML = '';
        formArea.classList.add('hidden');
        selectedSlot = null;

        TIME_SLOTS.forEach(time => {
            const div = document.createElement('div');
            const isBooked = bookedTimes.includes(time);
            div.className = `slot ${isBooked ? 'booked' : ''}`;
            div.innerText = time;
            if (!isBooked) {
                div.onclick = () => {
                    document.querySelectorAll('.slot').forEach(s => s.classList.remove('selected'));
                    div.classList.add('selected');
                    selectedSlot = time;
                    formArea.classList.remove('hidden');
                };
            }
            slotContainer.appendChild(div);
        });
    };

    window.submitBooking = function() {
        const name = nameInput.value.trim();
        const rawPhone = phoneInput.value.replace(/\s/g, '');
        if (!selectedSlot || name.length < 2 || rawPhone.length !== 10) return alert("Please fill all details correctly.");
        
        const db = JSON.parse(localStorage.getItem('clinic_bookings') || '{}');
        let counter = parseInt(localStorage.getItem('clinic_id_counter') || '0');
        const appointmentId = counter + 1;

        if (!db[datePicker.value]) db[datePicker.value] = [];
        db[datePicker.value].push(`${selectedSlot}|ID:${appointmentId}|PH:${rawPhone}`);
        
        localStorage.setItem('clinic_bookings', JSON.stringify(db));
        localStorage.setItem('clinic_id_counter', appointmentId.toString());

        showModal("Confirmed!", `Appointment ID: ${appointmentId}.\n save this ID for reference.`);
    };

    window.cancelAppointment = function() {
        const id = cancelIdInput.value.trim();
        const phone = cancelPhoneInput.value.replace(/\s/g, '');
        if (!id || !phone) return alert("Please enter both ID and Phone.");

        const db = JSON.parse(localStorage.getItem('clinic_bookings') || '{}');
        let found = false;
        for (const d in db) {
            const len = db[d].length;
            db[d] = db[d].filter(b => !(b.includes(`|ID:${id}`) && b.includes(`|PH:${phone}`)));
            if (db[d].length < len) { found = true; break; }
        }
        if (found) {
            localStorage.setItem('clinic_bookings', JSON.stringify(db));
            showModal("Cancelled", `Appointment #${id} has been cancelled.`);
        } else {
            showModal("Error", "Details not found. Please enter valid appointment ID and Phone number.", true);
        }
    };
});