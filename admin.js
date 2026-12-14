
// =====================================
// GLOSS.exe — ADMIN DASHBOARD
// =====================================

// SUPABASE CONNECTION

const SUPABASE_URL = "https://zwybhiiulaqwlstwudnj.supabase.co";
const SUPABASE_KEY = "sb_publishable_ImTPkxmQaHfxsZRFPj9I6A_IU9pD5Hj";

const glossSupabase = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// AUTHORISED ADMIN

const ADMIN_USER_ID = "6b0c04f4-704d-436e-a4e8-325950e9f7c4";

// PAGE ELEMENTS

const loginContainer = document.getElementById("loginContainer");
const loginForm = document.getElementById("loginForm");
const dashboard = document.getElementById("dashboard");
const loginMessage = document.getElementById("loginMessage");
const logoutBtn = document.getElementById("logoutBtn");

// PREVENT OLD SESSION CHECKS FROM OVERRIDING THE CURRENT SCREEN

let screenVersion = 0;

// SHOW DASHBOARD

function showDashboard() {

    screenVersion++;

    if (loginForm) {
        loginForm.style.display = "";
    }

    if (loginContainer) {
        loginContainer.hidden = true;
    }

    if (dashboard) {
        dashboard.hidden = false;
    }

    loadBookings();
    loadClients();
}

// SHOW LOGIN

function showLogin() {

    screenVersion++;

    if (loginContainer) {
        loginContainer.hidden = false;
    }

    if (dashboard) {
        dashboard.hidden = true;
    }

    if (loginForm) {
        loginForm.style.display = "";
    }
}

// ADMIN LOGIN

if (loginForm) {

    loginForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const email = document.getElementById("adminEmail").value.trim();
        const password = document.getElementById("adminPassword").value;

        if (loginMessage) {
            loginMessage.textContent = "Logging in...";
        }

        const { data, error } = await glossSupabase.auth.signInWithPassword({
            email,
            password
        });

        if (error) {
            if (loginMessage) {
                loginMessage.textContent = error.message;
            }
            return;
        }

        if (!data.user || data.user.id !== ADMIN_USER_ID) {

            await glossSupabase.auth.signOut();

            if (loginMessage) {
                loginMessage.textContent =
                    "Access denied. You are not an authorised administrator.";
            }

            return;
        }

        if (loginMessage) {
            loginMessage.textContent = "";
        }

        showDashboard();

    });
}

// CHECK EXISTING ADMIN SESSION

async function checkAdminSession() {

    const thisCheck = screenVersion;

    const { data, error } = await glossSupabase.auth.getSession();

    // Ignore an old check if the screen has already changed.

    if (thisCheck !== screenVersion) {
        return;
    }

    if (error || !data.session) {
        showLogin();
        return;
    }

    if (data.session.user.id === ADMIN_USER_ID) {
        showDashboard();
    } else {
        await glossSupabase.auth.signOut();
        showLogin();
    }
}

// AUTHENTICATION CHANGES

glossSupabase.auth.onAuthStateChange((event, session) => {

    if (event === "SIGNED_OUT") {
        showLogin();
    }

});

// LOGOUT

if (logoutBtn) {

    logoutBtn.addEventListener("click", async function() {

        const { error } = await glossSupabase.auth.signOut();

        if (error) {
            alert("Unable to log out. Please try again.");
            return;
        }

        showLogin();

    });

}

// SIDEBAR NAVIGATION

const sidebarLinks = document.querySelectorAll(".sidebar a");

sidebarLinks.forEach(link => {

    link.addEventListener("click", function(event) {

        const target = this.getAttribute("href");

        if (!target || !target.startsWith("#")) return;

        event.preventDefault();

        const pageName = target.substring(1);

        document.querySelectorAll(".page-section").forEach(section => {
            section.classList.remove("active");
        });

        const selectedPage = document.getElementById(pageName);

        if (selectedPage) {
            selectedPage.classList.add("active");
        }

        sidebarLinks.forEach(item => {
            item.classList.remove("active");
        });

        this.classList.add("active");

        if (pageName === "appointments") loadBookings();
        if (pageName === "clients") loadClients();

    });

});

// LOAD BOOKINGS

async function loadBookings() {

    const bookingTable = document.getElementById("bookingTable");

    if (!bookingTable) return;

    bookingTable.innerHTML = `
        <tr><td colspan="6">Loading appointments...</td></tr>
    `;

    const { data: bookings, error } = await glossSupabase
        .from("bookings")
        .select(`
            id,
            client_name,
            client_phone,
            service,
            appointment_date,
            appointment_time,
            status,
            design_notes
        `)
        .order("appointment_date", { ascending: true });

    if (error) {
        bookingTable.innerHTML = `
            <tr><td colspan="6">
                Unable to load appointments: ${escapeHTML(error.message)}
            </td></tr>
        `;
        return;
    }

    const total = bookings.length;

    const pending = bookings.filter(b => b.status === "Pending").length;
    const confirmed = bookings.filter(b => b.status === "Confirmed").length;
    const completed = bookings.filter(b => b.status === "Completed").length;

    document.getElementById("totalBookings").textContent = total;
    document.getElementById("pendingBookings").textContent = pending;
    document.getElementById("confirmedBookings").textContent = confirmed;
    document.getElementById("completedBookings").textContent = completed;

    if (bookings.length === 0) {
        bookingTable.innerHTML = `
            <tr><td colspan="6">No appointments found.</td></tr>
        `;
        return;
    }

    bookingTable.innerHTML = bookings.map(booking => `

        <tr>
            <td>
                <strong>${escapeHTML(booking.client_name)}</strong><br>
                ${escapeHTML(booking.client_phone)}
            </td>

            <td>${escapeHTML(booking.service)}</td>
            <td>${escapeHTML(booking.appointment_date)}</td>
            <td>${escapeHTML(booking.appointment_time)}</td>

            <td>
                <span class="status-badge status-${escapeHTML(
                    String(booking.status).toLowerCase()
                )}">
                    ${escapeHTML(booking.status)}
                </span>
            </td>

           <td>
    <button onclick="updateBookingStatus('${booking.id}', 'confirmed')">Confirm</button>
    <button onclick="updateBookingStatus('${booking.id}', 'declined')">Decline</button>
    <button onclick="updateBookingStatus('${booking.id}', 'completed')">Complete</button>
    <button onclick="updateBookingStatus('${booking.id}', 'cancelled')">Cancel</button>
</td>
        </tr>

    `).join("");

}

// UPDATE BOOKING STATUS

async function updateBookingStatus(bookingId, newStatus) {

    const confirmedAction = confirm(
        `Are you sure you want to mark this appointment as ${newStatus}?`
    );

    if (!confirmedAction) return;

    const { data: booking, error: fetchError } = await glossSupabase
        .from("bookings")
        .select("client_name, client_phone, service, appointment_date, appointment_time")
        .eq("id", bookingId)
        .single();

    if (fetchError) {
        alert("Could not retrieve booking details: " + fetchError.message);
        return;
    }

    const { error } = await glossSupabase
        .from("bookings")
        .update({ status: newStatus })
        .eq("id", bookingId);

    if (error) {
        alert("Unable to update appointment: " + error.message);
        return;
    }

    alert("Appointment successfully updated.");

    let phone = String(booking.client_phone).replace(/\D/g, "");

    if (phone.startsWith("0")) {
        phone = "260" + phone.substring(1);
    } else if (!phone.startsWith("260")) {
        phone = "260" + phone;
    }

    const message = encodeURIComponent(
        `Hello ${booking.client_name}, this is GLOSS.exe Nail Studio. ` +
        `Your appointment for ${booking.service} on ${booking.appointment_date} ` +
        `at ${booking.appointment_time} has been ${newStatus.toLowerCase()}.`
    );

    if (phone) {
        window.open(
            `https://wa.me/${phone}?text=${message}`,
            "_blank",
            "noopener,noreferrer"
        );
    }

    loadBookings();
    loadClients();

}

// LOAD CLIENTS

async function loadClients() {

    const clientsTable = document.getElementById("clientsTable");

    if (!clientsTable) return;

    clientsTable.innerHTML = `
        <tr><td colspan="3">Loading clients...</td></tr>
    `;

    const { data: bookings, error } = await glossSupabase
        .from("bookings")
        .select("client_name, client_phone");

    if (error) {
        clientsTable.innerHTML = `
            <tr><td colspan="3">
                Unable to load clients: ${escapeHTML(error.message)}
            </td></tr>
        `;
        return;
    }

    const clients = {};

    bookings.forEach(booking => {

        const phone = booking.client_phone;

        if (!clients[phone]) {
            clients[phone] = {
                name: booking.client_name,
                phone,
                totalBookings: 0
            };
        }

        clients[phone].totalBookings++;

    });

    const clientList = Object.values(clients);

    if (clientList.length === 0) {
        clientsTable.innerHTML = `
            <tr><td colspan="3">No clients found.</td></tr>
        `;
        return;
    }

    clientsTable.innerHTML = clientList.map(client => `
        <tr>
            <td>${escapeHTML(client.name)}</td>
            <td>${escapeHTML(client.phone)}</td>
            <td>${client.totalBookings}</td>
        </tr>
    `).join("");

}

// SAFE HTML DISPLAY

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const replacements = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return replacements[character];

    });

}

// START ADMIN DASHBOARD

checkAdminSession();
