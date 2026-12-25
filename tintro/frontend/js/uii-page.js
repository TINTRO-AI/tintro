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
       TEMPLATE SEARCH
    ===================================== */

    const searchInput = document.getElementById("templateSearch");

    const templateCards = document.querySelectorAll(".stack-card");

    const noResults = document.getElementById("noResults");

    let selectedCategory = "all";

    function filterTemplates() {

        const searchValue = searchInput.value.toLowerCase().trim();

        let visibleCount = 0;

        templateCards.forEach(card => {

            const title = card.querySelector("h3")
                .textContent.toLowerCase();

            const category = card.dataset.category;

            const matchesSearch = title.includes(searchValue);

            const matchesCategory =
                selectedCategory === "all" ||
                category === selectedCategory;

            if (matchesSearch && matchesCategory) {

                card.classList.remove("hidden");

                visibleCount++;

            } else {

                card.classList.add("hidden");

            }

        });

        noResults.style.display =
            visibleCount === 0 ? "block" : "none";

    }


    if (searchInput) {

        searchInput.addEventListener("input", filterTemplates);

    }


    /* =====================================
       CATEGORY FILTERS
    ===================================== */

    const categoryButtons = document.querySelectorAll(
        ".category-filter"
    );

    categoryButtons.forEach(button => {

        button.addEventListener("click", function () {

            categoryButtons.forEach(btn => {
                btn.classList.remove("active");
            });

            this.classList.add("active");

            selectedCategory = this.dataset.category;

            filterTemplates();

        });

    });


    /* =====================================
       SCROLL REVEAL ANIMATION
    ===================================== */

    const revealElements = document.querySelectorAll(
        ".block, .stack-card, .box"
    );

    function revealOnScroll() {

        revealElements.forEach(element => {

            const elementTop =
                element.getBoundingClientRect().top;

            if (elementTop < window.innerHeight - 100) {

                element.style.opacity = "1";

                element.style.transform = "translateY(0)";

            }

        });

    }

    window.addEventListener("scroll", revealOnScroll);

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
                threshold: 0.2
            }
        );

        howItems.forEach(item => {

            howObserver.observe(item);

        });

    } else {

        howItems.forEach(item => item.classList.add("show"));

    }


    /* =====================================
       NAVBAR SCROLL EFFECT
    ===================================== */

    const navbar = document.querySelector(".navbar");

    function updateNavbar() {

        if (!navbar) return;

        if (window.scrollY > 50) {

            navbar.style.background = "rgba(255,255,255,0.6)";

        } else {

            navbar.style.background = "rgba(255,255,255,0.25)";

        }

    }

    window.addEventListener("scroll", updateNavbar);

    updateNavbar();


    /* =====================================
       PAGE LOAD EFFECT
    ===================================== */

    document.body.style.opacity = "1";


    /* =====================================
       BUTTON RIPPLE EFFECT
    ===================================== */

    const buttons = document.querySelectorAll("button");

    buttons.forEach(button => {

        button.addEventListener("click", function (event) {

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

        });

    });


    /* =====================================
       CTA ANIMATION
    ===================================== */

    const cta = document.querySelector(".cta-inner");

    if (cta && "IntersectionObserver" in window) {

        cta.style.opacity = "0";

        cta.style.transform = "translateY(60px)";

        cta.style.transition = "1s ease";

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
                threshold: 0.2
            }
        );

        ctaObserver.observe(cta);

    }


    /* =====================================
       BACK TO TOP BUTTON
    ===================================== */

    const backToTop = document.getElementById("backToTop");

    if (backToTop) {

        window.addEventListener("scroll", function () {

            if (window.scrollY > 400) {

                backToTop.classList.add("visible");

            } else {

                backToTop.classList.remove("visible");

            }

        });

        backToTop.addEventListener("click", function () {

            window.scrollTo({

                top: 0,

                behavior: "smooth"

            });

        });

    }

});