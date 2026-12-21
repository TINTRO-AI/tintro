
const searchInput = document.querySelector("#searchInput");
const cards = document.querySelectorAll(".card");
const categoryButtons = document.querySelectorAll(".category-btn");
const emptyMessage = document.querySelector("#emptyMessage");

let selectedCategory = "all";

// SEARCH + CATEGORY FILTER

function filterTemplates() {

    const search = searchInput.value.toLowerCase();
    let visible = 0;

    cards.forEach(card => {

        const title = card.dataset.title.toLowerCase();
        const category = card.dataset.category;

        const searchMatch =
            title.includes(search) || category.includes(search);

        const categoryMatch =
            selectedCategory === "all" ||
            selectedCategory === category;

        const show = searchMatch && categoryMatch;

        card.hidden = !show;

        if (show) visible++;

    });

    emptyMessage.hidden = visible !== 0;
}

searchInput.addEventListener("input", filterTemplates);


// CATEGORY BUTTONS

categoryButtons.forEach(button => {

    button.addEventListener("click", () => {

        categoryButtons.forEach(btn =>
            btn.classList.remove("active")
        );

        button.classList.add("active");

        selectedCategory = button.dataset.category;

        filterTemplates();

    });

});


// FAVORITES

let favorites = JSON.parse(
    localStorage.getItem("tintro-favorites") || "[]"
);

function renderFavorites() {

    document.querySelectorAll(".favorite-btn").forEach(button => {

        const card = button.closest(".card");

        const id = card.dataset.title;

        const isSaved = favorites.includes(id);

        button.classList.toggle("active", isSaved);

        button.setAttribute("aria-pressed", String(isSaved));

        button.innerHTML = isSaved
            ? '<i class="fa-solid fa-heart"></i>'
            : '<i class="fa-regular fa-heart"></i>';

    });

}

document.querySelectorAll(".favorite-btn").forEach(button => {

    button.addEventListener("click", () => {

        const id = button.closest(".card").dataset.title;

        if (favorites.includes(id)) {
            favorites = favorites.filter(item => item !== id);
        } else {
            favorites.push(id);
        }

        localStorage.setItem(
            "tintro-favorites",
            JSON.stringify(favorites)
        );

        renderFavorites();

    });

});

renderFavorites();


// MOBILE SIDEBAR

const menuToggle = document.querySelector("#menuToggle");
const sidebar = document.querySelector("#sidebar");

menuToggle.addEventListener("click", () => {

    sidebar.classList.toggle("sidebar-open");

});
