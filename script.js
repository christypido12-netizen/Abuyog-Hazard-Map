
/* =====================================================
   ABOYOG INTERACTIVE HAZARD & EVACUATION WEBGIS
   Leaflet.js 1.9.4
   Data source: GitHub
===================================================== */


/* =====================================================
   1. GITHUB DATA SOURCES
===================================================== */

const HAZARDS_URL =
  "https://raw.githubusercontent.com/christypido12-netizen/Abuyog-Hazard-Map/refs/heads/main/hazards.geojson";

const EVACUATION_URL =
  "https://raw.githubusercontent.com/christypido12-netizen/Abuyog-Hazard-Map/refs/heads/main/evacuation_centers.csv";


/* =====================================================
   2. CHECK LEAFLET
===================================================== */

if (typeof L === "undefined") {
  const status = document.getElementById("data-status");

  if (status) {
    status.textContent =
      "Error: Leaflet was not loaded. Check your Leaflet JavaScript library.";
  }

  throw new Error("Leaflet library is missing.");
}


/* =====================================================
   3. MAP INITIALIZATION
===================================================== */

const map = L.map("map", {
  zoomControl: false
}).setView([10.7250, 125.0020], 12);

L.control.zoom({
  position: "bottomright"
}).addTo(map);


/* =====================================================
   4. BASEMAPS
===================================================== */

const osm = L.tileLayer(
  "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  {
    attribution: "&copy; OpenStreetMap contributors",
    maxZoom: 19
  }
);

const topo = L.tileLayer(
  "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
  {
    attribution: "&copy; OpenTopoMap contributors",
    maxZoom: 17
  }
);

const satellite = L.tileLayer(
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  {
    attribution: "Tiles &copy; Esri",
    maxZoom: 19
  }
);

osm.addTo(map);

L.control.layers(
  {
    "Street Map": osm,
    "Topographic": topo,
    "Satellite": satellite
  },
  null,
  {
    position: "topright"
  }
).addTo(map);


/* =====================================================
   5. MAP COLORS
===================================================== */

const riskColors = {
  High: "#e74c3c",
  Moderate: "#f39c12",
  Low: "#27ae60",
  Safe: "#3498db"
};

function getRiskColor(risk) {
  const level = String(risk || "").toLowerCase();

  const colors = {
    high: "#e74c3c",
    moderate: "#f39c12",
    low: "#27ae60",
    safe: "#3498db"
  };

  return colors[level] || "#7f8c8d";
}


/* =====================================================
   6. CATEGORY NORMALIZATION
===================================================== */

function normalizeCategory(category) {
  const value = String(category || "")
    .trim()
    .toLowerCase();

  if (value.includes("flood")) {
    return "flood";
  }

  if (value.includes("landslide")) {
    return "landslide";
  }

  if (value.includes("evacuation")) {
    return "evacuation center";
  }

  return value;
}


/* =====================================================
   7. MAP ICONS
===================================================== */

function createHazardIcon(risk) {
  const color = getRiskColor(risk);

  return L.divIcon({
    className: "custom-map-icon",

    html: `
      <div style="
        background:${color};
        width:18px;
        height:18px;
        border:3px solid white;
        border-radius:50%;
        box-shadow:0 2px 6px rgba(0,0,0,.4);
      "></div>
    `,

    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });
}


function createEvacuationIcon() {
  return L.divIcon({
    className: "custom-map-icon",

    html: `
      <div style="
        background:#3498db;
        width:27px;
        height:27px;
        border:2px solid white;
        border-radius:6px;
        display:flex;
        justify-content:center;
        align-items:center;
        color:white;
        font-size:17px;
        font-weight:bold;
        box-shadow:0 2px 6px rgba(0,0,0,.4);
      ">+</div>
    `,

    iconSize: [31, 31],
    iconAnchor: [15, 15]
  });
}


/* =====================================================
   8. MAP LAYERS
===================================================== */

const hazardLayer = L.layerGroup().addTo(map);
const evacuationLayer = L.layerGroup().addTo(map);
const referenceLayer = L.layerGroup().addTo(map);


/* =====================================================
   9. MUNICIPAL HALL REFERENCE MARKER
===================================================== */

const commandMarker = L.marker(
  [10.7469, 125.0127]
).bindPopup(`
  <div class="map-popup">
    <h3>Abuyog Municipal Hall & MDRRMO</h3>
    <p><strong>Location:</strong> Loyonsawang</p>
    <p>Municipal reference location.</p>
  </div>
`);

referenceLayer.addLayer(commandMarker);


/* =====================================================
   10. DATA STORAGE
===================================================== */

let allFeatures = [];


/* =====================================================
   11. HTML TEXT PROTECTION
===================================================== */

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}



/* =====================================================
   12. POPUP CONTENT
===================================================== */

function createPopup(feature, type, lat, lng) {

  const properties = feature.properties || {};

  const name = properties.name || "Unnamed Location";
  const category = properties.category || type;
  const risk = properties.risk || "Unclassified";
  const barangay = properties.barangay || "Not specified";
  const notes = properties.notes || "No additional information";
  const nearest = properties.nearest || "";
  const preferred = String(properties.preferred).toLowerCase() === "yes" ||
                    String(properties.preferred).toLowerCase() === "true";

  return `
    <div class="map-popup">

      <h3>${escapeHTML(name)}</h3>

      <p>
        <strong>Type:</strong>
        ${escapeHTML(category)}
      </p>

      <p>
        <strong>Risk Level:</strong>
        <span style="
          color:${getRiskColor(risk)};
          font-weight:bold;
        ">
          ${escapeHTML(risk)}
        </span>
      </p>

      <p>
        <strong>Barangay:</strong>
        ${escapeHTML(barangay)}
      </p>

      <p>
        <strong>Coordinates:</strong>
        ${Number(lat).toFixed(4)} N,
        ${Number(lng).toFixed(4)} E
      </p>

      <p>
        <strong>Notes:</strong>
        ${escapeHTML(notes)}
      </p>

      ${nearest ? `
        <p style="
          margin-top:6px;
          padding-top:5px;
          border-top:1px dashed #94a3b8;
          color:#065f46;
          font-weight:600;
        ">
          <strong>Nearest Evacuation:</strong>
          ${escapeHTML(nearest)}
        </p>
      ` : ""}

      ${type === "Evacuation Center" ? `
        <p>
          <strong>Preferred:</strong>
          ${preferred ? "Yes" : "No"}
        </p>
      ` : ""}

    </div>
  `;
}



/* =====================================================
   13. ADD HAZARD MARKERS
===================================================== */

function loadHazards(geojson) {

  if (
    !geojson ||
    geojson.type !== "FeatureCollection" ||
    !Array.isArray(geojson.features)
  ) {
    throw new Error("Invalid GeoJSON FeatureCollection.");
  }

  let loaded = 0;

  geojson.features.forEach(feature => {

    if (
      !feature.geometry ||
      feature.geometry.type !== "Point"
    ) {
      console.warn("Skipped unsupported geometry:", feature);
      return;
    }

    const coordinates = feature.geometry.coordinates;

    if (
      !Array.isArray(coordinates) ||
      coordinates.length < 2
    ) {
      return;
    }

    // GeoJSON coordinates are [longitude, latitude]
    const lng = Number(coordinates[0]);
    const lat = Number(coordinates[1]);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      console.warn("Invalid hazard coordinates:", feature);
      return;
    }

    const properties = feature.properties || {};

    const name = properties.name || "Unnamed Hazard";
    const category = properties.category || "Unknown";
    const risk = properties.risk || "Unclassified";
    const barangay = properties.barangay || "Not specified";

    const marker = L.marker(
      [lat, lng],
      {
        icon: createHazardIcon(risk)
      }
    );

    marker.bindPopup(
      createPopup(feature, "Hazard", lat, lng)
    );

    allFeatures.push({
      name: name,
      type: "Hazard",
      category: category,
      risk: risk,
      barangay: barangay,
      lat: lat,
      lng: lng,
      marker: marker
    });

    loaded++;
  });

  console.log("Hazard locations loaded:", loaded);

  return loaded;
}


/* =====================================================
   14. CSV PARSER
===================================================== */

function parseCSV(text) {

  // Remove UTF-8 BOM if present
  text = text.replace(/^\uFEFF/, "");

  const rows = [];

  let row = [];
  let value = "";
  let insideQuotes = false;

  for (let i = 0; i < text.length; i++) {

    const char = text[i];
    const next = text[i + 1];

    if (
      char === '"' &&
      insideQuotes &&
      next === '"'
    ) {
      value += '"';
      i++;
    }

    else if (char === '"') {
      insideQuotes = !insideQuotes;
    }

    else if (char === "," && !insideQuotes) {
      row.push(value.trim());
      value = "";
    }

    else if (
      (char === "\n" || char === "\r") &&
      !insideQuotes
    ) {

      if (char === "\r" && next === "\n") {
        i++;
      }

      row.push(value.trim());

      if (row.some(cell => cell !== "")) {
        rows.push(row);
      }

      row = [];
      value = "";
    }

    else {
      value += char;
    }
  }

  row.push(value.trim());

  if (row.some(cell => cell !== "")) {
    rows.push(row);
  }

  if (rows.length < 2) {
    return [];
  }

  const headers = rows[0].map(header =>
    header.replace(/^\uFEFF/, "").trim()
  );

  return rows.slice(1).map(row => {

    const object = {};

    headers.forEach((header, index) => {
      object[header] = (row[index] || "").trim();
    });

    return object;
  });
}


/* =====================================================
   15. ADD EVACUATION CENTER MARKERS
===================================================== */

function loadEvacuationCenters(csvText) {

  const centers = parseCSV(csvText);

  if (!centers.length) {
    throw new Error("No evacuation center records found in CSV.");
  }

  let loaded = 0;

  centers.forEach(center => {

    const lat = Number(center.lat);
    const lng = Number(center.lng);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      console.warn(
        "Invalid evacuation center coordinates:",
        center
      );
      return;
    }

    const feature = {
      type: "Feature",

      properties: {
        ...center,
        name: center.name || "Unnamed Evacuation Center",
        category: center.category || "Evacuation Center"
      }
    };

    const marker = L.marker(
      [lat, lng],
      {
        icon: createEvacuationIcon()
      }
    );

    marker.bindPopup(
     createPopup(feature, "Evacuation Center", lat, lng)
    );

    allFeatures.push({
      name: center.name || "Unnamed Evacuation Center",
      type: "Evacuation Center",
      category: "Evacuation Center",
      risk: center.risk || "Safe",
      barangay: center.barangay || "Not specified",
      lat: lat,
      lng: lng,
      marker: marker
    });

    loaded++;
  });

  console.log("Evacuation centers loaded:", loaded);

  return loaded;
}


/* =====================================================
   16. FEATURE DIRECTORY
===================================================== */

function updateFeatureDirectory(features = allFeatures) {

  const directory = document.getElementById("feature-list");

  if (!directory) return;

  directory.innerHTML = "";

  if (!features.length) {

    directory.innerHTML = `
      <li>No matching locations found.</li>
    `;

    return;
  }

  features.forEach(feature => {

    // The HTML uses UL, so create LI elements.
    const item = document.createElement("li");

    item.className = "feature-item";

    item.innerHTML = `
      <div class="feature-info">

        <strong>${escapeHTML(feature.name)}</strong>

        <small>
          ${escapeHTML(feature.category)} ·
          ${escapeHTML(feature.barangay)}
        </small>

      </div>

      <span style="
        color:${getRiskColor(feature.risk)};
        font-weight:bold;
      ">
        ${escapeHTML(feature.risk)}
      </span>
    `;

    item.addEventListener("click", () => {

      map.setView(
        [feature.lat, feature.lng],
        16
      );

      feature.marker.openPopup();

    });

    directory.appendChild(item);

  });
}


/* =====================================================
   17. RISK AND CATEGORY FILTERS
===================================================== */

function applyFilters() {

  const selectedRisk =
    document.getElementById("risk-filter")?.value || "ALL";

  const selectedCategories = Array.from(
    document.querySelectorAll(".layer-filter:checked")
  ).map(input =>
    normalizeCategory(input.value)
  );

  hazardLayer.clearLayers();
  evacuationLayer.clearLayers();

  const filteredFeatures = allFeatures.filter(feature => {

    const matchesRisk =
      selectedRisk.toUpperCase() === "ALL" ||
      String(feature.risk).toLowerCase() ===
      selectedRisk.toLowerCase();

    const category = normalizeCategory(feature.category);

    const matchesCategory =
      selectedCategories.includes(category);

    const matches = matchesRisk && matchesCategory;

    if (matches) {

      if (feature.type === "Hazard") {
        feature.marker.addTo(hazardLayer);
      }

      else if (feature.type === "Evacuation Center") {
        feature.marker.addTo(evacuationLayer);
      }
    }

    return matches;
  });

  updateFeatureDirectory(filteredFeatures);

  updateStatistics(filteredFeatures);

  setText("feature-count", filteredFeatures.length);

  console.log(
    "Visible features:",
    filteredFeatures.length
  );
}


/* =====================================================
   18. STATISTICS
===================================================== */

function updateStatistics(features = allFeatures) {

  const hazards = features.filter(
    item => item.type === "Hazard"
  );

  const centers = features.filter(
    item => item.type === "Evacuation Center"
  );

  const high = hazards.filter(
    item => String(item.risk).toLowerCase() === "high"
  );

  const moderate = hazards.filter(
    item => String(item.risk).toLowerCase() === "moderate"
  );

  const low = hazards.filter(
    item => String(item.risk).toLowerCase() === "low"
  );

  setText("hazard-count", hazards.length);
  setText("evacuation-count", centers.length);
  setText("high-count", high.length);
  setText("moderate-count", moderate.length);
  setText("low-count", low.length);
}


function setText(id, value) {

  const element = document.getElementById(id);

  if (element) {
    element.textContent = value;
  }
}


/* =====================================================
   19. DATA LOADING STATUS
===================================================== */

function updateStatus(message, state = "success") {

  const status = document.getElementById("data-status");

  if (!status) return;

  status.textContent = message;

  status.classList.remove(
    "success",
    "error",
    "loading"
  );

  status.classList.add(state);
}


/* =====================================================
   20. LOAD DATA FROM GITHUB
===================================================== */

async function loadMapData() {

  updateStatus(
    "Loading hazard and evacuation data from GitHub...",
    "loading"
  );

  allFeatures = [];

  const results = await Promise.allSettled([

    fetch(HAZARDS_URL, {
      cache: "no-store"
    }).then(response => {

      if (!response.ok) {
        throw new Error(
          `Hazards file returned HTTP ${response.status}`
        );
      }

      return response.json();
    }),

    fetch(EVACUATION_URL, {
      cache: "no-store"
    }).then(response => {

      if (!response.ok) {
        throw new Error(
          `Evacuation CSV returned HTTP ${response.status}`
        );
      }

      return response.text();
    })

  ]);


  let hazardCount = 0;
  let evacuationCount = 0;

  const errors = [];


  // Load GeoJSON
  if (results[0].status === "fulfilled") {

    try {

      hazardCount = loadHazards(results[0].value);

    } catch (error) {

      console.error("Hazard processing error:", error);

      errors.push(
        "Hazards: " + error.message
      );
    }

  } else {

    console.error(
      "Hazard fetch error:",
      results[0].reason
    );

    errors.push(
      "Hazards: " + results[0].reason.message
    );
  }


  // Load CSV
  if (results[1].status === "fulfilled") {

    try {

      evacuationCount = loadEvacuationCenters(
        results[1].value
      );

    } catch (error) {

      console.error(
        "Evacuation processing error:",
        error
      );

      errors.push(
        "Evacuation centers: " + error.message
      );
    }

  } else {

    console.error(
      "Evacuation fetch error:",
      results[1].reason
    );

    errors.push(
      "Evacuation centers: " +
      results[1].reason.message
    );
  }


  // Update filters, markers, directory, and statistics
  applyFilters();


  // Automatically zoom to loaded features
  if (allFeatures.length > 0) {

    const bounds = L.featureGroup(
      allFeatures.map(feature => feature.marker)
    ).getBounds();

    // Include the Municipal Hall reference point
    bounds.extend(commandMarker.getLatLng());

    if (bounds.isValid()) {

      map.fitBounds(
        bounds.pad(0.12),
        {
          maxZoom: 14,
          padding: [30, 30]
        }
      );
    }

  } else {

    map.setView([10.7250, 125.0020], 12);
  }


  // Final status
  if (errors.length === 0) {

    updateStatus(
      `Successfully loaded ${hazardCount} hazard locations and ${evacuationCount} evacuation centers.`,
      "success"
    );

  } else {

    updateStatus(
      `Loaded ${hazardCount} hazards and ${evacuationCount} evacuation centers. Errors: ${errors.join(" | ")}`,
      "error"
    );

  }


  // Console diagnostics
  console.log("========== MAP DATA REPORT ==========");
  console.log("Hazard locations:", hazardCount);
  console.log("Evacuation centers:", evacuationCount);
  console.log("Total locations:", allFeatures.length);
  console.log("Loading errors:", errors);
  console.log("=====================================");

  // Recalculate map size after loading
  map.invalidateSize();
}


/* =====================================================
   21. EVENT LISTENERS
===================================================== */

// Risk filter
document.getElementById("risk-filter")
  ?.addEventListener("change", applyFilters);


// Flood, Landslide, and Evacuation Center filters
document.querySelectorAll(".layer-filter")
  .forEach(input => {

    input.addEventListener("change", applyFilters);

  });


// Reset map view
document.getElementById("btn-reset-view")
  ?.addEventListener("click", () => {

    if (allFeatures.length > 0) {

      const bounds = L.featureGroup(
        allFeatures.map(feature => feature.marker)
      ).getBounds();

      bounds.extend(commandMarker.getLatLng());

      map.fitBounds(bounds.pad(0.12), {
        maxZoom: 14
      });

    } else {

      map.setView([10.7250, 125.0020], 12);

    }

  });


/* =====================================================
   22. INITIALIZE MAP DATA
===================================================== */

loadMapData();
