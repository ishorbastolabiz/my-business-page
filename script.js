const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- Phone menu ---------- */
const menuButton = document.querySelector(".menu-button");
const siteNav = document.querySelector(".site-nav");

function setMenu(open) {
  menuButton.setAttribute("aria-expanded", String(open));
  siteNav.classList.toggle("is-open", open);
}

menuButton.addEventListener("click", () => {
  setMenu(menuButton.getAttribute("aria-expanded") !== "true");
});

// Close the menu after choosing a link, or with the Escape key
siteNav.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && siteNav.classList.contains("is-open")) {
    setMenu(false);
    menuButton.focus();
  }
});

/* ---------- Sliding tools row ---------- */
const marquee = document.querySelector(".marquee");
const toolGroup = marquee.querySelector(".marquee-group");

// Add enough copies to fill the screen, plus one to slide in behind them.
function fillMarquee() {
  const needed = Math.ceil(marquee.clientWidth / toolGroup.offsetWidth) + 1;
  while (marquee.children.length < needed) {
    const copy = toolGroup.cloneNode(true);
    copy.setAttribute("aria-hidden", "true"); // screen readers hear the list once
    marquee.append(copy);
  }
}

fillMarquee();
window.addEventListener("resize", fillMarquee);

/* ---------- Fade sections up as they scroll into view ---------- */
const revealObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target); // only animate once
      }
    }
  },
  { rootMargin: "0px 0px -8% 0px" }
);

document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

/* ---------- Floating particles behind the hero ---------- */
const canvas = document.querySelector(".particles");
const ctx = canvas.getContext("2d");
const styles = getComputedStyle(document.documentElement);
const accentColour = styles.getPropertyValue("--accent").trim();
const dotColour = styles.getPropertyValue("--muted").trim();

const LINK_DISTANCE = 130; // dots closer than this are joined by a line
const SPEED = 14; // top speed, in pixels per second

let width = 0;
let height = 0;
let particles = [];
let frameId = null;
let lastTime = 0;
let heroOnScreen = true;

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function createParticles() {
  // Fewer dots on small screens, and never more than 80
  const count = Math.min(80, Math.round((width * height) / 15000));
  particles = Array.from({ length: count }, (_, i) => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: randomBetween(-SPEED, SPEED),
    vy: randomBetween(-SPEED, SPEED),
    radius: randomBetween(1, 2.4),
    colour: i % 5 === 0 ? accentColour : dotColour,
  }));
}

function resizeCanvas() {
  const widthChanged = canvas.clientWidth !== width;
  width = canvas.clientWidth;
  height = canvas.clientHeight;

  // Draw at the screen's real resolution so dots stay sharp
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  if (widthChanged) createParticles();
  draw();
}

function move(seconds) {
  for (const p of particles) {
    p.x += p.vx * seconds;
    p.y += p.vy * seconds;

    // Drift off one edge, come back on the other
    if (p.x < -10) p.x = width + 10;
    if (p.x > width + 10) p.x = -10;
    if (p.y < -10) p.y = height + 10;
    if (p.y > height + 10) p.y = -10;
  }
}

function draw() {
  ctx.clearRect(0, 0, width, height);

  ctx.strokeStyle = dotColour;
  ctx.lineWidth = 1;
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const a = particles[i];
      const b = particles[j];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (distance < LINK_DISTANCE) {
        ctx.globalAlpha = (1 - distance / LINK_DISTANCE) * 0.22;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }

  ctx.globalAlpha = 0.6;
  for (const p of particles) {
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function tick(time) {
  // Cap the step so dots don't jump after the tab has been in the background
  const seconds = Math.min((time - lastTime) / 1000, 0.05);
  lastTime = time;
  move(seconds);
  draw();
  frameId = requestAnimationFrame(tick);
}

// Only animate while the hero is on screen and motion is allowed.
// With reduced motion, the dots are still there but stand still.
function updateAnimation() {
  const shouldRun = heroOnScreen && !reducedMotion.matches;
  if (shouldRun && frameId === null) {
    lastTime = performance.now();
    frameId = requestAnimationFrame(tick);
  } else if (!shouldRun && frameId !== null) {
    cancelAnimationFrame(frameId);
    frameId = null;
  }
}

new ResizeObserver(resizeCanvas).observe(canvas);

new IntersectionObserver(([entry]) => {
  heroOnScreen = entry.isIntersecting;
  updateAnimation();
}).observe(canvas);

reducedMotion.addEventListener("change", updateAnimation);
