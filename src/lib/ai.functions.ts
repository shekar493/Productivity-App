import { createServerFn } from "@tanstack/react-start";

export const generateInsights = createServerFn({ method: "POST" })
  .inputValidator((data: { context: string; question: string }) => data)
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("LOVABLE_API_KEY not configured");

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content:
              "You are a sharp, no-fluff personal growth coach. Analyze the user's data and respond in concise markdown with clear sections, bullet points, and actionable advice. Keep answers under 400 words.",
          },
          {
            role: "user",
            content: `Context (JSON):\n${data.context}\n\nQuestion: ${data.question}`,
          },
        ],
      }),
    });

    if (res.status === 429) throw new Error("Rate limit exceeded. Try again shortly.");
    if (res.status === 402) throw new Error("AI credits exhausted. Add funds in Lovable workspace.");
    if (!res.ok) throw new Error(`AI gateway error: ${res.status}`);

    const json = await res.json();
    return { text: (json.choices?.[0]?.message?.content as string) ?? "" };
  });
