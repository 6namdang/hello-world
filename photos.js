(function () {
  var viewer = document.getElementById("viewer");
  var shots = Array.prototype.slice.call(document.querySelectorAll(".shot"));
  if (!viewer || typeof viewer.showModal !== "function" || shots.length === 0) return;

  var stage = document.getElementById("viewer-stage");
  var image = document.getElementById("viewer-image");
  var caption = document.getElementById("viewer-caption");
  var count = document.getElementById("viewer-count");
  var index = 0;

  function show(next) {
    index = (next + shots.length) % shots.length;
    var shot = shots[index];
    var thumb = shot.querySelector("img");
    var title = shot.closest(".album").querySelector("h2");

    image.src = shot.href;
    image.alt = thumb.alt;
    caption.textContent = title ? title.textContent : "";
    count.textContent = index + 1 + " / " + shots.length;
  }

  shots.forEach(function (shot, position) {
    shot.addEventListener("click", function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      show(position);
      viewer.showModal();
    });
  });

  document.getElementById("viewer-prev").addEventListener("click", function () {
    show(index - 1);
  });

  document.getElementById("viewer-next").addEventListener("click", function () {
    show(index + 1);
  });

  document.getElementById("viewer-close").addEventListener("click", function () {
    viewer.close();
  });

  stage.addEventListener("click", function (event) {
    if (event.target === stage) viewer.close();
  });

  viewer.addEventListener("keydown", function (event) {
    if (event.key === "ArrowLeft") show(index - 1);
    else if (event.key === "ArrowRight") show(index + 1);
  });

  viewer.addEventListener("close", function () {
    image.removeAttribute("src");
    shots[index].focus();
  });
})();
