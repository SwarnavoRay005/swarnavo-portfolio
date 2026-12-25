document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('contact-form');
  const submitBtn = document.getElementById('submit-btn');
  const toast = document.getElementById('form-toast');

  if (!form || !submitBtn || !toast) return;

  // ELEMENTS

  const nameInput = document.getElementById('name');
  const emailInput = document.getElementById('email');
  const messageInput = document.getElementById('message');
  const websiteInput = document.getElementById('website');

  const buttonText = submitBtn.querySelector('.btn-text');

  const toastTitle = toast.querySelector('.toast-title');
  const toastMessage = toast.querySelector('.toast-message');
  const toastIcon = toast.querySelector('.toast-icon');
  const toastClose = toast.querySelector('.toast-close');

  const fields = [nameInput, emailInput, messageInput];

  if (
    fields.some((field) => !field) ||
    !buttonText ||
    !toastTitle ||
    !toastMessage ||
    !toastIcon ||
    !toastClose ||
    !websiteInput
  ) {
    console.error('Contact form: Required HTML elements are missing.');
    return;
  }

  let toastTimer = null;
  let successTimer = null;
  let isSending = false;

  // NOTIFICATION SYSTEM

  function showToast(type, title, message) {
    clearTimeout(toastTimer);

    toast.dataset.type = type;

    toastTitle.textContent = title;
    toastMessage.textContent = message;
    toastIcon.textContent = type === 'success' ? '✓' : '!';

    toast.classList.add('is-visible');

    toastTimer = setTimeout(hideToast, 5500);
  }

  function hideToast() {
    toast.classList.remove('is-visible');
    clearTimeout(toastTimer);
  }

  toastClose.addEventListener('click', hideToast);

  // EMAILJS CONFIGURATION

  const emailServiceAvailable =
    typeof window.emailjs !== 'undefined' &&
    typeof EMAILJS_CONFIG !== 'undefined' &&
    EMAILJS_CONFIG.PUBLIC_KEY &&
    EMAILJS_CONFIG.SERVICE_ID &&
    EMAILJS_CONFIG.TEMPLATE_ID;

  if (emailServiceAvailable) {
    try {
      window.emailjs.init({
        publicKey: EMAILJS_CONFIG.PUBLIC_KEY,
      });
    } catch (error) {
      console.error('EmailJS initialization failed:', error);
    }
  } else {
    console.error(
      'EmailJS SDK or configuration is missing. Check config.js and script loading order.',
    );
  }

  const SERVICE_ID = emailServiceAvailable ? EMAILJS_CONFIG.SERVICE_ID : null;

  const TEMPLATE_ID = emailServiceAvailable ? EMAILJS_CONFIG.TEMPLATE_ID : null;

  // FIELD VALIDATION

  function showError(input, message) {
    const errorElement = document.getElementById(`${input.id}-error`);

    input.classList.add('input-error');
    input.setAttribute('aria-invalid', 'true');

    if (errorElement) {
      errorElement.textContent = message;
      input.setAttribute('aria-describedby', errorElement.id);
    }
  }

  function clearError(input) {
    const errorElement = document.getElementById(`${input.id}-error`);

    input.classList.remove('input-error');
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');

    if (errorElement) {
      errorElement.textContent = '';
    }
  }

  function validateField(input) {
    const value = input.value.trim();

    clearError(input);

    if (!value) {
      showError(input, 'This field is required.');
      return false;
    }

    if (input === nameInput && value.length < 2) {
      showError(input, 'Please enter at least 2 characters.');
      return false;
    }

    if (input === emailInput) {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailPattern.test(value)) {
        showError(input, 'Please enter a valid email address.');
        return false;
      }
    }

    if (input === messageInput && value.length < 10) {
      showError(input, 'Your message must contain at least 10 characters.');
      return false;
    }

    return true;
  }

  fields.forEach((input) => {
    input.addEventListener('blur', () => {
      if (input.value.trim()) {
        validateField(input);
      }
    });

    input.addEventListener('input', () => {
      if (input.classList.contains('input-error')) {
        validateField(input);
      }
    });
  });

  // BUTTON STATES

  function setButtonState(state) {
    submitBtn.classList.remove('is-loading', 'is-success');

    if (state === 'loading') {
      submitBtn.disabled = true;
      submitBtn.classList.add('is-loading');
      buttonText.textContent = 'Sending...';
    } else if (state === 'success') {
      submitBtn.disabled = true;
      submitBtn.classList.add('is-success');
      buttonText.textContent = 'Message sent!';
    } else {
      submitBtn.disabled = false;
      buttonText.textContent = 'Send message';
    }
  }

  // FORM SUBMISSION

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (isSending) return;

    // Honeypot spam protection.
    // Genuine visitors should leave this field empty.
    if (websiteInput.value.trim()) {
      return;
    }

    // Validate all fields.
    const validationResults = fields.map(validateField);
    const isValid = validationResults.every(Boolean);

    if (!isValid) {
      const firstInvalid = form.querySelector('[aria-invalid="true"]');

      firstInvalid?.focus();

      showToast(
        'error',
        'Check your details',
        'Please correct the highlighted fields before sending.',
      );

      return;
    }

    // Check EmailJS availability.
    if (!window.emailjs || !SERVICE_ID || !TEMPLATE_ID) {
      showToast(
        'error',
        'Service unavailable',
        'The email service is currently unavailable. Please email me directly at swarnavoray05@gmail.com.',
      );

      return;
    }

    isSending = true;
    setButtonState('loading');

    // Prevent an earlier success timer from resetting
    // the button during a new submission.
    clearTimeout(successTimer);

    const templateParams = {
      from_name: nameInput.value.trim(),
      from_email: emailInput.value.trim(),
      reply_to: emailInput.value.trim(),
      message: messageInput.value.trim(),

      sent_at: new Date().toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Kolkata',
      }),
    };

    try {
      await window.emailjs.send(SERVICE_ID, TEMPLATE_ID, templateParams);

      // Reset only after EmailJS reports success.
      form.reset();

      fields.forEach(clearError);

      setButtonState('success');

      showToast(
        'success',
        'Message sent successfully!',
        "Thank you for reaching out. I'll get back to you as soon as possible.",
      );

      successTimer = setTimeout(() => {
        setButtonState('idle');
      }, 3000);
    } catch (error) {
      console.error('EmailJS submission failed:', {
        status: error?.status,
        text: error?.text,
        message: error?.message,
        error,
      });

      setButtonState('idle');

      let errorMessage =
        'Something went wrong. Please try again or email me directly at swarnavoray05@gmail.com.';

      if (error?.status === 400) {
        errorMessage =
          'Email configuration error. Please check your EmailJS template and configuration.';
      } else if (error?.status === 401 || error?.status === 403) {
        errorMessage =
          'Email authentication failed. Please check your EmailJS Public Key and security settings.';
      } else if (error?.status === 404) {
        errorMessage = 'Email service or template not found. Please verify your EmailJS IDs.';
      } else if (error?.status >= 500) {
        errorMessage = 'The email service is temporarily unavailable. Please try again later.';
      }

      showToast('error', "Couldn't send your message", errorMessage);
    } finally {
      isSending = false;
    }
  });
});
