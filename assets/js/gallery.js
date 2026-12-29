(function () {
  var BATCH_SIZE = 30;
  var BASE = "/images/gallery/";
  var ASSET_VERSION = "20261229";
  var grid = document.getElementById("photo-gallery");
  var loadMoreBtn = document.getElementById("gallery-load-more");
  var statusEl = document.getElementById("gallery-status");
  var lightbox = document.getElementById("gallery-lightbox");
  if (!grid || !loadMoreBtn || !lightbox) return;

  var photos = [];
  var shown = 0;
  var current = 0;
  var lastFocus = null;
  var touchStartX = 0;
  var touchStartY = 0;

  var imageEl = lightbox.querySelector(".gallery-lightbox-image");
  var captionEl = lightbox.querySelector(".gallery-lightbox-caption");
  var closeBtn = lightbox.querySelector(".gallery-lightbox-close");
  var prevBtn = lightbox.querySelector(".gallery-lightbox-prev");
  var nextBtn = lightbox.querySelector(".gallery-lightbox-next");

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
  }

  function updateLoadMore() {
    var remaining = photos.length - shown;
    if (remaining <= 0) {
      loadMoreBtn.hidden = true;
      setStatus("Showing all " + photos.length + " photos.");
    } else {
      loadMoreBtn.hidden = false;
      setStatus("Showing " + shown + " of " + photos.length + " photos.");
    }
  }

  function renderBatch() {
    var end = Math.min(shown + BATCH_SIZE, photos.length);
    var frag = document.createDocumentFragment();
    for (var i = shown; i < end; i++) {
      frag.appendChild(createThumb(photos[i], i));
    }
    grid.appendChild(frag);
    shown = end;
    updateLoadMore();
  }

  function createThumb(photo, index) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "photo-gallery-item";
    button.setAttribute("aria-label", "Open photo " + (index + 1) + " of " + photos.length);
    button.style.cssText = "display:block;width:100%;max-width:100%;padding:0;border:0;overflow:hidden;aspect-ratio:1/1;";

    var img = document.createElement("img");
    img.src = BASE + photo.thumb;
    img.alt = photo.alt || "Photo from Tony's album";
    img.loading = "lazy";
    img.decoding = "async";
    img.width = photo.thumbWidth;
    img.height = photo.thumbHeight;
    img.style.cssText = "display:block;width:100%;height:100%;max-width:100%;max-height:180px;object-fit:cover;";
    button.appendChild(img);

    button.addEventListener("click", function () {
      openLightbox(index);
    });
    return button;
  }

  function showPhoto(index) {
    if (!photos.length) return;
    current = (index + photos.length) % photos.length;
    var photo = photos[current];
    imageEl.src = BASE + photo.file;
    imageEl.alt = photo.alt || "Photo from Tony's album";
    imageEl.width = photo.width;
    imageEl.height = photo.height;
    captionEl.textContent = current + 1 + " of " + photos.length;
  }

  function openLightbox(index) {
    lastFocus = document.activeElement;
    showPhoto(index);
    lightbox.hidden = false;
    document.body.classList.add("gallery-lightbox-open");
    closeBtn.focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    document.body.classList.remove("gallery-lightbox-open");
    imageEl.removeAttribute("src");
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  function isOpen() {
    return !lightbox.hidden;
  }

  loadMoreBtn.addEventListener("click", function () {
    renderBatch();
  });

  closeBtn.addEventListener("click", closeLightbox);
  prevBtn.addEventListener("click", function () {
    showPhoto(current - 1);
  });
  nextBtn.addEventListener("click", function () {
    showPhoto(current + 1);
  });

  lightbox.addEventListener("click", function (event) {
    if (event.target === lightbox) closeLightbox();
  });

  document.addEventListener("keydown", function (event) {
    if (!isOpen()) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeLightbox();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      showPhoto(current - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      showPhoto(current + 1);
    }
  });

  lightbox.addEventListener(
    "touchstart",
    function (event) {
      if (!event.changedTouches.length) return;
      touchStartX = event.changedTouches[0].clientX;
      touchStartY = event.changedTouches[0].clientY;
    },
    { passive: true }
  );

  lightbox.addEventListener(
    "touchend",
    function (event) {
      if (!isOpen() || !event.changedTouches.length) return;
      var dx = event.changedTouches[0].clientX - touchStartX;
      var dy = event.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
      if (dx < 0) showPhoto(current + 1);
      else showPhoto(current - 1);
    },
    { passive: true }
  );

  grid.style.display = "grid";
  grid.style.gridTemplateColumns = "repeat(auto-fill, minmax(104px, 1fr))";
  grid.style.gap = "8px";

  fetch(BASE + "gallery.json?v=" + ASSET_VERSION)
    .then(function (response) {
      if (!response.ok) throw new Error("Gallery manifest failed to load");
      return response.json();
    })
    .then(function (data) {
      photos = Array.isArray(data.photos) ? data.photos : [];
      if (!photos.length) {
        setStatus("No photos are available.");
        loadMoreBtn.hidden = true;
        return;
      }
      renderBatch();
    })
    .catch(function () {
      setStatus("Photos could not be loaded.");
      loadMoreBtn.hidden = true;
    });
})();
