// LifeBridge AI - Main Application Controller

document.addEventListener("DOMContentLoaded", () => {
  // App State variables
  let currentScenario = "none";
  let activeTab = "dashboard";
  let satelliteOnline = true;

  // Initialize Map
  const emergencyMap = new EmergencyMap("map");
  emergencyMap.init();

  // Initialize AI Agent
  const agent = new EmergencyAgent();

  // Working data copies (to allow dynamic updates in memory)
  let currentShelters = JSON.parse(JSON.stringify(SHELTERS_DATA));
  let currentRoads = JSON.parse(JSON.stringify(ROADS_DATA));
  let currentFamilyNet = JSON.parse(JSON.stringify(FAMILY_NET_DATA));
  let currentVolunteerTasks = JSON.parse(JSON.stringify(VOLUNTEER_TASKS_DATA));

  // --- 1. View Routing (Tab Navigation) ---
  const tabTriggers = document.querySelectorAll(".nav-link");
  const tabContents = document.querySelectorAll(".tab-content");

  tabTriggers.forEach(trigger => {
    trigger.addEventListener("click", (e) => {
      e.preventDefault();
      const targetTab = trigger.getAttribute("data-tab");
      if (!targetTab) return;

      // Update Navigation styling
      tabTriggers.forEach(t => t.classList.remove("active"));
      trigger.classList.add("active");

      // Show target tab content, hide others
      tabContents.forEach(content => {
        if (content.id === `${targetTab}-tab`) {
          content.classList.add("active");
        } else {
          content.classList.remove("active");
        }
      });

      activeTab = targetTab;

      // If switching back to dashboard, invalidate Leaflet map size so tiles render correctly
      if (targetTab === "dashboard") {
        setTimeout(() => {
          emergencyMap.map.invalidateSize();
        }, 100);
      }
    });
  });

  // --- 2. Live Telemetry Charts (SVG) ---
  function renderTelemetryCharts(seismicData, windData, waterData) {
    const drawLine = (data, maxVal, width = 280, height = 70) => {
      const points = data.map((val, idx) => {
        const x = (idx / (data.length - 1)) * width;
        // Invert Y axis for SVG (0 is top, height is bottom)
        const y = height - (val / maxVal) * height * 0.8 - (height * 0.1);
        return `${x},${y}`;
      });
      return points.join(" ");
    };

    // Seismic Chart
    const seismicSvg = document.getElementById("seismic-chart");
    if (seismicSvg) {
      const maxSeismic = Math.max(...seismicData, 8.0);
      const points = drawLine(seismicData, maxSeismic);
      seismicSvg.innerHTML = `
        <polyline fill="none" stroke="#ff3b30" stroke-width="2" points="${points}" />
        <g stroke="#ff3b30" stroke-width="1" opacity="0.3">
          ${seismicData.map((v, i) => `<circle cx="${(i / (seismicData.length - 1)) * 280}" cy="${70 - (v / maxSeismic) * 70 * 0.8 - 7}" r="3" fill="#ff3b30" />`).join("")}
        </g>
      `;
    }

    // Wind Speed Chart
    const windSvg = document.getElementById("wind-chart");
    if (windSvg) {
      const maxWind = Math.max(...windData, 120);
      const points = drawLine(windData, maxWind);
      windSvg.innerHTML = `
        <polyline fill="none" stroke="#007aff" stroke-width="2" points="${points}" />
        <g stroke="#007aff" stroke-width="1" opacity="0.3">
          ${windData.map((v, i) => `<circle cx="${(i / (windData.length - 1)) * 280}" cy="${70 - (v / maxWind) * 70 * 0.8 - 7}" r="3" fill="#007aff" />`).join("")}
        </g>
      `;
    }

    // Water Level Chart
    const waterSvg = document.getElementById("water-chart");
    if (waterSvg) {
      const maxWater = Math.max(...waterData, 6.0);
      const points = drawLine(waterData, maxWater);
      waterSvg.innerHTML = `
        <polyline fill="none" stroke="#30d158" stroke-width="2" points="${points}" />
        <g stroke="#30d158" stroke-width="1" opacity="0.3">
          ${waterData.map((v, i) => `<circle cx="${(i / (waterData.length - 1)) * 280}" cy="${70 - (v / maxWater) * 70 * 0.8 - 7}" r="3" fill="#30d158" />`).join("")}
        </g>
      `;
    }
  }

  // --- 3. Scenario Simulation Engine ---
  const scenarioSelector = document.getElementById("scenario-select");
  if (scenarioSelector) {
    scenarioSelector.addEventListener("change", (e) => {
      const selected = e.target.value;
      triggerScenario(selected);
    });
  }

  function triggerScenario(scenarioKey) {
    currentScenario = scenarioKey;
    const config = DISASTER_SCENARIOS[scenarioKey];
    if (!config) return;

    // Apply Scenario in map
    emergencyMap.applyScenario(scenarioKey);

    // Update in-memory road and shelter lists based on scenario overrides
    currentShelters = JSON.parse(JSON.stringify(SHELTERS_DATA));
    currentRoads = JSON.parse(JSON.stringify(ROADS_DATA));

    Object.keys(config.roadStatusOverrides).forEach(roadId => {
      const r = currentRoads.find(road => road.id === roadId);
      if (r) r.status = config.roadStatusOverrides[roadId];
    });

    Object.keys(config.shelterCapacityOverrides).forEach(shelterId => {
      const s = currentShelters.find(she => she.id === shelterId);
      if (s) {
        s.occupied = config.shelterCapacityOverrides[shelterId].occupied;
        s.status = config.shelterCapacityOverrides[shelterId].status;
      }
    });

    // Redraw lists in UI
    renderSheltersList();
    renderRoadsList();

    // Update operational feed
    const alertFeedContainer = document.getElementById("alert-feed");
    if (alertFeedContainer) {
      alertFeedContainer.innerHTML = config.alertFeed
        .map(alert => `
          <div class="alert-feed-item severity-${config.severity}">
            <div class="alert-time">Just Now</div>
            <div class="alert-text">${alert}</div>
          </div>
        `).join("");
    }

    // Update Telemetry Panel Numbers
    const lastIdx = config.telemetry.seismic.length - 1;
    document.getElementById("telemetry-seismic-val").innerText = config.telemetry.seismic[lastIdx].toFixed(1) + " Richter";
    document.getElementById("telemetry-wind-val").innerText = config.telemetry.wind[lastIdx] + " mph";
    document.getElementById("telemetry-water-val").innerText = config.telemetry.waterLevel[lastIdx].toFixed(1) + " m";
    document.getElementById("telemetry-power-val").innerText = config.telemetry.powerGrid + "%";

    // Re-draw telemetry curves
    renderTelemetryCharts(config.telemetry.seismic, config.telemetry.wind, config.telemetry.waterLevel);

    // Update Alert Header Bar
    const alertHeader = document.getElementById("active-alert-bar");
    const alertTextSpan = document.getElementById("active-alert-text");
    if (alertHeader && alertTextSpan) {
      if (scenarioKey === "none") {
        alertHeader.className = "alert-bar-container normal";
        alertTextSpan.innerHTML = `🟢 <strong>System Status:</strong> Normal operations active. Grid stable.`;
      } else {
        alertHeader.className = `alert-bar-container danger-alert`;
        alertTextSpan.innerHTML = `🚨 <strong>Emergency Broadcast:</strong> ${config.name} — Status: ${config.statusText}`;
      }
    }

    // Auto chatbot intro for new scenario
    appendAgentChat(`[SYSTEM BRIEFING] Initiated simulation for **${config.name}**. I have parsed the structural status of all shelters and road networks. Ask me any safety question (e.g. "which shelters have medical amenities?" or "is US-101 safe?").`);
  }

  // --- 4. Render UI Lists (Shelters, Roads, Family, Volunteer Tasks) ---

  function renderSheltersList() {
    const listElement = document.getElementById("shelter-list-body");
    if (!listElement) return;

    listElement.innerHTML = currentShelters.map(s => {
      const capPct = Math.round((s.occupied / s.capacity) * 100);
      let badgeClass = "badge-safe";
      let statusLabel = "Active";

      if (s.status === "caution") {
        badgeClass = "badge-caution";
        statusLabel = "Near Capacity";
      } else if (s.status === "full") {
        badgeClass = "badge-danger";
        statusLabel = "Full / Evacuate";
      }

      return `
        <div class="resource-card card-glass">
          <div class="resource-card-header">
            <h4>${s.name}</h4>
            <span class="badge ${badgeClass}">${statusLabel}</span>
          </div>
          <div class="progress-bar-container" style="margin: 10px 0;">
            <div class="progress-bar-label">Beds occupied: ${s.occupied} / ${s.capacity} (${capPct}%)</div>
            <div class="progress-bar-bg"><div class="progress-bar-fill ${s.status}" style="width: ${capPct}%"></div></div>
          </div>
          <div class="supplies-grid">
            <div class="supply-stat">💧 Water: <strong>${s.supplies.water}%</strong></div>
            <div class="supply-stat">🍞 Food: <strong>${s.supplies.food}%</strong></div>
            <div class="supply-stat">💊 Meds: <strong>${s.supplies.meds}%</strong></div>
            <div class="supply-stat">🧣 Warmth: <strong>${s.supplies.blankets}%</strong></div>
          </div>
          <div class="card-footer-tags">
            ${s.amenities.map(a => `<span class="amenity-pill">${a}</span>`).join("")}
          </div>
        </div>
      `;
    }).join("");
  }

  function renderRoadsList() {
    const listElement = document.getElementById("roads-list-body");
    if (!listElement) return;

    listElement.innerHTML = currentRoads.map(r => {
      let badgeClass = "badge-safe";
      let label = "Safe to Travel";

      if (r.status === "flooded") {
        badgeClass = "badge-info";
        label = "Flooded / Blocked";
      } else if (r.status === "blocked") {
        badgeClass = "badge-danger";
        label = "Physical Blockage";
      } else if (r.status === "caution") {
        badgeClass = "badge-caution";
        label = "Minor Hazards";
      }

      return `
        <tr class="road-row">
          <td><strong>${r.name}</strong></td>
          <td><span class="badge ${badgeClass}">${label}</span></td>
          <td>
            ${r.status === "safe" ? "Clear thoroughfare." : ""}
            ${r.status === "flooded" ? "Avoid water heights up to 4ft." : ""}
            ${r.status === "blocked" ? "Structure compromised. Detours active." : ""}
            ${r.status === "caution" ? "Emergency crews in transit." : ""}
          </td>
        </tr>
      `;
    }).join("");
  }

  function renderFamilyNet() {
    const container = document.getElementById("family-list-container");
    if (!container) return;

    container.innerHTML = currentFamilyNet.map(f => {
      let batColor = "#30d158";
      if (f.battery <= 20) batColor = "#ff3b30";
      else if (f.battery <= 50) batColor = "#ffd60a";

      return `
        <div class="family-card card-glass">
          <div class="family-header">
            <h4>${f.name}</h4>
            <span class="status-indicator-pill ${f.status.toLowerCase().replace(/\s+/g, '-')}">${f.status}</span>
          </div>
          <div class="family-details">
            <p>📍 Location: <strong>${f.location}</strong></p>
            <p>🔋 Battery Level: <strong style="color: ${batColor}">${f.battery}%</strong></p>
            <p>🕒 Last Ping: <span class="time-sub">${f.lastUpdated}</span></p>
          </div>
          <div class="family-actions">
            <button class="btn btn-secondary btn-sm family-ping-btn" data-id="${f.id}">Ping Device</button>
            <button class="btn btn-primary btn-sm family-locate-btn" data-lat="${f.lat}" data-lng="${f.lng}">Locate Map</button>
          </div>
        </div>
      `;
    }).join("");

    // Hook listeners
    document.querySelectorAll(".family-ping-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        const member = currentFamilyNet.find(m => m.id === id);
        if (member) {
          btn.innerText = "Pinging...";
          btn.disabled = true;
          setTimeout(() => {
            member.battery = Math.max(member.battery - 1, 0);
            member.lastUpdated = "Just now";
            renderFamilyNet();
            alert(`Satellite ping response returned from ${member.name}. Signal established.`);
          }, 1200);
        }
      });
    });

    document.querySelectorAll(".family-locate-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const lat = parseFloat(btn.getAttribute("data-lat"));
        const lng = parseFloat(btn.getAttribute("data-lng"));
        emergencyMap.map.setView([lat, lng], 15);
        
        // Add a temporary ripple marker
        const ripple = L.circle([lat, lng], {
          radius: 120,
          color: "#30d158",
          fillColor: "#30d158",
          fillOpacity: 0.25
        }).addTo(emergencyMap.map);

        setTimeout(() => {
          emergencyMap.map.removeLayer(ripple);
        }, 3000);

        // Switch to Dashboard Tab to show map
        document.querySelector("[data-tab='dashboard']").click();
      });
    });
  }

  function renderVolunteerTasks() {
    const container = document.getElementById("volunteer-task-list");
    if (!container) return;

    container.innerHTML = currentVolunteerTasks.map(t => {
      let severityBadge = `<span class="badge badge-caution">Medium</span>`;
      if (t.severity === "critical") severityBadge = `<span class="badge badge-danger">Critical Priority</span>`;
      else if (t.severity === "high") severityBadge = `<span class="badge badge-orange">High Priority</span>`;

      let actionBtn = `<button class="btn btn-primary btn-sm claim-task-btn" data-id="${t.id}">Claim Dispatch</button>`;
      if (t.status === "claimed") {
        actionBtn = `<span style="color: #ffd60a; font-weight: bold;">Claimed by You</span>`;
      } else if (t.status === "completed") {
        actionBtn = `<span style="color: #30d158; font-weight: bold;">Completed ✓</span>`;
      }

      return `
        <div class="task-card card-glass">
          <div class="task-card-header">
            <h4>${t.title}</h4>
            ${severityBadge}
          </div>
          <div class="task-details">
            <p>📍 Target Destination: <strong>${t.location}</strong></p>
          </div>
          <div class="task-actions">
            ${actionBtn}
            ${t.status === "claimed" ? `<button class="btn btn-secondary btn-sm complete-task-btn" style="margin-left: 10px;" data-id="${t.id}">Complete</button>` : ""}
          </div>
        </div>
      `;
    }).join("");

    // Add event handlers
    document.querySelectorAll(".claim-task-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        const task = currentVolunteerTasks.find(t => t.id === id);
        if (task) {
          task.status = "claimed";
          renderVolunteerTasks();
          
          // Emit log to alert feed
          const feed = document.getElementById("alert-feed");
          if (feed) {
            feed.insertAdjacentHTML("afterbegin", `
              <div class="alert-feed-item severity-low">
                <div class="alert-time">Just Now</div>
                <div class="alert-text">Volunteer deployed for task: "${task.title}" to ${task.location}</div>
              </div>
            `);
          }
        }
      });
    });

    document.querySelectorAll(".complete-task-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        const task = currentVolunteerTasks.find(t => t.id === id);
        if (task) {
          task.status = "completed";
          renderVolunteerTasks();

          // Increment shelter supply if applicable
          if (task.title.includes("Insulin")) {
            const shelter = currentShelters.find(s => s.name.includes("Civic"));
            if (shelter) {
              shelter.supplies.meds = Math.min(shelter.supplies.meds + 30, 100);
              renderSheltersList();
            }
          } else if (task.title.includes("Blankets")) {
            const shelter = currentShelters.find(s => s.name.includes("Mission"));
            if (shelter) {
              shelter.supplies.blankets = Math.min(shelter.supplies.blankets + 50, 100);
              renderSheltersList();
            }
          }

          // Emit log
          const feed = document.getElementById("alert-feed");
          if (feed) {
            feed.insertAdjacentHTML("afterbegin", `
              <div class="alert-feed-item severity-low">
                <div class="alert-time">Just Now</div>
                <div class="alert-text">Task completed: "${task.title}". Shelter logs updated.</div>
              </div>
            `);
          }
        }
      });
    });
  }

  // --- 5. SOS Beacon System Trigger ---
  const sosBtn = document.getElementById("sos-trigger-btn");
  if (sosBtn) {
    sosBtn.addEventListener("click", () => {
      if (confirm("WARNING: You are triggering an SOS rescue beacon. This will broadcast coordinates to all monitoring rescue units. Proceed?")) {
        const coords = emergencyMap.triggerSOSBeacon("Citizen (You)");

        // Add distress message to Chatbot
        appendUserChat("SOS Distress Beacon Triggered!");
        setTimeout(() => {
          appendAgentChat(`⚠️ **SOS BEACON ACTIVE** ⚠️\n\nYour signal is broadcasting live at coordinates **${coords[0].toFixed(5)}, ${coords[1].toFixed(5)}**. First responders, drone-dispatch units, and search-and-rescue teams have been notified of your telemetry. Stay in a safe, structurally intact area.`);
        }, 800);

        // Emit log
        const feed = document.getElementById("alert-feed");
        if (feed) {
          feed.insertAdjacentHTML("afterbegin", `
            <div class="alert-feed-item severity-critical">
              <div class="alert-time">EMERGENCY</div>
              <div class="alert-text">User SOS beacon established at coordinates ${coords[0].toFixed(5)}, ${coords[1].toFixed(5)}</div>
            </div>
          `);
        }

        // Return to Dashboard View
        document.querySelector("[data-tab='dashboard']").click();
      }
    });
  }

  // --- 6. Citizen Hazard Report Submission ---
  const hazardForm = document.getElementById("hazard-report-form");
  if (hazardForm) {
    hazardForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const type = document.getElementById("hazard-type").value;
      const severity = document.getElementById("hazard-severity").value;
      const details = document.getElementById("hazard-details").value;

      if (!details) {
        alert("Please provide details for the hazard report.");
        return;
      }

      // Add to map
      const coords = emergencyMap.addCitizenReport(type, details, severity);

      // Create new volunteer task
      const newTask = {
        id: `vol_${Date.now()}`,
        title: `Clear Hazard: User Reported ${type}`,
        location: `${coords[0].toFixed(4)}, ${coords[1].toFixed(4)}`,
        lat: coords[0],
        lng: coords[1],
        severity: severity,
        status: "open",
        assignedTo: null
      };
      currentVolunteerTasks.unshift(newTask);
      renderVolunteerTasks();

      // Emit log
      const feed = document.getElementById("alert-feed");
      if (feed) {
        feed.insertAdjacentHTML("afterbegin", `
          <div class="alert-feed-item severity-${severity}">
            <div class="alert-time">Citizen Report</div>
            <div class="alert-text">NEW Hazard reported: ${type} (${details})</div>
          </div>
        `);
      }

      // Reset form & notify
      hazardForm.reset();
      alert("Hazard report received. Custom marker placed on dashboard map. Emergency networks updated.");

      // Switch to dashboard
      document.querySelector("[data-tab='dashboard']").click();
    });
  }

  // --- 7. Supply Calculator Checklist Builder ---
  const buildChecklistBtn = document.getElementById("build-checklist-btn");
  if (buildChecklistBtn) {
    buildChecklistBtn.addEventListener("click", () => {
      const familySize = parseInt(document.getElementById("supply-family-size").value) || 1;
      const customDisaster = document.getElementById("supply-disaster-type").value;

      const waterGals = familySize * 3; // 3 gallons per person for 3 days
      const foodKcals = familySize * 3 * 2000; // calories

      let scenarioSpecial = "";
      if (customDisaster === "flood") {
        scenarioSpecial = "• Heavy plastic sheeting & duct tape\n• Water purification tablets\n• Rubber boots & rain gear";
      } else if (customDisaster === "earthquake") {
        scenarioSpecial = "• Sturdy work gloves & dust masks\n• Emergency wrench to shut off gas valves\n• Solid shoes near bed";
      } else if (customDisaster === "cyclone") {
        scenarioSpecial = "• Plywood board nails or window shutters\n• Waterproof radio & power banks\n• Sandbags for entrance";
      } else {
        scenarioSpecial = "• Standard disaster survival guide booklet";
      }

      const checklistHtml = `
        <div class="checklist-output card-glass" style="margin-top: 15px; padding: 15px;">
          <h4 style="color: #ffd60a; margin-bottom: 10px;">📋 Checklist for ${familySize} Person(s) during ${customDisaster.toUpperCase()}</h4>
          <ul style="list-style: none; padding-left: 0; line-height: 1.8;">
            <li><input type="checkbox"> 💧 <strong>Water:</strong> ${waterGals} Gallons (1 gal/person/day for drinking & sanitation)</li>
            <li><input type="checkbox"> 🥫 <strong>Non-perishable Food:</strong> ~${foodKcals.toLocaleString()} Calories total</li>
            <li><input type="checkbox"> 💊 <strong>Medical:</strong> Family First-Aid kit & prescription medications</li>
            <li><input type="checkbox"> 🔦 <strong>Flashlight & Extra Batteries</strong></li>
            <li><input type="checkbox"> 📻 <strong>Battery/Crank Powered Weather Radio</strong></li>
            <li><input type="checkbox"> 🔌 <strong>Fully Charged Power Bank</strong> for cell phones</li>
            ${scenarioSpecial.split("\n").map(line => `<li><input type="checkbox"> ${line.replace("•", "")}</li>`).join("")}
          </ul>
        </div>
      `;

      const container = document.getElementById("checklist-output-container");
      if (container) container.innerHTML = checklistHtml;
    });
  }

  // Aid Dispatch Request Form
  const aidForm = document.getElementById("aid-request-form");
  const aidProgressContainer = document.getElementById("aid-progress-container");
  if (aidForm && aidProgressContainer) {
    aidForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const items = document.getElementById("aid-items").value;
      if (!items) {
        alert("Please describe requested items.");
        return;
      }

      aidForm.reset();
      aidProgressContainer.style.display = "block";
      
      const progressBar = aidProgressContainer.querySelector(".progress-bar-fill");
      const statusText = document.getElementById("aid-status-text");

      // Animate simulated aid dispatch
      let progress = 0;
      statusText.innerText = "🤖 System: Matching supply dispatch drone...";
      progressBar.style.width = "0%";

      const interval = setInterval(() => {
        progress += 10;
        progressBar.style.width = `${progress}%`;

        if (progress === 30) {
          statusText.innerText = "🚁 Drone Drone-412 Dispatched from HQ Depot";
        } else if (progress === 60) {
          statusText.innerText = "🛰️ Navigating: Bypassing Hazard Boundaries";
        } else if (progress === 90) {
          statusText.innerText = "📍 Drone in proximity, dropping container...";
        } else if (progress === 100) {
          clearInterval(interval);
          statusText.innerText = "✓ Supplies Delivered Successfully via Air-Drop";
          
          // Emit log
          const feed = document.getElementById("alert-feed");
          if (feed) {
            feed.insertAdjacentHTML("afterbegin", `
              <div class="alert-feed-item severity-low">
                <div class="alert-time">Aid Drop</div>
                <div class="alert-text">Autonomous air drop completed for request: "${items}"</div>
              </div>
            `);
          }
        }
      }, 800);
    });
  }

  // --- 8. Conversational Chatbot Widget Controller ---
  const chatForm = document.getElementById("agent-chat-form");
  const chatInput = document.getElementById("agent-chat-input");
  const chatMessages = document.getElementById("agent-chat-messages");

  function appendUserChat(text) {
    const msg = document.createElement("div");
    msg.className = "chat-message user";
    msg.innerHTML = `
      <div class="message-bubble">${text}</div>
      <div class="sender-label">You</div>
    `;
    chatMessages.appendChild(msg);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function appendAgentChat(text) {
    // Generate Unique ID to track Voice speak button for this specific response
    const responseId = `agent_resp_${Date.now()}`;

    // Convert markdown subpoints to html paragraphs
    let formattedText = text
      .replace(/\n\n/g, "<br><br>")
      .replace(/\n/g, "<br>")
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>");

    const msg = document.createElement("div");
    msg.className = "chat-message agent";
    msg.innerHTML = `
      <div class="message-bubble">
        ${formattedText}
        <button class="chat-tts-btn" id="${responseId}" title="Listen to instructions">
          <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2.5" fill="none">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
          </svg>
        </button>
      </div>
      <div class="sender-label">LifeBridge Agent</div>
    `;

    chatMessages.appendChild(msg);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    // Attach speech toggle event to button
    const ttsBtn = document.getElementById(responseId);
    if (ttsBtn) {
      ttsBtn.addEventListener("click", () => {
        if (agent.isSpeaking) {
          agent.stopSpeaking();
          ttsBtn.classList.remove("speaking");
        } else {
          ttsBtn.classList.add("speaking");
          agent.speak(
            text,
            null,
            () => ttsBtn.classList.remove("speaking"),
            (err) => {
              console.error(err);
              ttsBtn.classList.remove("speaking");
            }
          );
        }
      });
    }
  }

  if (chatForm && chatInput) {
    chatForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = chatInput.value.trim();
      if (!text) return;

      appendUserChat(text);
      chatInput.value = "";

      // Add a simulated small typing delay
      setTimeout(() => {
        const response = agent.generateResponse(
          text,
          currentScenario,
          currentRoads,
          currentShelters,
          currentFamilyNet,
          currentVolunteerTasks
        );
        appendAgentChat(response);
      }, 500);
    });
  }

  // --- 9. First Aid Quick Cards Event Hooks ---
  const playbookTriggers = document.querySelectorAll(".playbook-trigger-btn");
  const playbookDisplay = document.getElementById("active-playbook-display");

  playbookTriggers.forEach(btn => {
    btn.addEventListener("click", () => {
      const type = btn.getAttribute("data-playbook");
      const book = FIRST_AID_PLAYBOOK[type];

      if (!book) return;

      // Update Active Styling
      playbookTriggers.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");

      const responseId = `playbook_tts_${Date.now()}`;

      let stepsHtml = book.steps.map((s, i) => `<li><strong>${i + 1}.</strong> ${s}</li>`).join("");

      playbookDisplay.innerHTML = `
        <div class="playbook-view card-glass" style="padding: 20px; position: relative;">
          <button class="chat-tts-btn playbook-tts" id="${responseId}" title="Read Aloud" style="position: absolute; top: 15px; right: 15px;">
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2.5" fill="none">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
            </svg>
          </button>
          <span class="badge badge-orange" style="margin-bottom: 8px;">${book.category}</span>
          <h3 style="color: #ffffff; margin-bottom: 15px;">${book.title}</h3>
          <ol class="playbook-steps-list" style="list-style: none; padding-left: 0; line-height: 1.8;">
            ${stepsHtml}
          </ol>
          <p style="font-size: 11px; color: #8e8e93; margin-top: 15px; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 10px;">
            *Disclaimer: Emergency procedures for reference only. Call emergency services immediately.*
          </p>
        </div>
      `;

      // Voice hook
      const ttsBtn = document.getElementById(responseId);
      if (ttsBtn) {
        ttsBtn.addEventListener("click", () => {
          const speakText = `${book.title}. ${book.steps.join(". ")}`;
          if (agent.isSpeaking) {
            agent.stopSpeaking();
            ttsBtn.classList.remove("speaking");
          } else {
            ttsBtn.classList.add("speaking");
            agent.speak(
              speakText,
              null,
              () => ttsBtn.classList.remove("speaking"),
              (err) => {
                console.error(err);
                ttsBtn.classList.remove("speaking");
              }
            );
          }
        });
      }
    });
  });

  // --- 10. Satellite Link Status Toggle ---
  const satToggler = document.getElementById("satellite-toggle");
  const satLabel = document.getElementById("satellite-status-label");
  const connectionIndicator = document.getElementById("connection-indicator");

  if (satToggler && satLabel && connectionIndicator) {
    satToggler.addEventListener("change", () => {
      satelliteOnline = satToggler.checked;

      if (satelliteOnline) {
        satLabel.innerText = "Satellite: LINK ONLINE";
        satLabel.style.color = "#30d158";
        connectionIndicator.innerText = "📡 SATELLITE DISPATCH";
        connectionIndicator.style.backgroundColor = "rgba(48, 209, 88, 0.15)";
        connectionIndicator.style.color = "#30d158";
      } else {
        satLabel.innerText = "Satellite: DISCONNECTED (Offline Cache)";
        satLabel.style.color = "#ff453a";
        connectionIndicator.innerText = "📴 LOCAL PLAYBOOK CACHE";
        connectionIndicator.style.backgroundColor = "rgba(255, 69, 58, 0.15)";
        connectionIndicator.style.color = "#ff453a";
        
        alert("Warning: Satellite signal lost. The application has automatically toggled to Offline Mode, drawing local guides, map caching, and emergency playbooks from service worker memory.");
      }
    });
  }

  // Render Initial lists & default simulation
  renderSheltersList();
  renderRoadsList();
  renderFamilyNet();
  renderVolunteerTasks();
  triggerScenario("none");
});
