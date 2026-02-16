// Select all clickable buttons
const buttons = document.querySelectorAll(
  ".hero-btn, .template-btn, .start, .cta-btn, .signin"
);

// Add click event to all
buttons.forEach(button => {
  button.addEventListener("click", () => {
    window.location.href = "../login page/login.html";
  });
});


// Scroll Reveal Animation
const revealElements = document.querySelectorAll(
  ".block, .stack-card, .box"
);

function revealOnScroll() {
  revealElements.forEach(element => {
    const windowHeight = window.innerHeight;
    const elementTop = element.getBoundingClientRect().top;

    if (elementTop < windowHeight - 100) {
      element.style.opacity = "1";
      element.style.transform = "translateY(0)";
    }
  });
}

window.addEventListener("scroll", revealOnScroll);


window.addEventListener("scroll", function () {
  const navbar = document.querySelector(".navbar");

  if (window.scrollY > 50) {
    navbar.style.background = "rgba(255,255,255,0.6)";
  } else {
    navbar.style.background = "rgba(255,255,255,0.25)";
  }
});
window.addEventListener("load", () => {
    document.body.style.opacity = "1";
});


const button = document.querySelectorAll("button");

buttons.forEach(button => {
    button.addEventListener("click", function (e) {
        const circle = document.createElement("span");
        circle.classList.add("ripple");

        const diameter = Math.max(button.clientWidth, button.clientHeight);
        const radius = diameter / 2;

        circle.style.width = circle.style.height = `${diameter}px`;
        circle.style.left = `${e.clientX - button.offsetLeft - radius}px`;
        circle.style.top = `${e.clientY - button.offsetTop - radius}px`;

        const ripple = button.getElementsByClassName("ripple")[0];
        if (ripple) {
            ripple.remove();
        }

        button.appendChild(circle);
    });
});

document.addEventListener("DOMContentLoaded", function () {

  const items = document.querySelectorAll(".how-item");

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("show");
      }
    });
  }, {
    threshold: 0.3
  });

  items.forEach(item => {
    observer.observe(item);
  });

});


const cta = document.querySelector(".cta-inner");

const ctaObserver = new IntersectionObserver((entries)=>{
  entries.forEach(entry=>{
    if(entry.isIntersecting){
      entry.target.style.opacity = "1";
      entry.target.style.transform = "translateY(0)";
    }
  });
},{threshold:0.4});

cta.style.opacity = "0";
cta.style.transform = "translateY(60px)";
cta.style.transition = "1s ease";

ctaObserver.observe(cta);