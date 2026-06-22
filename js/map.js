// LifeBridge AI - Interactive Map Controller (Leaflet.js)

class EmergencyMap {
  constructor(mapContainerId) {
    this.containerId = mapContainerId;
    this.map = null;
    this.shelterGroup = null;
    this.roadGroup = null;
    this.hazardGroup = null;
    this.beaconGroup = null;
    this.userReportGroup = null;

    // References to database objects
    this.roads = JSON.parse(JSON.stringify(ROADS_DATA));
    this.shelters = JSON.parse(JSON.stringify(SHELTERS_DATA));
  }

  // Initialize Map
  init() {
    if (!document.getElementById(this.containerId)) return;

    // Create Map center in San Francisco
    this.map = L.map(this.containerId, {
      center: BASE_COORDS,
      zoom: 13,
      zoomControl: false // Add it manually at a different position if wanted
    });

    // Dark-themed tiles from CartoDB
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 20
    }).addTo(this.map);

    L.control.zoom({ position: 'bottomright' }).addTo(this.map);

    // Initialize Layer Groups
    this.shelterGroup = L.layerGroup().addTo(this.map);
    this.roadGroup = L.layerGroup().addTo(this.map);
    this.hazardGroup = L.layerGroup().addTo(this.map);
    this.beaconGroup = L.layerGroup().addTo(this.map);
    this.userReportGroup = L.layerGroup().addTo(this.map);

    // Render baseline state
    this.renderRoads();
    this.renderShelters();
  }

  // Clear all scenario overlays and reset
  reset() {
    this.hazardGroup.clearLayers();
    this.beaconGroup.clearLayers();
    this.userReportGroup.clearLayers();

    // Reset base data
    this.roads = JSON.parse(JSON.stringify(ROADS_DATA));
    this.shelters = JSON.parse(JSON.stringify(SHELTERS_DATA));

    this.renderRoads();
    this.renderShelters();
    this.map.setView(BASE_COORDS, 13);
  }

  // Render roads with state colors
  renderRoads() {
    this.roadGroup.clearLayers();

    this.roads.forEach(road => {
      let color = "#30d158"; // safe = green
      let weight = 4;
      let dashArray = null;

      if (road.status === "flooded") {
        color = "#0a84ff"; // flooded = blue
        weight = 5;
        dashArray = "5, 10";
      } else if (road.status === "blocked") {
        color = "#ff453a"; // blocked = red
        weight = 6;
      } else if (road.status === "caution") {
        color = "#ffd60a"; // caution = yellow
        weight = 4.5;
        dashArray = "10, 5";
      }

      const polyline = L.polyline(road.coords, {
        color: color,
        weight: weight,
        opacity: 0.85,
        dashArray: dashArray,
        lineJoin: 'round'
      });

      // Add tooltip showing roadway details
      let statusText = "🟢 Safe";
      if (road.status === "flooded") statusText = "🔵 Flooded - Submerged";
      if (road.status === "blocked") statusText = "🔴 Blocked - Impassable";
      if (road.status === "caution") statusText = "🟡 Caution - Hazards";

      polyline.bindTooltip(`<strong>${road.name}</strong><br>Status: ${statusText}`, {
        sticky: true,
        className: 'custom-map-tooltip'
      });

      this.roadGroup.addLayer(polyline);
    });
  }

  // Render Shelters with markers colored by state
  renderShelters() {
    this.shelterGroup.clearLayers();

    this.shelters.forEach(shelter => {
      let colorClass = "shelter-active";
      let statusText = "Open";

      if (shelter.status === "caution") {
        colorClass = "shelter-caution";
        statusText = "Near Capacity";
      } else if (shelter.status === "full") {
        colorClass = "shelter-full";
        statusText = "Full (Diverting)";
      }

      // Create Custom SVG Icon for Marker
      const customIcon = L.divIcon({
        className: 'custom-shelter-marker-container',
        html: `
          <div class="map-marker-pulse ${colorClass}"></div>
          <div class="map-marker-icon ${colorClass}">
            <svg viewBox="0 0 24 24" width="16" height="16" stroke="white" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
              <polyline points="9 22 9 12 15 12 15 22"></polyline>
            </svg>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });

      const marker = L.marker([shelter.lat, shelter.lng], { icon: customIcon });

      const capacityPct = Math.round((shelter.occupied / shelter.capacity) * 100);

      const popupContent = `
        <div class="map-popup-card">
          <h4>${shelter.name}</h4>
          <p><strong>Status:</strong> <span class="badge-${shelter.status}">${statusText}</span></p>
          <div class="bar-progress-container">
            <div class="progress-bar-label">Capacity: ${shelter.occupied} / ${shelter.capacity} (${capacityPct}%)</div>
            <div class="progress-bar-bg"><div class="progress-bar-fill ${shelter.status}" style="width: ${capacityPct}%"></div></div>
          </div>
          <div class="supplies-summary">
            <span>💧 H₂O: ${shelter.supplies.water}%</span>
            <span>🍞 Food: ${shelter.supplies.food}%</span>
            <span>💊 Meds: ${shelter.supplies.meds}%</span>
          </div>
          <div class="amenities-summary">
            ${shelter.amenities.map(a => `<span class="amenity-tag">${a}</span>`).join("")}
          </div>
        </div>
      `;

      marker.bindPopup(popupContent, {
        className: 'custom-map-popup',
        maxWidth: 260
      });

      // Bind tooltip for simple hover status
      marker.bindTooltip(`${shelter.name} (${capacityPct}% Full)`, {
        direction: 'top',
        offset: [0, -10]
      });

      this.shelterGroup.addLayer(marker);
    });
  }

  // Update Map based on Disaster Scenario selection
  applyScenario(scenarioKey) {
    this.reset();
    const config = DISASTER_SCENARIOS[scenarioKey];
    if (!config) return;

    // Apply road overrides
    Object.keys(config.roadStatusOverrides).forEach(roadId => {
      const road = this.roads.find(r => r.id === roadId);
      if (road) {
        road.status = config.roadStatusOverrides[roadId];
      }
    });

    // Apply shelter overrides
    Object.keys(config.shelterCapacityOverrides).forEach(shelterId => {
      const shelter = this.shelters.find(s => s.id === shelterId);
      if (shelter) {
        const override = config.shelterCapacityOverrides[shelterId];
        shelter.occupied = override.occupied;
        shelter.status = override.status;
      }
    });

    // Redraw base features
    this.renderRoads();
    this.renderShelters();

    // Render Scenario Hazards
    config.mapHazards.forEach(hazard => {
      if (hazard.type === "polygon") {
        const poly = L.polygon(hazard.coords, {
          color: hazard.color,
          fillColor: hazard.fillColor,
          fillOpacity: hazard.fillOpacity,
          weight: 2
        }).addTo(this.hazardGroup);

        poly.bindPopup(hazard.popup, { className: 'custom-map-popup' });
      } else if (hazard.type === "circle") {
        const circ = L.circle(hazard.center, {
          radius: hazard.radius,
          color: hazard.color,
          fillColor: hazard.fillColor,
          fillOpacity: hazard.fillOpacity,
          weight: 2
        }).addTo(this.hazardGroup);

        circ.bindPopup(hazard.popup, { className: 'custom-map-popup' });

        // If earthquake scenario, pan map directly to epicenter
        if (scenarioKey === "earthquake" && hazard.color === "#ff3b30") {
          this.map.setView(hazard.center, 14);
        }
      }
    });
  }

  // Dispatch SOS Distress Beacon
  triggerSOSBeacon(name = "Self") {
    // Generate slight offset from center to show beacon clearly
    const offsetLat = (Math.random() - 0.5) * 0.015;
    const offsetLng = (Math.random() - 0.5) * 0.015;
    const beaconCoords = [BASE_COORDS[0] + offsetLat, BASE_COORDS[1] + offsetLng];

    const sosIcon = L.divIcon({
      className: 'custom-sos-marker-container',
      html: `
        <div class="sos-ripple"></div>
        <div class="sos-ripple-outer"></div>
        <div class="sos-beacon-core">
          <svg viewBox="0 0 24 24" width="16" height="16" stroke="white" stroke-width="3" fill="none">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
            <line x1="12" y1="9" x2="12" y2="13"></line>
            <line x1="12" y1="17" x2="12.01" y2="17"></line>
          </svg>
        </div>
      `,
      iconSize: [40, 40],
      iconAnchor: [20, 20]
    });

    const sosMarker = L.marker(beaconCoords, { icon: sosIcon }).addTo(this.beaconGroup);
    
    sosMarker.bindPopup(`
      <div class="map-popup-card sos-card">
        <h4 style="color: #ff3b30; display: flex; align-items: center; gap: 8px;">
          <span class="pulse-red-dot"></span> SOS EMERGENCY BEACON
        </h4>
        <p><strong>Broadcaster:</strong> ${name}</p>
        <p><strong>GPS Coordinates:</strong> ${beaconCoords[0].toFixed(5)}, ${beaconCoords[1].toFixed(5)}</p>
        <p><strong>Status:</strong> Active Signal, Broadcasted to Responders</p>
        <p style="font-size: 11px; color: #8e8e93; margin-top: 5px;">Satellite channels established. Stand by for contact.</p>
      </div>
    `, {
      className: 'custom-map-popup',
      maxWidth: 240
    }).openPopup();

    this.map.setView(beaconCoords, 14);
    return beaconCoords;
  }

  // Add Citizen Reported Hazard Marker
  addCitizenReport(type, description, severity) {
    const offsetLat = (Math.random() - 0.5) * 0.025;
    const offsetLng = (Math.random() - 0.5) * 0.025;
    const coords = [BASE_COORDS[0] + offsetLat, BASE_COORDS[1] + offsetLng];

    let iconColor = "#ffcc00"; // yellow
    if (severity === "critical") iconColor = "#ff3b30"; // red
    if (severity === "high") iconColor = "#ff9500"; // orange

    const hazardIcon = L.divIcon({
      className: 'citizen-hazard-marker',
      html: `
        <div class="citizen-marker-glow" style="box-shadow: 0 0 10px ${iconColor}"></div>
        <div class="citizen-marker-core" style="background-color: ${iconColor}">
          <svg viewBox="0 0 24 24" width="14" height="14" stroke="white" stroke-width="2.5" fill="none">
            <polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"></polygon>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });

    const marker = L.marker(coords, { icon: hazardIcon }).addTo(this.userReportGroup);

    marker.bindPopup(`
      <div class="map-popup-card">
        <h4 style="color: ${iconColor}; text-transform: uppercase;">⚠️ USER REPORTED: ${type}</h4>
        <p><strong>Severity:</strong> <span style="color: ${iconColor}; font-weight: bold;">${severity.toUpperCase()}</span></p>
        <p><strong>Details:</strong> ${description}</p>
        <p style="font-size: 11px; color: #8e8e93; margin-top: 5px;">Reported just now. Coordinates sent to dispatch center.</p>
      </div>
    `, {
      className: 'custom-map-popup',
      maxWidth: 220
    });

    this.map.setView(coords, 13);
    return coords;
  }
}

window.EmergencyMap = EmergencyMap;
