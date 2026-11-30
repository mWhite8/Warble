import { getUser, createPost, uploadFile, getPostsInView } from "./supabase.js";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const form = document.getElementById("post-form");
const latInput = document.getElementById("lat");
const lngInput = document.getElementById("lng");
const titleInput = document.getElementById("title");
const fileInput = document.getElementById("file");
const privateInput = document.getElementById("private");
const submitButton = document.getElementById("submit");
const message = document.getElementById("message");
const userStatus = document.getElementById("user-status");

const map = L.map("map").setView([33.2148, -97.1331], 13);

L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(map);

const pinLayer = L.layerGroup().addTo(map);
let selectedMarker = null;

function showMessage(text, type) {
  message.textContent = text;
  message.className = type;
}

function setSelected(lat, lng) {
  if (selectedMarker) {
    selectedMarker.setLatLng([lat, lng]);
  } else {
    selectedMarker = L.marker([lat, lng]).addTo(map);
  }
}

// popup built with textContent so titles can't inject html
function popupFor(post) {
  const el = document.createElement("div");
  const title = document.createElement("strong");
  title.textContent = post.title || "Untitled";
  const date = document.createElement("div");
  date.textContent = new Date(post.created_at).toLocaleString();
  el.append(title, date);
  if (post.is_private) {
    const tag = document.createElement("em");
    tag.textContent = "private";
    el.append(tag);
  }
  return el;
}

async function loadPins() {
  try {
    const posts = await getPostsInView(map.getBounds());
    pinLayer.clearLayers();
    for (const post of posts) {
      L.circleMarker([post.lat, post.lng], { radius: 7, color: "#2196F3" })
        .bindPopup(popupFor(post))
        .addTo(pinLayer);
    }
  } catch (err) {
    console.error(err);
    showMessage("Could not load posts: " + err.message, "error");
  }
}

async function showUserStatus() {
  const user = await getUser();
  if (!user) {
    userStatus.textContent = "Not signed in. You'll post as a guest.";
  } else if (user.is_anonymous) {
    userStatus.textContent = "Posting as a guest.";
  } else {
    userStatus.textContent = "Signed in as " + user.email;
  }
}

map.on("click", (e) => {
  latInput.value = e.latlng.lat.toFixed(6);
  lngInput.value = e.latlng.lng.toFixed(6);
  setSelected(e.latlng.lat, e.latlng.lng);
});

for (const input of [latInput, lngInput]) {
  input.addEventListener("change", () => {
    const lat = parseFloat(latInput.value);
    const lng = parseFloat(lngInput.value);
    if (!isNaN(lat) && !isNaN(lng)) {
      setSelected(lat, lng);
      map.panTo([lat, lng]);
    }
  });
}

map.on("moveend", loadPins);

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const lat = parseFloat(latInput.value);
  const lng = parseFloat(lngInput.value);
  const file = fileInput.files[0];

  if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    showMessage("Pick a spot on the map or enter valid coordinates.", "error");
    return;
  }
  if (file && file.size > MAX_FILE_SIZE) {
    showMessage("File must be under 10 MB.", "error");
    return;
  }

  submitButton.disabled = true;
  showMessage("Saving...", "");

  try {
    const postId = await createPost({
      lat,
      lng,
      title: titleInput.value.trim(),
      isPrivate: privateInput.checked,
    });

    if (file) {
      try {
        await uploadFile(postId, file);
      } catch (err) {
        console.error(err);
        showMessage("Post saved, but the file upload failed: " + err.message, "error");
        await loadPins();
        return;
      }
    }

    showMessage("Posted! ID: " + postId, "success");
    form.reset();
    if (selectedMarker) {
      selectedMarker.remove();
      selectedMarker = null;
    }
    await showUserStatus();
    await loadPins();
  } catch (err) {
    console.error(err);
    showMessage("Error: " + err.message, "error");
  } finally {
    submitButton.disabled = false;
  }
});

showUserStatus();
loadPins();
