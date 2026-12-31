import { createClient } from "npm:@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const VOICES: Record<string, string> = {
  en: "en-IN-NeerjaNeural", ar: "ar-SA-HamedNeural", ur: "ur-IN-SalmanNeural", roman: "ur-IN-SalmanNeural",
  hi: "hi-IN-SwaraNeural", kn: "kn-IN-SapnaNeural", ml: "ml-IN-SobhanaNeural", ta: "ta-IN-PallaviNeural",
};
const reply = (body: BodyInit, status = 200) => new Response(body, { status, headers: { ...cors, "Content-Type": "application/octet-stream" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!);
  const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
  const { data } = await db.auth.getUser(token);
  if (!data.user) return reply("Please log in", 401);
  const { text, lang } = await req.json();
  const voice = VOICES[lang];
  if (!voice || typeof text !== "string" || !text.trim() || text.length > 600) return reply("Bad request", 400);
  const safe = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const res = await fetch(`https://${Deno.env.get("AZURE_REGION")}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": Deno.env.get("AZURE_KEY")!,
      "Content-Type": "application/ssml+xml",
      "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
      "User-Agent": "way-of-light",
    },
    body: `<speak version="1.0" xml:lang="${voice.slice(0, 5)}"><voice name="${voice}">${safe}</voice></speak>`,
  });
  return res.ok ? reply(await res.arrayBuffer()) : reply("Voice service error", res.status);
});
