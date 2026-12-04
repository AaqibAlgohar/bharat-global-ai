// core/webllm-engine.js
import * as webllm from "https://esm.run";

export class DualAIEngine {
  constructor() {
    this.offlineEngine = null;
    this.modelId = "Qwen2.5-1.5B-Instruct-q4f16_1-MLC";
    this.isModelLoaded = false;
  }

  // 1. Load 100% Offline Model in Browser via WebGPU
  async initOfflineModel(onProgressCallback) {
    if (this.isModelLoaded) return;
    this.offlineEngine = await webllm.CreateMLCEngine(this.modelId, {
      initProgressCallback: (report) => {
        if (onProgressCallback) onProgressCallback(report.text);
      }
    });
    this.isModelLoaded = true;
  }

  // 2. Smart Hybrid Inference (Uses Online Free Groq/Gemini if key set & online, else 100% Offline WebLLM)
  async generateResponse(systemPrompt, userPrompt, onlineApiKey = "") {
    // Online High-Speed Mode (Optional Free Groq API)
    if (navigator.onLine && onlineApiKey.trim().startsWith("gsk_")) {
      try {
        const res = await fetch("https://groq.com", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${onlineApiKey.trim()}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt }
            ]
          })
        });
        const data = await res.json();
        if (data.choices && data.choices[0]) {
          return data.choices[0].message.content;
        }
      } catch (e) {
        console.warn("Online fallback failed, switching to 100% Offline WebLLM...");
      }
    }

    // 100% Offline Mode (Zero Internet Required)
    if (!this.isModelLoaded) {
      return "[Offline Mode Ready]: Click 'Download Offline AI Brain (Qwen 1.5B)' once to run 100% without internet, or add a free Groq API key for instant online speed.";
    }

    const reply = await this.offlineEngine.chat.completions.create({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ]
    });
    return reply.choices[0].message.content;
  }
}
