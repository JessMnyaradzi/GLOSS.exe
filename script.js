
/* =====================================
   GLOSS.exe — DATABASE BOOKING SYSTEM
===================================== */

// Find the booking form
const bookingForm = document.getElementById("bookingForm");

// Only run this code on the booking page
if (bookingForm) {

    bookingForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        // Find the submit button
        const submitButton = bookingForm.querySelector(
            'button[type="submit"]'
        );

        // Collect client information
        const name = document.getElementById("clientName").value.trim();
        const phone = document.getElementById("clientPhone").value.trim();
        const service = document.getElementById("service").value;
        const date = document.getElementById("appointmentDate").value;
        const time = document.getElementById("appointmentTime").value;
        const notes = document.getElementById("designNotes").value.trim();

        // Check that Supabase is available
        if (typeof glossSupabase === "undefined") {

            alert("Booking system is currently unavailable. Please try again later.");

            return;
        }

        // Prevent multiple submissions
        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "SUBMITTING...";
        }

        try {

            // Send booking information to Supabase
            const { error } = await glossSupabase
                .from("bookings")
                .insert([
                    {
                        client_name: name,
                        client_phone: phone,
                        service: service,
                        appointment_date: date,
                        appointment_time: time,
                        design_notes: notes || null
                    }
                ]);

            // Check for database errors
            if (error) {
                throw error;
            }

            // Successful booking message
            alert(
                "Your booking request has been received! " +
                "GLOSS.exe will contact you to confirm your appointment."
            );

            // Clear the form
            bookingForm.reset();

        } catch (error) {

            console.error("Booking error:", error);

            alert(
                "Sorry, we could not submit your booking. " +
                "Please try again or contact us on WhatsApp."
            );

        } finally {

            // Restore submit button
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "SUBMIT BOOKING REQUEST";
            }

        }

    });

}
