const CURRENT_USER_ID = "demo_user";

document.addEventListener("DOMContentLoaded", () => {
    fetchUserProfile();
    fetchMarketOverview();
});

async function fetchUserProfile() {
    try {
        const res = await fetch(`/api/user/${CURRENT_USER_ID}`);
        const user = await res.json();
        
        document.getElementById("userRole").innerText = user.role || "Finance Professional";
        document.getElementById("userBriefingTime").innerText = user.briefing_time ? `${user.briefing_time} AM` : "08:30 AM";
        
        const watchlistContainer = document.getElementById("watchlistContainer");
        watchlistContainer.innerHTML = "";
        (user.watchlist || ["AAPL", "MSFT", "NVDA", "GOOGL"]).forEach(sym => {
            const span = document.createElement("span");
            span.className = "tag";
            span.innerText = sym;
            watchlistContainer.appendChild(span);
        });
    } catch (e) {
        console.error("Failed to load user profile", e);
    }
}

async function fetchMarketOverview() {
    try {
        const res = await fetch('/api/market/overview');
        const data = await res.json();
        const container = document.getElementById("marketBar");
        container.innerHTML = `
            <div class="market-item">S&P 500: <span class="green">${data['S&P 500'].change_pct >= 0 ? '+' : ''}${data['S&P 500'].change_pct}%</span></div>
            <div class="market-item">Nasdaq: <span class="green">${data['Nasdaq'].change_pct >= 0 ? '+' : ''}${data['Nasdaq'].change_pct}%</span></div>
            <div class="market-item">10Y Yield: <span>${data['10-Yr Treasury'].price}%</span></div>
        `;
    } catch (e) {
        console.error("Failed to load market overview", e);
    }
}

async function sendMessage(overrideText = null) {
    const input = document.getElementById("userInput");
    const message = overrideText || input.value.trim();
    if (!message) return;

    if (!overrideText) input.value = "";

    appendMessage("user", message);
    showTypingIndicator();

    try {
        const res = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: CURRENT_USER_ID, message })
        });
        const data = await res.json();
        removeTypingIndicator();
        appendMessage("assistant", data.reply);
        fetchUserProfile();
    } catch (e) {
        removeTypingIndicator();
        appendMessage("assistant", " Error processing your request. Please try again.");
    }
}

function sendQuickPrompt(promptText) {
    sendMessage(promptText);
}

function handleKeyPress(e) {
    if (e.key === 'Enter') sendMessage();
}

function appendMessage(role, text) {
    const container = document.getElementById("messagesContainer");
    const msgDiv = document.createElement("div");
    msgDiv.className = `message ${role}-message`;
    
    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.innerText = role === "user" ? "👤" : "⚡";

    const bubble = document.createElement("div");
    bubble.className = "bubble";
    
    // Parse markdown if available
    if (typeof marked !== 'undefined') {
        bubble.innerHTML = marked.parse(text);
    } else {
        bubble.innerText = text;
    }

    msgDiv.appendChild(avatar);
    msgDiv.appendChild(bubble);
    container.appendChild(msgDiv);
    container.scrollTop = container.scrollHeight;
}

function showTypingIndicator() {
    const container = document.getElementById("messagesContainer");
    const typingDiv = document.createElement("div");
    typingDiv.id = "typingIndicator";
    typingDiv.className = "message assistant-message";
    typingDiv.innerHTML = `
        <div class="avatar">⚡</div>
        <div class="bubble"><em>Analyzing market data...</em></div>
    `;
    container.appendChild(typingDiv);
    container.scrollTop = container.scrollHeight;
}

function removeTypingIndicator() {
    const typingDiv = document.getElementById("typingIndicator");
    if (typingDiv) typingDiv.remove();
}

async function triggerMorningBriefing() {
    appendMessage("user", " Generate Morning Market Briefing");
    showTypingIndicator();
    try {
        const res = await fetch(`/api/briefing/morning?user_id=${CURRENT_USER_ID}`, { method: 'POST' });
        const data = await res.json();
        removeTypingIndicator();
        appendMessage("assistant", data.briefing);
    } catch (e) {
        removeTypingIndicator();
        appendMessage("assistant", "Failed to generate morning briefing.");
    }
}

async function triggerEveningSummary() {
    appendMessage("user", "🌆 Generate Evening Market Recap");
    showTypingIndicator();
    try {
        const res = await fetch(`/api/briefing/evening?user_id=${CURRENT_USER_ID}`, { method: 'POST' });
        const data = await res.json();
        removeTypingIndicator();
        appendMessage("assistant", data.summary);
    } catch (e) {
        removeTypingIndicator();
        appendMessage("assistant", "Failed to generate evening summary.");
    }
}

async function resetOnboarding() {
    try {
        const res = await fetch(`/api/user/${CURRENT_USER_ID}/reset_onboarding`, { method: 'POST' });
        const data = await res.json();
        document.getElementById("messagesContainer").innerHTML = "";
        appendMessage("assistant", data.next_question);
        fetchUserProfile();
    } catch (e) {
        console.error(e);
    }
}

async function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    appendMessage("user", `📎 Uploaded financial document: **${file.name}**`);
    showTypingIndicator();

    const formData = new FormData();
    formData.append("user_id", CURRENT_USER_ID);
    formData.append("file", file);

    try {
        const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });
        const data = await res.json();
        removeTypingIndicator();
        appendMessage("assistant", data.reply);
    } catch (e) {
        removeTypingIndicator();
        appendMessage("assistant", `Failed to parse document '${file.name}'.`);
    }
}

function simulateVoiceNote() {
    const voicePrompts = [
        "Summarize Apple's latest quarterly performance and compare its operating margins against Microsoft.",
        "Compare Nvidia and AMD revenue growth and AI chip market share.",
        "What are the top risks highlighted in Tesla's annual SEC report?"
    ];
    const prompt = voicePrompts[Math.floor(Math.random() * voicePrompts.length)];
    appendMessage("user", `🎙️ _[Voice Note Recorded]_: "${prompt}"`);
    sendMessage(prompt);
}
