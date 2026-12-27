
/* =====================================
   TINTRO - MAIN JAVASCRIPT
===================================== */

document.addEventListener("DOMContentLoaded", function () {

    /* =====================================
       PAGE NAVIGATION
    ===================================== */

    const loginButtons = document.querySelectorAll(
        ".hero-btn, .template-btn, .cta-btn, .signin"
    );

    loginButtons.forEach(button => {
        button.addEventListener("click", function () {
            window.location.href = "../html/login.html";
        });
    });


    /* =====================================
       TEMPLATE SEARCH AND FILTER
    ===================================== */

    const searchInput = document.getElementById("templateSearch");
    const templateCards = document.querySelectorAll(".stack-card");
    const noResults = document.getElementById("noResults");
    const categoryButtons = document.querySelectorAll(".category-filter");

    let selectedCategory = "all";

    function filterTemplates() {

        const searchValue = searchInput
            ? searchInput.value.toLowerCase().trim()
            : "";

        let visibleCount = 0;

        templateCards.forEach(card => {

            const titleElement = card.querySelector("h3");

            const title = titleElement
                ? titleElement.textContent.toLowerCase()
                : "";

            const category = card.dataset.category || "all";

            const matchesSearch = title.includes(searchValue);

            const matchesCategory =
                selectedCategory === "all" ||
                category === selectedCategory;

            const shouldShow = matchesSearch && matchesCategory;

            card.classList.toggle("hidden", !shouldShow);

            if (shouldShow) {
                visibleCount++;
            }

        });

        if (noResults) {
            noResults.hidden = visibleCount !== 0;
        }

    }

    if (searchInput) {
        searchInput.addEventListener("input", filterTemplates);
    }

    categoryButtons.forEach(button => {

        button.addEventListener("click", function () {

            categoryButtons.forEach(btn => {
                btn.classList.remove("active");
            });

            this.classList.add("active");

            selectedCategory = this.dataset.category || "all";

            filterTemplates();

        });

    });


    /* =====================================
       SCROLL REVEAL ANIMATION
    ===================================== */

    const revealElements = document.querySelectorAll(
        ".block, .stack-card"
    );

    function revealOnScroll() {

        revealElements.forEach(element => {

            // Do not animate cards hidden by the filter.
            if (element.classList.contains("hidden")) {
                return;
            }

            const elementTop =
                element.getBoundingClientRect().top;

            if (elementTop < window.innerHeight - 80) {

                element.classList.add("revealed");

            }

        });

    }

    window.addEventListener("scroll", revealOnScroll, {
        passive: true
    });

    revealOnScroll();


    /* =====================================
       HOW IT WORKS ANIMATION
    ===================================== */

    const howItems = document.querySelectorAll(".how-item");

    if ("IntersectionObserver" in window) {

        const howObserver = new IntersectionObserver(
            (entries, observer) => {

                entries.forEach(entry => {

                    if (entry.isIntersecting) {

                        entry.target.classList.add("show");

                        observer.unobserve(entry.target);

                    }

                });

            },
            {
                threshold: 0.15
            }
        );

        howItems.forEach(item => {
            howObserver.observe(item);
        });

    } else {

        howItems.forEach(item => {
            item.classList.add("show");
        });

    }


    /* =====================================
       NAVBAR SCROLL EFFECT
    ===================================== */

    const navbar = document.querySelector(".navbar");

    function updateNavbar() {

        if (!navbar) return;

        if (window.scrollY > 50) {

            navbar.style.background = "rgba(11, 16, 32, 0.96)";
            navbar.style.boxShadow = "0 8px 30px rgba(0,0,0,0.2)";

        } else {

            navbar.style.background = "rgba(11, 16, 32, 0.78)";
            navbar.style.boxShadow = "none";

        }

    }

    window.addEventListener("scroll", updateNavbar, {
        passive: true
    });

    updateNavbar();


    /* =====================================
       BUTTON RIPPLE EFFECT
    ===================================== */

    const buttons = document.querySelectorAll("button");

    buttons.forEach(button => {

        button.addEventListener("click", function (event) {

            // Avoid creating a ripple when the click is not a pointer click.
            if (!event.clientX && !event.clientY) return;

            const circle = document.createElement("span");

            circle.classList.add("ripple");

            const rect = button.getBoundingClientRect();

            const diameter = Math.max(
                button.clientWidth,
                button.clientHeight
            );

            const radius = diameter / 2;

            circle.style.width = diameter + "px";
            circle.style.height = diameter + "px";

            circle.style.left =
                (event.clientX - rect.left - radius) + "px";

            circle.style.top =
                (event.clientY - rect.top - radius) + "px";

            const oldRipple = button.querySelector(".ripple");

            if (oldRipple) {
                oldRipple.remove();
            }

            button.appendChild(circle);

            circle.addEventListener("animationend", function () {
                circle.remove();
            });

        });

    });


    /* =====================================
       CTA REVEAL
    ===================================== */

    const cta = document.querySelector(".cta-inner");

    if (cta && "IntersectionObserver" in window) {

        cta.style.opacity = "0";
        cta.style.transform = "translateY(35px)";
        cta.style.transition = "opacity 0.8s ease, transform 0.8s ease";

        const ctaObserver = new IntersectionObserver(
            (entries, observer) => {

                entries.forEach(entry => {

                    if (entry.isIntersecting) {

                        entry.target.style.opacity = "1";
                        entry.target.style.transform = "translateY(0)";

                        observer.unobserve(entry.target);

                    }

                });

            },
            {
                threshold: 0.15
            }
        );

        ctaObserver.observe(cta);

    }


    /* =====================================
       BACK TO TOP
    ===================================== */

    const backToTop = document.getElementById("backToTop");

    if (backToTop) {

        function updateBackToTop() {

            if (window.scrollY > 400) {
                backToTop.classList.add("visible");
            } else {
                backToTop.classList.remove("visible");
            }

        }

        window.addEventListener("scroll", updateBackToTop, {
            passive: true
        });

        updateBackToTop();

        backToTop.addEventListener("click", function () {

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });

        });

    }

});
