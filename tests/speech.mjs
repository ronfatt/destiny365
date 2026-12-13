import assert from "node:assert/strict";
import service from "../lib/voice.ts";
import guide from "../lib/guide.ts";
import cues from "../lib/performance.ts";
delete process.env.ELEVENLABS_API_KEY;
delete process.env.ELEVENLABS_VOICE_ID;
process.env.OPENAI_API_KEY = "fake";
assert.equal(service.voiceService(false), "device");
assert.equal(service.voiceService(true), "OpenAI");
process.env.ELEVENLABS_API_KEY = "test-only";
process.env.ELEVENLABS_VOICE_ID = "example-voice";
assert.equal(service.voiceService(true), "ElevenLabs");
assert(service.permitted(guide.welcome.text));
const text = "你今天已经做得很好了";
assert(!service.permitted(text));
const token = service.permit(text);
assert(service.permitted(text, token));
assert(!service.permitted(text + "。", token));
assert(!service.permitted(text, "0." + token.split(".")[1]));
assert.equal(cues.feeling("我听着", "我很累"), "care");
assert.equal(cues.feeling("太好了"), "bright");
for (const mode of ["ElevenLabs", "OpenAI"]) {
  global.fetch = async (url, req) => {
    const body = JSON.parse(req.body);
    if (mode === "ElevenLabs") {
      assert.equal(
        url,
        "https://api.elevenlabs.io/v1/text-to-speech/example-voice?output_format=mp3_44100_128",
      );
      assert.equal(req.headers["xi-api-key"], "test-only");
      assert(!req.headers.Authorization);
      assert.equal(body.voice_settings.speed, 0.87);
    } else {
      assert.equal(url, "https://api.openai.com/v1/audio/speech");
      assert.equal(req.headers.Authorization, "Bearer fake");
      assert.match(body.instructions, /长者/);
    }
    assert(!(body.history || body.q));
    return new Response(new Uint8Array(2048), {
      headers: { "content-type": "audio/mpeg" },
    });
  };
  await service.synthesize(guide.welcome.text, "care", mode);
}
console.log("Speech providers, mood selection and signed text checks passed");
process.env.OPENAI_MONKEY_VOICE = "ash";
process.env.ELEVENLABS_MONKEY_VOICE_ID = "second-voice";
global.fetch = async (url, req) => {
  if (url.includes("elevenlabs")) assert.match(url, /second-voice/);
  else assert.equal(JSON.parse(req.body).voice, "ash");
  return new Response(new Uint8Array(2048), {
    headers: { "content-type": "audio/mpeg" },
  });
};
for (const mode of ["ElevenLabs", "OpenAI"])
  await service.synthesize("你好", "bright", mode, 8);
import roster from "../lib/duo.ts";
for (const i of roster.hosts) {
  const line = roster.greetingFor(i);
  assert(service.permitted(line));
  for (const j of roster.hosts)
    assert(service.permitted(roster.invitationFor(i, j)));
  global.fetch = async (_, req) => {
    const { voice, speed, instructions } = JSON.parse(req.body);
    assert(voice && speed > 0.8 && speed < 1.2);
    assert(instructions.includes(roster.portraits[i].style));
    return new Response(new Uint8Array(2048), {
      headers: { "content-type": "audio/mpeg" },
    });
  };
  await service.synthesize(line, "calm", "OpenAI", i);
}
console.log("Verified 12 voice configurations and invitation allowlist");
