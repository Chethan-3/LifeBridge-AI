// LifeBridge AI - Disaster Database & Scenarios (Indian / Mumbai Version)

const BASE_COORDS = [19.0760, 72.8777]; // Mumbai Center

const SHELTERS_DATA = [
  {
    id: "shelter_1",
    name: "Bandra Reclamation Safe Haven",
    lat: 19.0522,
    lng: 72.8258,
    capacity: 800,
    occupied: 350,
    status: "active", // active, caution, full
    amenities: ["BMC Medical Staff", "NDRF Relief Depot", "Solar Generators", "Warm Khichdi Meals"],
    supplies: { water: 90, food: 85, meds: 80, blankets: 95 }
  },
  {
    id: "shelter_2",
    name: "Dharavi Sports Complex Relief Hub",
    lat: 19.0380,
    lng: 72.8538,
    capacity: 1500,
    occupied: 1420,
    status: "caution",
    amenities: ["Emergency ICU Beds", "Auxiliary Water Tanks", "Satellite Communication", "Child Play Area"],
    supplies: { water: 55, food: 50, meds: 35, blankets: 45 }
  },
  {
    id: "shelter_3",
    name: "Andheri Sports Complex Center",
    lat: 19.1292,
    lng: 72.8268,
    capacity: 600,
    occupied: 600,
    status: "full",
    amenities: ["BMC Disaster Response Team", "Veterinary First Aid", "Community Kitchen"],
    supplies: { water: 20, food: 15, meds: 20, blankets: 10 }
  },
  {
    id: "shelter_4",
    name: "Ghatkopar East Emergency Depot",
    lat: 19.0858,
    lng: 72.9082,
    capacity: 700,
    occupied: 180,
    status: "active",
    amenities: ["Oxygen Concentrators", "Blanket Distribution Center", "Water Filtration Unit"],
    supplies: { water: 98, food: 95, meds: 90, blankets: 100 }
  }
];

const ROADS_DATA = [
  {
    id: "road_1",
    name: "Bandra-Worli Sea Link",
    status: "safe", // safe, flooded, blocked, caution
    coords: [
      [19.0435, 72.8150],
      [19.0300, 72.8120],
      [19.0150, 72.8150],
      [19.0020, 72.8170]
    ]
  },
  {
    id: "road_2",
    name: "Western Express Highway (WEH)",
    status: "safe",
    coords: [
      [19.0522, 72.8258],
      [19.0730, 72.8450],
      [19.0960, 72.8520],
      [19.1190, 72.8490],
      [19.1450, 72.8560]
    ]
  },
  {
    id: "road_3",
    name: "LBS Marg Corridor (Kurla-Sion)",
    status: "safe",
    coords: [
      [19.0858, 72.9082],
      [19.0750, 72.8900],
      [19.0620, 72.8750],
      [19.0480, 72.8630]
    ]
  },
  {
    id: "road_4",
    name: "Eastern Express Highway (EEH)",
    status: "safe",
    coords: [
      [19.0380, 72.8538],
      [19.0620, 72.8800],
      [19.0980, 72.9200],
      [19.1350, 72.9400]
    ]
  },
  {
    id: "road_5",
    name: "Sion-Panvel Expressway",
    status: "safe",
    coords: [
      [19.0380, 72.8538],
      [19.0450, 72.8800],
      [19.0550, 72.9200],
      [19.0650, 72.9600]
    ]
  }
];

const FAMILY_NET_DATA = [
  {
    id: "fam_1",
    name: "Priya (Sister)",
    status: "Safe", // Safe, In Shelter, Active Help Request
    location: "Bandra Reclamation Safe Haven",
    lat: 19.0515,
    lng: 72.8250,
    battery: 89,
    lastUpdated: "4 minutes ago"
  },
  {
    id: "fam_2",
    name: "Rajesh (Father)",
    status: "In Shelter",
    location: "Ghatkopar East Emergency Depot",
    lat: 19.0852,
    lng: 72.9078,
    battery: 65,
    lastUpdated: "15 minutes ago"
  },
  {
    id: "fam_3",
    name: "Aarav (Brother)",
    status: "Safe",
    location: "Dharavi Sports Complex Relief Hub",
    lat: 19.0375,
    lng: 72.8530,
    battery: 18,
    lastUpdated: "Just now"
  }
];

const VOLUNTEER_TASKS_DATA = [
  {
    id: "task_1",
    title: "Deliver Critical Insulin Stock",
    location: "Dharavi Sports Complex Relief Hub",
    lat: 19.0380,
    lng: 72.8538,
    severity: "critical", // critical, high, medium
    status: "open", // open, claimed, completed
    assignedTo: null
  },
  {
    id: "task_2",
    title: "Clear Waterlogged Debris & Branches",
    location: "WEH Expressway Santacruz Link",
    lat: 19.0960,
    lng: 72.8520,
    severity: "medium",
    status: "open",
    assignedTo: null
  },
  {
    id: "task_3",
    title: "Distribute Warm Blankets & Tarpaulins",
    location: "Andheri Sports Complex Center",
    lat: 19.1292,
    lng: 72.8268,
    severity: "high",
    status: "open",
    assignedTo: null
  },
  {
    id: "task_4",
    title: "Setup Auxiliary Satellite Dish",
    location: "Ghatkopar East Emergency Depot",
    lat: 19.0858,
    lng: 72.9082,
    severity: "high",
    status: "open",
    assignedTo: null
  }
];

const FIRST_AID_PLAYBOOK = {
  cpr: {
    title: "CPR (Cardiopulmonary Resuscitation)",
    category: "Life-Threatening",
    steps: [
      "Ensure the scene is safe for you and the victim.",
      "Check responsiveness: Tap their shoulder and shout, 'Are you okay?'.",
      "Call Indian National Helpline 112 (or Ambulance 108) immediately.",
      "Check breathing: If not breathing or only gasping, start CPR immediately.",
      "Compressions: Push hard and fast in the center of the chest (100–120 compressions per minute, 2 inches deep).",
      "Give breaths: After 30 compressions, tilt the head back, pinch the nose, and give 2 rescue breaths (if trained). Repeat cycle (30:2)."
    ]
  },
  bleeding: {
    title: "Severe Bleeding Control",
    category: "Trauma",
    steps: [
      "Put on protective gloves if available; ensure the wound area is clear of visible debris.",
      "Apply direct pressure using a sterile bandage or clean cloth directly on the wound.",
      "Maintain firm pressure without releasing to check the wound. Keep pressing.",
      "Elevate the injured limb above the level of the heart if possible.",
      "If bleeding doesn't stop, apply a tourniquet high and tight on the limb (above the joint) and note the application time.",
      "Keep the patient warm and lying down to prevent shock."
    ]
  },
  earthquake: {
    title: "Earthquake Survival Guide",
    category: "Natural Disaster",
    steps: [
      "DROP down onto your hands and knees. This protects you from being knocked down.",
      "COVER your head and neck under a sturdy table or desk. If no shelter is nearby, crawl next to an interior wall.",
      "HOLD ON to your shelter until the shaking stops. Be prepared to move with it if it shifts.",
      "If indoors, stay inside. Avoid elevators, windows, and balcony structures.",
      "If outdoors, move to an open area away from buildings, streetlights, and overhead high-tension electric cables.",
      "If in a vehicle, pull over to a safe area, avoiding flyovers, bridges, and power lines."
    ]
  },
  flood: {
    title: "Monsoon & Urban Flood Safety",
    category: "Natural Disaster",
    steps: [
      "Move to higher ground or upper floors immediately. Do not walk or wade through flooded lanes.",
      "Avoid walking or driving through flood waters. Just 6 inches of moving water can knock you down; 2 feet can sweep a car away.",
      "Beware of open manholes, storm drains, and submerged electric poles/wires.",
      "Keep phone battery conserved. Turn off main power switches inside the house if water enters.",
      "Do not consume tap water; boil drinking water or use water purification tablets.",
      "Monitor BMC Disaster Control (1916), NDMA updates, or LifeBridge AI alerts for evacuation paths."
    ]
  },
  burns: {
    title: "Thermal Burns Treatment",
    category: "Trauma",
    steps: [
      "Immediately stop the burning process: Put out flames, remove hot or smoldering materials.",
      "Cool the burn: Run cool (not cold) tap water over the burn for 10 to 20 minutes. Do not use ice.",
      "Remove tight items: Gently remove rings, bangles, or shoes before the burned area swells.",
      "Do not break blisters: Blisters protect the wound from infection.",
      "Apply loose cover: Dress with a clean, dry, non-adhesive bandage.",
      "Seek emergency medical help if the burn is large, on the face, hands, feet, groin, or looks charred."
    ]
  }
};

const DISASTER_SCENARIOS = {
  none: {
    name: "Normal Operations",
    statusText: "Operational",
    severity: "low",
    alertFeed: [
      "All regional shelters reporting operational status.",
      "IMD reports dry weather. Local satellite emergency systems operating in standby mode.",
      "Road network status is fully normal. Western Express Highway running clear."
    ],
    telemetry: {
      seismic: [0.1, 0.2, 0.1, 0.1, 0.2, 0.1, 0.2, 0.1],
      wind: [10, 12, 14, 11, 13, 10, 12, 14],
      waterLevel: [0.8, 0.8, 0.9, 0.8, 0.9, 0.8, 0.9, 0.9],
      powerGrid: 100
    },
    mapHazards: [], // polygons, circles
    roadStatusOverrides: {},
    shelterCapacityOverrides: {}
  },
  flood: {
    name: "Mumbai Monsoon Waterlogging",
    statusText: "BMC Red Alert: Inundation",
    severity: "critical",
    alertFeed: [
      "CRITICAL: Extreme rainfall (over 200mm) causes heavy waterlogging in Kurla, Sion, and Hindmata.",
      "WARNING: LBS Marg Corridor is currently submerged under 3 feet of water. Avoid transit.",
      "SHELTER ALERT: Andheri Sports Center Shelter is now FULL. Diverting citizens to Bandra Reclamation.",
      "TRAIN ALERT: Local train services suspended on Central & Harbour lines due to flooded tracks."
    ],
    telemetry: {
      seismic: [0.1, 0.2, 0.1, 0.2, 0.1, 0.2, 0.1, 0.1],
      wind: [15, 20, 22, 28, 30, 32, 34, 35],
      waterLevel: [0.9, 1.5, 2.3, 3.0, 3.8, 4.5, 4.9, 5.2], // rising water level
      powerGrid: 72
    },
    mapHazards: [
      {
        type: "polygon",
        color: "#0a84ff",
        fillColor: "#0a84ff",
        fillOpacity: 0.3,
        coords: [
          [19.0858, 72.9082],
          [19.0620, 72.8750],
          [19.0480, 72.8630],
          [19.0380, 72.8538],
          [19.0550, 72.8800]
        ],
        popup: "CRITICAL WATERLOGGING ZONE: Kurla-Sion Inundation. High risk of electrical hazards and open manholes."
      }
    ],
    roadStatusOverrides: {
      "road_3": "flooded" // LBS Marg
    },
    shelterCapacityOverrides: {
      "shelter_3": { occupied: 600, status: "full" }
    }
  },
  earthquake: {
    name: "Magnitude 6.8 Koyna-Tehri Seismic Ripple",
    statusText: "Emergency Level 1",
    severity: "critical",
    alertFeed: [
      "CRITICAL: Strong tremors felt across Mumbai. Epicenter traced to Koyna fault zone.",
      "ROAD BLOCKAGE: Western Express Highway (WEH) closed near Santacruz due to flyover cracks.",
      "SHELTER CAUTION: Dharavi Sports Complex Shelter at 94% capacity. Power grid failure, generator active.",
      "HAZARD: Short circuit fire reported near Dharavi Sector 3."
    ],
    telemetry: {
      seismic: [0.3, 1.5, 6.8, 5.1, 3.8, 2.9, 2.1, 1.5], // large peak
      wind: [6, 8, 7, 9, 6, 8, 7, 6],
      waterLevel: [0.8, 0.8, 1.1, 0.9, 0.8, 0.8, 0.8, 0.8],
      powerGrid: 45
    },
    mapHazards: [
      {
        type: "circle",
        color: "#ff9500",
        fillColor: "#ff9500",
        fillOpacity: 0.35,
        center: [19.0380, 72.8538],
        radius: 800,
        popup: "HAZARD: Short-circuit Fire & Gas Leak Risk. Evacuate structure coordinates."
      },
      {
        type: "circle",
        color: "#ff3b30",
        fillColor: "#ff3b30",
        fillOpacity: 0.4,
        center: [19.0760, 72.8777],
        radius: 500,
        popup: "SEISMIC EPICENTER: Extreme tremor displacement. Evacuate vulnerable masonry buildings."
      }
    ],
    roadStatusOverrides: {
      "road_2": "blocked", // WEH
      "road_3": "caution"  // LBS Marg
    },
    shelterCapacityOverrides: {
      "shelter_2": { occupied: 1450, status: "caution" }
    }
  },
  cyclone: {
    name: "Arabian Sea Cyclone 'Tauktae'",
    statusText: "IMD Severe Cyclone Warning",
    severity: "high",
    alertFeed: [
      "WEATHER ALERT: Severe cyclonic storm off the Mumbai coastline. Wind speeds exceeding 120km/h.",
      "SHELTER UPDATE: Bandra Reclamation Safe Haven receiving citizens evacuated from coastal Koliwadas.",
      "ROAD CLOSED: Bandra-Worli Sea Link closed for all traffic due to heavy sea waves & strong wind gusts.",
      "POWER ALERT: Power grid turned off in coastal zones to prevent electrocution risks."
    ],
    telemetry: {
      seismic: [0.1, 0.1, 0.2, 0.1, 0.2, 0.1, 0.1, 0.2],
      wind: [40, 58, 75, 90, 108, 118, 122, 115], // high wind
      waterLevel: [0.8, 1.1, 1.5, 2.0, 2.5, 2.8, 3.1, 3.3],
      powerGrid: 50
    },
    mapHazards: [
      {
        type: "circle",
        color: "#007aff",
        fillColor: "#007aff",
        fillOpacity: 0.25,
        center: [19.0522, 72.8258],
        radius: 1800,
        popup: "HIGH RISK ZONE: Coastal Storm Surge and High Wind Impact area. Stay indoors."
      }
    ],
    roadStatusOverrides: {
      "road_1": "blocked", // Sea Link
      "road_2": "caution"  // WEH
    },
    shelterCapacityOverrides: {
      "shelter_1": { occupied: 720, status: "caution" }
    }
  },
  accident: {
    name: "Chembur Refinery Industrial Gas Leak",
    statusText: "Hazmat Emergency",
    severity: "high",
    alertFeed: [
      "HAZMAT NOTICE: Toxic chemical vapor leak reported at Mahul Refinery, Chembur.",
      "ROAD BLOCKAGE: Eastern Express Highway (EEH) closed near Chembur bypass.",
      "SHELTER CLOSE: Dharavi Sports Complex shelter closed to incoming citizens to seal ventilation systems.",
      "HEALTH: Citizens in Chembur/Sion advised to seal doors, windows, and turn off air conditioners."
    ],
    telemetry: {
      seismic: [0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1],
      wind: [12, 14, 15, 16, 15, 14, 13, 14],
      waterLevel: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
      powerGrid: 95
    },
    mapHazards: [
      {
        type: "polygon",
        color: "#af52de", // purple for Hazmat
        fillColor: "#af52de",
        fillOpacity: 0.35,
        coords: [
          [19.0380, 72.8538],
          [19.0450, 72.8800],
          [19.0550, 72.9200],
          [19.0620, 72.8800]
        ],
        popup: "CRITICAL HAZMAT: Toxic Gas Plume drifting West. Stay indoors and seal all ventilation."
      }
    ],
    roadStatusOverrides: {
      "road_4": "blocked" // EEH
    },
    shelterCapacityOverrides: {
      "shelter_2": { occupied: 1500, status: "full" } // closed, marked full
    }
  }
};
