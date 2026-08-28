class Lightbox {
  constructor() {
    this.lightboxEl = null;
    this.currentImage = null;
    this.init();
  }

  init() {
    this.lightboxEl = document.createElement('div');
    this.lightboxEl.id = 'lightbox';
    this.lightboxEl.className = 'lightbox';
    this.lightboxEl.innerHTML = `
      <div class="lightbox-backdrop"></div>
      <div class="lightbox-content">
        <img src="" alt="" id="lightbox-image">
        <button class="lightbox-close" aria-label="Close">&times;</button>
      </div>
    `;
    document.body.appendChild(this.lightboxEl);

    this.lightboxEl.querySelector('.lightbox-backdrop').addEventListener('click', () => this.close());
    this.lightboxEl.querySelector('.lightbox-close').addEventListener('click', () => this.close());

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.lightboxEl.classList.contains('active')) {
        this.close();
      }
    });

    document.addEventListener('click', (e) => {
      if (e.target.classList.contains('module-image')) {
        e.preventDefault();
        this.open(e.target.src, e.target.alt);
      }
    });
  }

  open(src, alt) {
    const img = this.lightboxEl.querySelector('#lightbox-image');
    img.src = src;
    img.alt = alt;
    this.lightboxEl.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  close() {
    this.lightboxEl.classList.remove('active');
    document.body.style.overflow = '';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new Lightbox();
});
