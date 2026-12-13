"use client";
import { type Host, portraits } from "../lib/duo";
import { useEffect, useRef, useState } from "react";
import { type Mood, type VoiceService } from "../lib/performance";
export type Pose = { jaw: number; round: number };
const rest = () => ({ jaw: 0, round: 0 });
// Use short overlapping windows of the decoded speech, matched to the Web
// Audio clock. Quiet frames close the lips, brighter sounds spread them.
export function envelope(buffer: AudioBuffer) {
  const samples = buffer.getChannelData(0),
    rate = buffer.sampleRate;
  const frames: Pose[] = [];
  let peak = 0;
  for (let frame = 0; frame < buffer.duration * 60; frame++) {
    const start = Math.max(1, Math.round((frame / 60 - 0.012) * rate));
    const end = Math.min(samples.length, start + Math.floor(0.036 * rate));
    let power = 0,
      difference = 0;
    for (let i = start; i < end; i++) {
      power += samples[i] * samples[i];
      difference += (samples[i] - samples[i - 1]) ** 2;
    }
    const rms = Math.sqrt(power / Math.max(1, end - start));
    const brightness = (Math.sqrt(difference / (power + 1e-8)) * rate) / 44100;
    peak = Math.max(peak, rms);
    frames.push({
      jaw: rms,
      round: Math.max(0, Math.min(1, (0.26 - brightness) * 5)),
    });
  }
  for (const f of frames) {
    const x = f.jaw / Math.max(0.003, peak);
    f.jaw = x < 0.032 ? 0 : Math.min(1, Math.pow(x, 0.68) * 1.25);
    f.round *= f.jaw;
  }
  return frames;
}
type Stage = "off" | "loading" | "playing" | "ready" | "failed";
export function useVoice(
  line: string,
  mood: Mood,
  service: VoiceService,
  ticket?: string,
  host: Host = 7,
) {
  const [on, toggle] = useState(false),
    [stage, stageSet] = useState<Stage>("off"),
    [label, L] = useState("");
  const clock = useRef<AudioContext | null>(null),
    sample = useRef<() => Pose>(rest),
    cache = useRef(new Map<string, AudioBuffer>());
  const [repeat, R] = useState(0);
  function unlock() {
    try {
      clock.current ??= new AudioContext();
      void clock.current.resume().catch(() => {});
    } catch {}
  }
  function enable(active: boolean) {
    if (active) unlock();
    toggle(active);
  }
  function replay() {
    unlock();
    R((r) => r + 1);
  }
  useEffect(
    () => () => {
      void clock.current?.close();
    },
    [],
  );
  useEffect(() => {
    if (!on || !line) {
      stageSet("off");
      L("");
      return;
    }
    let cancelled = false,
      source: AudioBufferSourceNode | undefined,
      device = false;
    const abort = new AbortController();
    function end() {
      if (cancelled) return;
      sample.current = rest;
      stageSet("ready");
    }
    function fail() {
      if (cancelled) return;
      sample.current = rest;
      stageSet("failed");
      L("语音暂不可用，点此重试");
    }
    function browser() {
      if (cancelled) return;
      if (!window.speechSynthesis) {
        fail();
        return;
      }
      const synth = window.speechSynthesis;
      const voices = synth
        .getVoices()
        .filter((v) => v.lang.toLowerCase().startsWith("zh") && v.localService);
      const msg = new SpeechSynthesisUtterance(line);
      const voice =
        voices.find((v) =>
          /Yunxi|Yunyang|Ting-Ting Male|Kangkang|Male\b|Li-mu|云希|云扬|康康/i.test(
            v.name,
          ),
        ) || voices[0];
      if (voice) msg.voice = voice;
      else if (synth.getVoices().length) {
        fail();
        return;
      }
      device = true;
      msg.lang = "zh-CN";
      msg.rate = mood === "care" ? 0.83 : portraits[host].speed;
      msg.pitch = 0.82;
      let from = 0,
        index = 0;
      msg.onboundary = (e) => {
        from = performance.now();
        index = e.charIndex;
      };
      msg.onstart = () => {
        if (cancelled) return;
        stageSet("playing");
        L(
          service === "device"
            ? "设备朗读 · 近似口型"
            : "云端未连接 · 设备朗读",
        );
        from = performance.now();
        sample.current = () => {
          const seconds = (performance.now() - from) / 1000;
          const progress = seconds * 4.5 * msg.rate;
          const char = line[index + Math.floor(progress)];
          if (!char || /[，。？！\s、…]/.test(char) || synth.paused)
            return rest();
          const jaw =
            Math.sin(Math.PI * (progress % 1)) *
            (0.48 + (char.charCodeAt(0) % 5) / 12);
          return { jaw, round: jaw * 0.5 };
        };
      };
      msg.onend = end;
      msg.onerror = fail;
      synth.speak(msg);
    }
    async function play() {
      stageSet("loading");
      L("正在准备声音…");
      const ctx = clock.current;
      if (!ctx || service === "device") {
        browser();
        return;
      }
      try {
        if (ctx.state !== "running") await ctx.resume();
        const key = service + String(host) + mood + line;
        let clip = cache.current.get(key);
        if (!clip) {
          const res = await fetch("/api/voice", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: line, service, ticket, mood, host }),
            signal: abort.signal,
          });
          if (!res.ok) throw Error();
          clip = await ctx.decodeAudioData(await res.arrayBuffer());
          if (cancelled) return;
          if (cache.current.size >= 3)
            cache.current.delete(cache.current.keys().next().value!);
          cache.current.set(key, clip);
        }
        if (cancelled) return;
        const frames = envelope(clip);
        source = ctx.createBufferSource();
        source.buffer = clip;
        source.connect(ctx.destination);
        const start = ctx.currentTime + 0.035;
        sample.current = () =>
          ctx.state === "running"
            ? frames[Math.floor((ctx.currentTime - start) * 60)] || rest()
            : rest();
        source.onended = end;
        source.start(start);
        L(service + " · AI 合成");
        stageSet("playing");
      } catch {
        browser();
      }
    }
    void play();
    return () => {
      cancelled = true;
      abort.abort();
      sample.current = rest;
      if (source) {
        source.onended = null;
        source.stop();
        source.disconnect();
      }
      if (device) window.speechSynthesis.cancel();
    };
  }, [on, line, mood, service, ticket, repeat, host]);
  return { on, enable, replay, stage, label, sample };
}
