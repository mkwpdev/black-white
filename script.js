(function () {
  "use strict";

  var root = document.documentElement;

  /* Mobile and tablet menu */
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("site-nav");
  var desktop = window.matchMedia("(min-width: 1025px)");

  function setMenu(open) {
    nav.classList.toggle("is-open", open);
    root.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "Close" : "Menu";
  }

  toggle.addEventListener("click", function () {
    setMenu(toggle.getAttribute("aria-expanded") !== "true");
  });

  nav.addEventListener("click", function (event) {
    if (event.target.closest("a")) setMenu(false);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      setMenu(false);
      toggle.focus();
    }
  });

  /* The open menu covers the page, so focus leaving the header closes it */
  document.querySelector(".header").addEventListener("focusout", function (event) {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenu(false);
  });

  window.addEventListener("resize", function () {
    if (desktop.matches && nav.classList.contains("is-open")) setMenu(false);
  });

  /* Photographs fade in once, after they are both near the screen and loaded */
  var photos = document.querySelectorAll("[data-reveal]");

  function reveal(photo) {
    function show() {
      photo.classList.add("is-visible");
    }
    if (photo.complete) {
      show();
    } else {
      photo.addEventListener("load", show, { once: true });
      photo.addEventListener("error", show, { once: true });
    }
  }

  if ("IntersectionObserver" in window) {
    var revealThreshold = 0.1;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting || entry.intersectionRatio < revealThreshold) return;
        observer.unobserve(entry.target);
        reveal(entry.target);
      });
    }, { threshold: revealThreshold });
    photos.forEach(function (photo) { observer.observe(photo); });
  } else {
    photos.forEach(reveal);
  }

  /* Scroll motion: the hero title sinks behind the figure, the manifesto darkens
     word by word. Both are skipped when the visitor prefers reduced motion. */
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!reducedMotion) {
    var TITLE_SPEED = 0.25; /* share of the scroll distance the title lags behind */
    var READ_FROM = 0.85; /* reading starts with the text top at 85% of the window */
    var READ_TO = 0.55; /* and ends with the text bottom at 55% */

    var stage = document.querySelector(".hero__stage");
    var title = document.querySelector(".hero__title");
    var manifesto = document.querySelector(".manifesto__text");
    var frame = 0;

    var words = manifesto.textContent.trim().split(/\s+/).map(function (text) {
      var word = document.createElement("span");
      word.className = "manifesto__word";
      word.textContent = text;
      return word;
    });
    manifesto.textContent = "";
    words.forEach(function (word, index) {
      if (index) manifesto.appendChild(document.createTextNode(" "));
      manifesto.appendChild(word);
    });

    var update = function () {
      frame = 0;
      var stageBox = stage.getBoundingClientRect();
      var textBox = manifesto.getBoundingClientRect();
      var height = window.innerHeight;

      if (stageBox.bottom > 0) {
        title.style.transform = "translateY(" + Math.max(0, window.pageYOffset) * TITLE_SPEED + "px)";
      }

      var distance = height * (READ_FROM - READ_TO) + textBox.height;
      var progress = (height * READ_FROM - textBox.top) / distance;
      words.forEach(function (word, index) {
        word.classList.toggle("is-read", progress * words.length > index);
      });
    };

    var requestUpdate = function () {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    update();
  }

  /* Let details handle activation and animate the answer to its natural height. */
  var motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  document.querySelectorAll(".faq__item").forEach(function (item) {
    var answer = item.querySelector(".faq__answer");
    var opening;
    item.addEventListener("toggle", function () {
      if (opening) opening.cancel();
      if (!item.open || motionPreference.matches || !answer.animate) return;

      opening = answer.animate([
        { height: "0px", paddingBottom: "0px", opacity: 0 },
        { height: answer.offsetHeight + "px", paddingBottom: getComputedStyle(answer).paddingBottom, opacity: 1 }
      ], { duration: 300, easing: "ease-out" });
    });
  });

  /* Reviews: a name shows the matching review */
  var names = document.querySelectorAll(".reviews__name");

  names.forEach(function (name) {
    name.addEventListener("click", function () {
      names.forEach(function (other) {
        var chosen = other === name;
        other.setAttribute("aria-pressed", String(chosen));
        document.getElementById(other.getAttribute("aria-controls")).classList.toggle("is-active", chosen);
      });
    });
  });

  /* Booking links preselect the matching option in the form */
  var type = document.getElementById("booking-type");

  document.querySelectorAll("[data-booking]").forEach(function (link) {
    link.addEventListener("click", function () {
      type.value = link.dataset.booking;
    });
  });

  /* Booking form: validates, then hands the message to the visitor's email app */
  var form = document.getElementById("booking-form");
  var status = document.getElementById("booking-status");
  var required = form.querySelectorAll("[data-error]");
  var address = form.getAttribute("action").replace("mailto:", "");

  form.noValidate = true;

  function validate(field) {
    var valid = field.checkValidity() && field.value.trim() !== "";
    document.getElementById(field.id + "-error").textContent = valid ? "" : field.dataset.error;
    if (valid) {
      field.removeAttribute("aria-invalid");
    } else {
      field.setAttribute("aria-invalid", "true");
    }
    return valid;
  }

  required.forEach(function (field) {
    field.addEventListener("input", function () {
      if (field.hasAttribute("aria-invalid")) validate(field);
    });
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    status.textContent = "";

    var invalid = Array.prototype.filter.call(required, function (field) {
      return !validate(field);
    });
    if (invalid.length) {
      invalid[0].focus();
      return;
    }

    var subject = "Booking: " + type.options[type.selectedIndex].text;
    var body = [
      "Name: " + form.elements.name.value.trim(),
      "Email: " + form.elements.email.value.trim(),
      "",
      form.elements.message.value.trim()
    ].join("\r\n");

    window.location.href = "mailto:" + address +
      "?subject=" + encodeURIComponent(subject) +
      "&body=" + encodeURIComponent(body);

    status.textContent = "Your email app should open with the message ready to send. If it does not, write to " + address + ".";
  });
})();
