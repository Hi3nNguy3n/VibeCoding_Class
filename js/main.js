const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ----- Preloader: ẩn khi tải xong, tối đa 2,5 giây ----- */
const hidePreloader = () => $('#preloader').classList.add('is-done');
addEventListener('load', () => setTimeout(hidePreloader, 500));
setTimeout(hidePreloader, 2500);

/* ----- Hiệu ứng theo cuộn trang ----- */
const header = $('#header');
const progress = $('#scrollProgress');
const toTop = $('#toTop');
const timeline = $('#timeline');
const parallax = $$('[data-parallax]');
let ticking = false;

function onScroll() {
  const y = scrollY;
  const max = document.documentElement.scrollHeight - innerHeight;
  header.classList.toggle('is-scrolled', y > 40);
  toTop.classList.toggle('is-visible', y > innerHeight);
  progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

  if (!reduceMotion) {
    parallax.forEach(el => {
      const box = el.parentElement.getBoundingClientRect();
      if (box.bottom < 0 || box.top > innerHeight) return;
      const limit = el.parentElement.offsetHeight * 0.12; // khớp inset trong CSS
      const move = Math.max(-limit, Math.min(limit, -box.top * el.dataset.parallax));
      el.style.transform = `translate3d(0, ${move}px, 0)`;
    });
  }

  const t = timeline.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (innerHeight * 0.7 - t.top) / t.height));
  timeline.style.setProperty('--line', ratio);
  ticking = false;
}
addEventListener('scroll', () => {
  if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
}, { passive: true });
toTop.addEventListener('click', () => scrollTo({ top: 0 }));
onScroll();

/* ----- Reveal + đếm số ----- */
function countUp(el) {
  const target = +el.dataset.count;
  if (reduceMotion) { el.textContent = target; return; }
  const start = performance.now();
  (function step(now) {
    const p = Math.max(0, Math.min(1, (now - start) / 1800));
    el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(step);
  })(start);
}

const revealer = new IntersectionObserver(entries => {
  entries.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting) return;
    target.classList.add('is-visible');
    $$('[data-count]', target).forEach(countUp);
    revealer.unobserve(target);
  });
}, { threshold: 0.12 });
$$('.reveal').forEach(el => revealer.observe(el));

/* ----- Đánh dấu menu theo section đang xem ----- */
const navLinks = $$('.nav a');
const spy = new IntersectionObserver(entries => {
  entries.forEach(({ isIntersecting, target }) => {
    const link = navLinks.find(a => a.hash === `#${target.id}`);
    link?.classList.toggle('is-active', isIntersecting);
  });
}, { rootMargin: '-45% 0px -50% 0px' });
$$('section[id]').forEach(s => spy.observe(s));

/* ----- Menu mobile ----- */
const burger = $('#burger');
const nav = $('#nav');
function setMenu(open) {
  nav.classList.toggle('is-open', open);
  burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
  if (open) header.classList.add('is-scrolled'); else onScroll();
}
burger.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
navLinks.forEach(a => a.addEventListener('click', () => setMenu(false)));
addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

/* ----- Thông báo & giỏ hàng (demo) ----- */
const toast = $('#toast');
let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600);
}

let count = 0;
const cart = $('.cart');
$$('.add').forEach(btn => btn.addEventListener('click', () => {
  $('#cartCount').textContent = ++count;
  cart.classList.remove('bump');
  void cart.offsetWidth; // khởi động lại animation
  cart.classList.add('bump');
  showToast(`✦ Đã thêm ${$('h3', btn.closest('.card')).textContent} vào giỏ`);
}));
cart.addEventListener('click', () =>
  showToast(count ? `Giỏ hàng có ${count} sản phẩm` : 'Giỏ hàng đang trống'));

/* ----- Lọc sản phẩm ----- */
const filterButtons = $$('.filters button');
filterButtons.forEach(btn => btn.addEventListener('click', () => {
  filterButtons.forEach(b => {
    b.classList.toggle('is-active', b === btn);
    b.setAttribute('aria-pressed', b === btn);
  });
  $$('.card').forEach(card => {
    const show = btn.dataset.filter === 'all' || card.dataset.cat === btn.dataset.filter;
    card.classList.toggle('is-hidden', !show);
    if (show) card.classList.add('is-visible');
  });
  onScroll();
}));

/* ----- Nghiêng thẻ 3D theo chuột ----- */
if (!reduceMotion && matchMedia('(hover: hover)').matches) {
  $$('.card__inner').forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 10}deg`);
      card.style.setProperty('--rx', `${(0.5 - (e.clientY - r.top) / r.height) * 10}deg`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.removeProperty('--rx');
      card.style.removeProperty('--ry');
    });
  });
}

/* ----- Tab tầng hương ----- */
const tabs = $$('[role="tab"]');
function selectTab(tab) {
  tabs.forEach(t => {
    const active = t === tab;
    t.classList.toggle('is-active', active);
    t.setAttribute('aria-selected', active);
    t.tabIndex = active ? 0 : -1;
    $(`#${t.getAttribute('aria-controls')}`).classList.toggle('is-active', active);
  });
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', e => {
    const dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    const next = tabs[(i + dir + tabs.length) % tabs.length];
    selectTab(next);
    next.focus();
  });
});
selectTab(tabs[0]);

/* ----- Slider đánh giá ----- */
const slider = $('#slider');
const track = $('.slider__track', slider);
const slides = $$('figure', track);
let current = 0, autoplay;

const dots = slides.map((_, i) => {
  const dot = document.createElement('button');
  dot.type = 'button';
  dot.setAttribute('aria-label', `Đánh giá ${i + 1}`);
  dot.addEventListener('click', () => goTo(i));
  $('.slider__dots', slider).append(dot);
  return dot;
});
function goTo(i) {
  current = (i + slides.length) % slides.length;
  track.style.transform = `translateX(-${current * 100}%)`;
  dots.forEach((d, n) => d.classList.toggle('is-active', n === current));
}
const play = () => {
  clearInterval(autoplay);
  if (!reduceMotion) autoplay = setInterval(() => goTo(current + 1), 5000);
};
const pause = () => clearInterval(autoplay);
slider.addEventListener('pointerenter', pause);
slider.addEventListener('pointerleave', play);
slider.addEventListener('focusin', pause);
slider.addEventListener('focusout', play);

let startX = 0;
slider.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
slider.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - startX;
  if (Math.abs(dx) > 50) goTo(current + (dx < 0 ? 1 : -1));
});
goTo(0);
play();

/* ----- Lightbox ----- */
const lightbox = $('#lightbox');
const lightImg = $('img', lightbox);
$$('.gallery__item').forEach(item => item.addEventListener('click', () => {
  lightImg.src = item.dataset.full;
  lightImg.alt = $('img', item).alt;
  lightbox.showModal();
}));
lightbox.addEventListener('click', e => { if (e.target !== lightImg) lightbox.close(); });

/* ----- Form đăng ký (demo, chưa gửi lên máy chủ) ----- */
const form = $('#form');
form.addEventListener('submit', e => {
  e.preventDefault();
  const inputs = $$('input', form);
  const invalid = inputs.filter(i => !i.value.trim() || !i.validity.valid);
  inputs.forEach(i => i.classList.toggle('is-invalid', invalid.includes(i)));
  const msg = $('#formMsg');
  if (invalid.length) {
    msg.textContent = 'Vui lòng nhập họ tên và email hợp lệ.';
    invalid[0].focus();
    return;
  }
  msg.textContent = `✦ Cảm ơn ${form.elements.name.value.trim()}, chào mừng đến với Hoàng Gia!`;
  form.reset();
});

/* ----- Dải chữ chạy: nhân đôi để lặp liền mạch ----- */
const marquee = $('#marquee');
marquee.innerHTML += marquee.innerHTML;

/* ----- Bụi vàng ở hero ----- */
const canvas = $('#dust');
const ctx = canvas.getContext('2d');
let specks = [], dustRunning = false, heroVisible = true;

function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  specks = Array.from({ length: Math.min(90, Math.round(w / 14)) }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: Math.random() * 1.8 + 0.4,
    v: Math.random() * 0.45 + 0.15,
    p: Math.random() * Math.PI * 2
  }));
}
function drawDust() {
  if (!heroVisible) { dustRunning = false; return; }
  const w = canvas.clientWidth, h = canvas.clientHeight;
  ctx.clearRect(0, 0, w, h);
  specks.forEach(s => {
    s.y -= s.v;
    s.p += 0.02;
    s.x += Math.sin(s.p) * 0.25;
    if (s.y < -5) { s.y = h + 5; s.x = Math.random() * w; }
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(246, 218, 120, ${0.35 + Math.abs(Math.sin(s.p)) * 0.55})`;
    ctx.fill();
  });
  requestAnimationFrame(drawDust);
}
function startDust() {
  if (reduceMotion || dustRunning) return;
  dustRunning = true;
  drawDust();
}
new IntersectionObserver(([entry]) => {
  heroVisible = entry.isIntersecting;
  if (heroVisible) startDust();
}).observe($('.hero'));
addEventListener('resize', () => { resize(); onScroll(); });
resize();
startDust();
