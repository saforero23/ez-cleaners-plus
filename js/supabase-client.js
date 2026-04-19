/* ============================================================
   EZ CLEANERS PLUS — Supabase Client + Booking Logic
   ============================================================
   Project: ez-cleaners-plus
   URL: https://tekohwxxmasnyukqpykx.supabase.co
   ============================================================ */

const SUPABASE_URL  = 'https://tekohwxxmasnyukqpykx.supabase.co';
const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRla29od3h4bWFzbnl1a3FweWt4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMyNDcxNDEsImV4cCI6MjA4ODgyMzE0MX0.Js5aebK_tAMx9NpWwADi1oRWoyXeOGNNiZMxD8FC9ss';

const { createClient } = supabase;
const db = createClient(SUPABASE_URL, SUPABASE_ANON);

/* ── Submit booking to Supabase ── */
async function submitBooking(formData) {
  const { data, error } = await db
    .from('bookings')
    .insert([{
      full_name:    formData.full_name,
      phone:        formData.phone,
      email:        formData.email,
      address:      formData.address,
      pickup_date:  formData.pickup_date,
      service_type: formData.service_type,
      item_count:   formData.item_count,
      notes:        formData.notes,
      status:       'pending',
      created_at:   new Date().toISOString()
    }]);
  if (error) throw error;
  return data;
}

/* ── Booking form handler ── */
document.addEventListener('DOMContentLoaded', () => {
  const form    = document.getElementById('bookingForm');
  const success = document.getElementById('bookingSuccess');
  const submitBtn = document.getElementById('bookingSubmit');

  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Gather values
    const formData = {
      full_name:    form.querySelector('[name="full_name"]').value.trim(),
      phone:        form.querySelector('[name="phone"]').value.trim(),
      email:        form.querySelector('[name="email"]').value.trim(),
      address:      form.querySelector('[name="address"]').value.trim(),
      pickup_date:  form.querySelector('[name="pickup_date"]').value,
      service_type: form.querySelector('[name="service_type"]').value,
      item_count:   form.querySelector('[name="item_count"]').value,
      notes:        form.querySelector('[name="notes"]')?.value.trim() || '',
    };

    // Basic validation
    let valid = true;
    Object.keys(formData).forEach(key => {
      if (key !== 'notes' && !formData[key]) {
        const input = form.querySelector(`[name="${key}"]`);
        if (input) { input.style.borderColor = '#ef4444'; valid = false; }
      }
    });
    if (!valid) { window.showToast('Please fill in all required fields.', 'error'); return; }

    // Submit
    submitBtn.disabled = true;
    submitBtn.textContent = '⏳ Submitting...';

    try {
      await submitBooking(formData);
      form.style.display = 'none';
      if (success) success.style.display = 'block';
      window.scrollTo({ top: document.getElementById('book-top')?.offsetTop || 0, behavior: 'smooth' });
    } catch (err) {
      console.error(err);
      window.showToast('Something went wrong. Please try again or call us directly.', 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = '🎯 Confirm My Pickup';
    }
  });

  // Reset border color on input
  form.querySelectorAll('input, select, textarea').forEach(el => {
    el.addEventListener('input', () => el.style.borderColor = '');
  });
});
