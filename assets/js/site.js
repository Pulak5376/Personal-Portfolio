// Phone menu
const burger = document.querySelector(".burger"), nav = document.getElementById("site-nav");
const setMenu = open => { nav.classList.toggle("open", open); burger.setAttribute("aria-expanded", open); burger.textContent = open ? "Close" : "Menu"; };
burger.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
nav.addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });
addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });

// Mark the section being read in the menu
const links = [...nav.querySelectorAll("a")];
const targets = links.map(a => document.getElementById(a.hash.slice(1)));
const mark = () => {
  const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  let now = -1;
  targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top < innerHeight * 0.35) now = i; });
  if (end) now = links.length - 1;
  links.forEach((a, i) => (i === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
};
addEventListener("scroll", mark, { passive: true });
mark();

// Copy citation
document.querySelectorAll("[data-reference]").forEach(b => b.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(b.dataset.reference); b.textContent = "Citation copied"; }
  catch { b.textContent = "Could not copy"; }
  setTimeout(() => (b.textContent = "Copy citation"), 2000);
}));
