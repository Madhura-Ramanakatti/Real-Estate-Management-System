// 1. Firebase Config (Existing)
const firebaseConfig = {
  apiKey: "AIzaSyATC0VZUhccSU6Z7yKrpmNvw7cQz3_9mHI",
  authDomain: "real-estate-management-s-66fcd.firebaseapp.com",
  projectId: "real-estate-management-s-66fcd",
  storageBucket: "real-estate-management-s-66fcd.firebasestorage.app",
  messagingSenderId: "97549331168",
  appId: "1:97549331168:web:69a5a0e425d5f23f397e85",
  measurementId: "G-7Q0GN9V5J3"
};

// 2. Initialization
if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

// --- REAL-WORLD MODULES ---

// A. Currency & Formatting Utility
const formatPrice = (val) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0
}).format(val);

// B. Advanced Geocoding Service (Real-World Address to Lat/Lng)
async function getCoordinates(address) {
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}`);
    const data = await response.json();
    if (data.length > 0) return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
    return { lat: 12.9716, lng: 77.5946 }; // Default to Bengaluru
  } catch (err) {
    return { lat: 12.9716, lng: 77.5946 };
  }
}

// C. Live Map Engine (Homepage & Details)
let mainMap = null;
const initLiveMap = async () => {
  const mapOverlay = document.getElementById('mapOverlay');
  const mapContainer = document.getElementById('liveMap');

  if (!mapOverlay || !mapContainer) return;

  mapOverlay.classList.replace('hidden', 'flex');

  if (!mainMap) {
    mainMap = L.map('liveMap', { zoomControl: false }).setView([12.9716, 77.5946], 12);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png').addTo(mainMap);
  }

  // Realistic Feature: Live Clustering Pins
  const snap = await db.collection("properties").get();
  snap.forEach(doc => {
    const p = doc.data();
    if (p.lat && p.lng) {
      const marker = L.marker([p.lat, p.lng]).addTo(mainMap);
      marker.bindPopup(`
                <div class="p-2 text-black">
                    <img src="${p.imageUrl}" class="w-full h-20 object-cover rounded mb-2">
                    <h4 class="font-bold text-sm">${p.title}</h4>
                    <p class="text-blue-600 font-bold">${formatPrice(p.price)}</p>
                    <a href="details.html?id=${doc.id}" class="text-[10px] text-blue-500 underline">View Asset</a>
                </div>
            `);
    }
  });
  setTimeout(() => mainMap.invalidateSize(), 400);
};

// D. Smart Search with Debouncing (Performance Feature)
let searchTimeout;
const handleSearch = (e) => {
  clearTimeout(searchTimeout);
  const query = e.target.value.toLowerCase();
  searchTimeout = setTimeout(async () => {
    const snap = await db.collection("properties").get();
    const filtered = snap.docs.filter(doc => {
      const d = doc.data();
      return d.location.toLowerCase().includes(query) || d.title.toLowerCase().includes(query);
    });
    renderProperties(filtered);
  }, 400);
};

// --- DOM LOGIC ---

document.addEventListener('DOMContentLoaded', () => {
  // 1. Hook up the "Open Live Map" button
  const mapBtn = document.getElementById('openLiveMap');
  if (mapBtn) mapBtn.addEventListener('click', initLiveMap);

  const closeMap = document.getElementById('closeMap');
  if (closeMap) closeMap.addEventListener('click', () => document.getElementById('mapOverlay').classList.add('hidden'));

  // 2. Real-time Search Hook
  const searchInput = document.getElementById('searchLocation');
  if (searchInput) searchInput.addEventListener('input', handleSearch);

  // 3. Realistic Listing with Automatic Map Pinning
  const propertyForm = document.getElementById('propertyForm');
  if (propertyForm) {
    propertyForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const user = auth.currentUser;
      if (!user) return alert("Login required!");

      const address = document.getElementById('location').value;
      const coords = await getCoordinates(address); // Real-world Geocoding

      try {
        await db.collection("properties").add({
          title: document.getElementById('title').value,
          price: Number(document.getElementById('price').value),
          location: address,
          lat: coords.lat,
          lng: coords.lng,
          bhk: document.getElementById('bhk').value,
          type: document.getElementById('type').value,
          imageUrl: document.getElementById('image').value || "https://images.unsplash.com/photo-1560518883-ce09059eeffa",
          ownerId: user.uid,
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        window.location.href = "dashboard.html";
      } catch (err) { alert(err.message); }
    });
  }

  // 4. Detailed Property Sync
  const propertyId = new URLSearchParams(window.location.search).get('id');
  if (propertyId && document.getElementById('det-title')) {
    db.collection("properties").doc(propertyId).onSnapshot(doc => {
      if (doc.exists) {
        const p = doc.data();
        document.getElementById('det-title').innerText = p.title;
        document.getElementById('det-price').innerText = formatPrice(p.price);
        document.getElementById('det-image').src = p.imageUrl;
        // Init Details Map
        const detailMap = L.map('map', { zoomControl: false }).setView([p.lat, p.lng], 15);
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png').addTo(detailMap);
        L.marker([p.lat, p.lng]).addTo(detailMap);
      }
    });
  }
});

// E. UI Rendering Logic
function renderProperties(docs) {
  const grid = document.getElementById('propertyGrid');
  if (!grid) return;

  if (docs.length === 0) {
    grid.innerHTML = `<div class="col-span-full text-center py-20 text-gray-500">No assets match your search.</div>`;
    return;
  }

  grid.innerHTML = docs.map(doc => {
    const p = doc.data();
    return `
            <div class="glass-panel rounded-3xl overflow-hidden group hover:border-blue-500/50 transition-all duration-500">
                <div class="relative h-[250px] overflow-hidden">
                    <img src="${p.imageUrl}" class="w-full h-full object-cover group-hover:scale-110 transition-all duration-700">
                    <div class="absolute top-4 left-4 bg-blue-600 text-[10px] font-bold px-3 py-1 rounded-full uppercase">${p.type}</div>
                </div>
                <div class="p-6">
                    <h3 class="text-xl font-bold text-white truncate">${p.title}</h3>
                    <p class="text-gray-400 text-xs mb-4"><i class="fas fa-map-marker-alt text-blue-500"></i> ${p.location}</p>
                    <div class="flex justify-between items-center border-t border-white/5 pt-4">
                        <span class="text-xl font-bold text-blue-400">${formatPrice(p.price)}</span>
                        <a href="details.html?id=${doc.id}" class="bg-white/10 hover:bg-blue-600 px-4 py-2 rounded-lg text-xs font-bold transition-all">Details</a>
                    </div>
                </div>
            </div>`;
  }).join('');
}

// F. Global Auth Listener
auth.onAuthStateChanged(user => {
  const navs = ['nav-sell', 'nav-dashboard', 'logout-link'];
  navs.forEach(id => document.getElementById(id)?.classList.toggle('hidden', !user));
  document.getElementById('login-link')?.classList.toggle('hidden', !!user);

  if (document.getElementById('propertyGrid')) {
    db.collection("properties").orderBy("createdAt", "desc").onSnapshot(s => renderProperties(s.docs));
  }
});