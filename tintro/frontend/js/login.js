
// ==============================
// TINTRO LOGIN FUNCTIONALITY
// ==============================

const loginForm = document.getElementById("loginForm");

const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

const emailError = document.getElementById("emailError");
const passwordError = document.getElementById("passwordError");

const formMessage = document.getElementById("formMessage");

const togglePassword = document.getElementById("togglePassword");


// SHOW / HIDE PASSWORD

togglePassword.addEventListener("click", () => {

    const isPassword = passwordInput.type === "password";

    passwordInput.type = isPassword ? "text" : "password";

    togglePassword.innerHTML = isPassword
        ? '<i class="fa-regular fa-eye-slash"></i>'
        : '<i class="fa-regular fa-eye"></i>';

    togglePassword.setAttribute(
        "aria-label",
        isPassword ? "Hide password" : "Show password"
    );

});


// CLEAR ERRORS WHILE TYPING

emailInput.addEventListener("input", () => {
    emailError.textContent = "";
});

passwordInput.addEventListener("input", () => {
    passwordError.textContent = "";
});


// FORM VALIDATION

loginForm.addEventListener("submit", (event) => {

    event.preventDefault();

    emailError.textContent = "";
    passwordError.textContent = "";
    formMessage.textContent = "";

    formMessage.className = "form-message";

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    let isValid = true;

    // EMAIL VALIDATION

    const emailPattern =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (email === "") {

        emailError.textContent = "Please enter your email.";
        isValid = false;

    } else if (!emailPattern.test(email)) {

        emailError.textContent = "Please enter a valid email address.";
        isValid = false;

    }


    // PASSWORD VALIDATION

    if (password.trim() === "") {

        passwordError.textContent = "Please enter your password.";
        isValid = false;

    }


    // STOP IF INVALID

    if (!isValid) {
        return;
    }


    // AUTHENTICATION NOT CONNECTED YET

    formMessage.textContent =
        "Validation successful! Connect Supabase Auth to sign in.";

    formMessage.classList.add("success");

});


// GOOGLE LOGIN PLACEHOLDER

const googleLogin = document.getElementById("googleLogin");

googleLogin.addEventListener("click", () => {

    formMessage.textContent =
        "Google sign-in is not configured yet.";

    formMessage.className = "form-message error";

});
