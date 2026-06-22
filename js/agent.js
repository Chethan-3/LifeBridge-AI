// LifeBridge AI - Emergency Assistant Conversational Agent Logic

class EmergencyAgent {
  constructor() {
    this.speechSynthesis = window.speechSynthesis;
    this.currentUtterance = null;
    this.isSpeaking = false;
  }

  // Voice synthesis: Speak aloud to user
  speak(text, onBoundary, onEnd, onError) {
    if (!this.speechSynthesis) {
      if (onError) onError("Text-to-speech is not supported on this browser.");
      return;
    }

    this.stopSpeaking();

    // Clean markdown characters before speaking
    const cleanedText = text
      .replace(/[\#\*\_`\-]/g, " ")
      .replace(/\[([^\]]+)\]\([^\)]+\)/g, "$1") // clean markdown links
      .replace(/\s+/g, " ")
      .trim();

    this.currentUtterance = new SpeechSynthesisUtterance(cleanedText);
    this.currentUtterance.rate = 1.0;
    this.currentUtterance.pitch = 1.0;

    this.currentUtterance.onend = () => {
      this.isSpeaking = false;
      if (onEnd) onEnd();
    };

    this.currentUtterance.onerror = (e) => {
      this.isSpeaking = false;
      if (onError) onError(e);
    };

    this.isSpeaking = true;
    this.speechSynthesis.speak(this.currentUtterance);
  }

  stopSpeaking() {
    if (this.speechSynthesis && this.speechSynthesis.speaking) {
      this.speechSynthesis.cancel();
    }
    this.isSpeaking = false;
  }

  // NLP Parser and Scenario Context Analyzer
  generateResponse(messageText, activeScenarioKey, currentRoads, currentShelters, familyNet, volunteerTasks) {
    const query = messageText.toLowerCase().trim();

    // 1. HELP / SOS
    if (query.includes("sos") || query.includes("emergency") || query.includes("stuck") || query.includes("save me") || query.includes("rescue")) {
      return `⚠️ **IMMEDIATE ACTION PROTOCOL ACTIVATED** ⚠️

I have registered your distress indicator. If you are in immediate life-threatening danger:
1. **Click the RED "SOS Emergency Beacon"** in the top navigation bar immediately. This broadcasts your exact GPS coordinates to active rescuers.
2. If safe to do so, move to the upper floors of your building (for floods) or to an open space (for earthquakes).
3. If you require urgent medical intervention, tell me: **"medical help [describe condition]"** so I can highlight your signal for paramedic dispatch.`;
    }

    // 2. FIRST AID GUIDES (CPR, Bleeding, Burns)
    if (query.includes("cpr") || query.includes("cardiopulmonary")) {
      return this.formatPlaybook(FIRST_AID_PLAYBOOK.cpr);
    }
    if (query.includes("bleed") || query.includes("wound") || query.includes("hemorrhage") || query.includes("blood")) {
      return this.formatPlaybook(FIRST_AID_PLAYBOOK.bleeding);
    }
    if (query.includes("burn") || query.includes("fire burn") || query.includes("scald")) {
      return this.formatPlaybook(FIRST_AID_PLAYBOOK.burns);
    }
    if (query.includes("earthquake") || query.includes("shake") || query.includes("seismic")) {
      return this.formatPlaybook(FIRST_AID_PLAYBOOK.earthquake);
    }
    if (query.includes("flood") || query.includes("water rising") || query.includes("drown")) {
      return this.formatPlaybook(FIRST_AID_PLAYBOOK.flood);
    }
    if (query.includes("first aid") || query.includes("playbook") || query.includes("medical treat")) {
      return `🩺 **LifeBridge AI First Aid Index**
Please type one of the following terms for a step-by-step guidance card:
- **cpr**: Cardiopulmonary Resuscitation
- **bleeding**: Controlling severe wounds
- **burns**: Thermal and heat burn treatment
- **earthquake**: Structural safety protocols
- **flood**: Evacuation and high-water safety

*Note: All guides can be read aloud using the voice speaker button next to the agent replies.*`;
    }

    // 3. SHELTER STATUS SEARCH
    if (query.includes("shelter") || query.includes("refuge") || query.includes("safe place")) {
      let response = `🏥 **Active Emergency Shelter Status (${DISASTER_SCENARIOS[activeScenarioKey].name})**\n\n`;
      let foundShelter = false;

      currentShelters.forEach(s => {
        // If query specifies a name (e.g., "civic" or "presidio")
        if (query.includes(s.name.toLowerCase().split(" ")[0])) {
          foundShelter = s;
        }
      });

      if (foundShelter) {
        return this.formatSingleShelter(foundShelter);
      }

      // Default: List all shelters
      currentShelters.forEach(s => {
        const capacityPct = Math.round((s.occupied / s.capacity) * 100);
        let statusEmoji = "🟢 [Open]";
        if (s.status === "caution") statusEmoji = "🟡 [Caution - Near Capacity]";
        if (s.status === "full") statusEmoji = "🔴 [FULL - Diverting Traffic]";

        response += `🏠 **${s.name}**\n`;
        response += `  • **Status:** ${statusEmoji}\n`;
        response += `  • **Occupancy:** ${s.occupied} / ${s.capacity} (${capacityPct}%)\n`;
        response += `  • **Key Stock:** Water: ${s.supplies.water}%, Food: ${s.supplies.food}%, Medical: ${s.supplies.meds}%\n`;
        response += `  • **Amenities:** ${s.amenities.join(", ")}\n\n`;
      });

      response += `*Need directions? Look for the highlighted green/yellow icons on the interactive Map.*`;
      return response;
    }

    // 4. ROAD / PATH SAFETY SEARCH
    if (query.includes("road") || query.includes("route") || query.includes("bridge") || query.includes("freeway") || query.includes("highway") || query.includes("path")) {
      let response = `🚧 **Roadway and Transit Corridor Status**\n\n`;
      let foundRoad = false;

      currentRoads.forEach(r => {
        const nameWords = r.name.toLowerCase();
        // search keywords
        if (query.includes("sea link") && nameWords.includes("sea link")) foundRoad = r;
        else if (query.includes("weh") && nameWords.includes("weh")) foundRoad = r;
        else if (query.includes("western") && nameWords.includes("western")) foundRoad = r;
        else if (query.includes("lbs") && nameWords.includes("lbs")) foundRoad = r;
        else if (query.includes("eeh") && nameWords.includes("eeh")) foundRoad = r;
        else if (query.includes("eastern") && nameWords.includes("eastern")) foundRoad = r;
        else if (query.includes("panvel") && nameWords.includes("panvel")) foundRoad = r;
      });

      if (foundRoad) {
        return this.formatSingleRoad(foundRoad);
      }

      // Default: List all roads
      currentRoads.forEach(r => {
        let roadStatus = "🟢 Safe to Travel";
        if (r.status === "flooded") roadStatus = "🔵 Flooded - Do Not Attempt";
        if (r.status === "blocked") roadStatus = "🔴 Blocked - Roads Fractured/Obstructed";
        if (r.status === "caution") roadStatus = "🟡 Caution - Hazards Reported";

        response += `🛣️ **${r.name}**\n`;
        response += `  • Status: **${roadStatus}**\n\n`;
      });

      return response;
    }

    // 5. FAMILY STATUS
    if (query.includes("family") || query.includes("sister") || query.includes("priya") || query.includes("father") || query.includes("rajesh") || query.includes("brother") || query.includes("aarav")) {
      let response = `👪 **Family Safety Net Status Checker**\n\n`;
      let relativeFound = false;

      familyNet.forEach(f => {
        if (query.includes(f.name.toLowerCase().split(" ")[0])) {
          relativeFound = f;
        }
      });

      if (relativeFound) {
        return `👤 **Family Check-In: ${relativeFound.name}**
• **Status:** ${relativeFound.status === "Safe" || relativeFound.status === "In Shelter" ? "🟢 " : "🔴 "}${relativeFound.status}
• **Last Known Location:** ${relativeFound.location}
• **Phone Battery:** ${relativeFound.battery}%
• **Last Signal Beacon:** ${relativeFound.lastUpdated}`;
      }

      familyNet.forEach(f => {
        response += `• **${f.name}**: ${f.status === "Safe" || f.status === "In Shelter" ? "🟢" : "🔴"} ${f.status} (${f.location}) — Battery: ${f.battery}% (${f.lastUpdated})\n`;
      });
      response += `\n*You can coordinate check-ins or ping their devices from the Citizen Hub tab.*`;
      return response;
    }

    // 6. SUPPLY / VOLUNTEER
    if (query.includes("volunteer") || query.includes("volunteer task") || query.includes("help out")) {
      let response = `🤝 **Active Citizen Volunteer Dispatch Queue**\n\n`;
      let openTasks = volunteerTasks.filter(t => t.status === "open");

      if (openTasks.length === 0) {
        return `🤝 Thank you for offering! All active tasks are currently claimed or completed. We will alert you if any new hazard clearances or supply dispatch operations arise.`;
      }

      response += `We have identified ${openTasks.length} open community dispatch tasks:\n\n`;
      openTasks.forEach(t => {
        let sevIcon = "🟡";
        if (t.severity === "critical") sevIcon = "🔴 [Critical]";
        if (t.severity === "high") sevIcon = "🟠 [High]";

        response += `${sevIcon} **${t.title}**\n`;
        response += `  • Location: ${t.location}\n`;
        response += `  • Task Reference: Claim this via the "Volunteer Response Console" in the **Aid & Volunteer** tab.\n\n`;
      });
      return response;
    }

    // 7. SCENARIO QUESTIONS OR SPECIFICS
    if (activeScenarioKey !== "none") {
      const scenario = DISASTER_SCENARIOS[activeScenarioKey];
      if (query.includes("what happened") || query.includes("status") || query.includes("scenario") || query.includes("alert")) {
        return `🚨 **Operational Assessment: ${scenario.name}**

Current Alert Status: **${scenario.statusText.toUpperCase()}**
Severity Level: **${scenario.severity.toUpperCase()}**

**Latest Emergency Feeds:**
${scenario.alertFeed.map(alert => `• ${alert}`).join("\n")}

You can view active damage zones highlighted on the main map. Please check the **Shelters & Roads** tab for evacuation route availability.`;
      }
    }

    // 8. FALLBACK CHAT
    return `👋 **Hello, I am your LifeBridge AI Emergency Assistant (Mumbai Operations).**

I am here to guide you during crisis scenarios. I can answer inquiries regarding:
1. **Emergency Shelters**: Ask "Where are the shelters?" or "Bandra shelter status"
2. **Road Safety**: Ask "Which roads are safe?" or "is WEH safe?"
3. **First Aid Instructions**: Ask "How to treat bleeding?" or "CPR guide"
4. **Family Checkins**: Ask "Is my family safe?"
5. **Volunteer Work**: Ask "How can I volunteer?"

Please let me know how I can assist you right now.`;
  }

  // Format first aid playbook into clean markdown
  formatPlaybook(playbook) {
    let response = `🩺 **First Aid Playbook: ${playbook.title}**
Category: *${playbook.category}*

`;
    playbook.steps.forEach((step, idx) => {
      response += `${idx + 1}. ${step}\n`;
    });
    response += `\n⚠️ *Disclaimer: These guidelines are for emergency support when professionals are delayed. Seek professional medical aid immediately.*`;
    return response;
  }

  // Format single shelter details
  formatSingleShelter(shelter) {
    const capPct = Math.round((shelter.occupied / shelter.capacity) * 100);
    let statusEmoji = "🟢 [Open]";
    if (shelter.status === "caution") statusEmoji = "🟡 [Caution - Near Capacity]";
    if (shelter.status === "full") statusEmoji = "🔴 [FULL - Diverting Traffic]";

    return `🏠 **Shelter Details: ${shelter.name}**
• **Current Status:** ${statusEmoji}
• **Capacity:** ${shelter.occupied} / ${shelter.capacity} beds (${capPct}% filled)
• **Key Supplies:**
  - Water Reserve: ${shelter.supplies.water}%
  - Food Supplies: ${shelter.supplies.food}%
  - Medical Stock: ${shelter.supplies.meds}%
  - Thermal Blankets: ${shelter.supplies.blankets}%
• **Available Amenities:** ${shelter.amenities.join(", ")}

*Rescuers are actively delivering resources to this location. You can view its live coordinate position on the Map.*`;
  }

  // Format single road details
  formatSingleRoad(road) {
    let roadStatus = "🟢 Safe to Travel";
    let detail = "No issues reported along this transit link.";

    if (road.status === "flooded") {
      roadStatus = "🔵 Flooded - Do Not Attempt";
      detail = "Standing water detected. Vehicles risk being swept away or submerged.";
    } else if (road.status === "blocked") {
      roadStatus = "🔴 Blocked - Completely Obstructed";
      detail = "Physical blockage, debris, or structure compromise. Closed to civilian traffic.";
    } else if (road.status === "caution") {
      roadStatus = "🟡 Caution - Minor Hazards";
      detail = "Drive slowly. Watch for minor debris or emergency responder vehicles working in the vicinity.";
    }

    return `🛣️ **Road Status: ${road.name}**
• Status: **${roadStatus}**
• Details: ${detail}
• Navigation Advice: ${road.status === "safe" ? "Recommended for transit." : "Seek alternative bypass corridors immediately. Refer to map overlays."}`;
  }
}
window.EmergencyAgent = EmergencyAgent;
