import { useState } from "react";
import type { Call } from "./home";
export default function Reminders({
  call,
  enabled,
  zone,
}: {
  call: Call;
  enabled: boolean;
  zone: string;
}) {
  const [hour, H] = useState(12),
    [type, T] = useState(0),
    [quiet, Q] = useState(true),
    [msg, M] = useState("");
  async function update(enable: boolean) {
    try {
      if (!("PushManager" in window) || !("serviceWorker" in navigator)) {
        M("此设备暂不支持 Web Push");
        return;
      }
      if (enable && (await Notification.requestPermission()) !== "granted") {
        M("未取得通知授权");
        return;
      }
      const reg = await navigator.serviceWorker.ready,
        manager = reg.pushManager;
      if (!enable) {
        if (await call("push", null)) {
          await (await manager.getSubscription())?.unsubscribe();
          M("已关闭提醒");
        }
        return;
      }
      const sub = await manager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: process.env.NEXT_PUBLIC_VAPID_KEY,
      });
      if (await call("push", { sub: sub.toJSON(), type, hour, quiet }))
        M("已订阅，每日最多一次。");
    } catch {
      M("未完成订阅，请检查设备权限。");
    }
  }
  return (
    <details>
      <summary>通知设置 · 主动订阅</summary>
      <p>
        {zone}　{enabled ? "选择一种提醒" : "Demo 未配置推送服务"}
      </p>
      <select value={type} onChange={(e) => T(+e.target.value)}>
        {["每日主题", "每日反思", "每周主题", "新短剧", "月度记录", "节气"].map(
          (x, i) => (
            <option key={x} value={i}>
              {x}
            </option>
          ),
        )}
      </select>
      <select value={hour} onChange={(e) => H(+e.target.value)}>
        {[7, 12, 20].map((x) => (
          <option value={x} key={x}>
            {x}:00
          </option>
        ))}
      </select>
      <label>
        <input
          type="checkbox"
          checked={quiet}
          onChange={(e) => Q(e.target.checked)}
        />
        20:00 到次日 08:00 免打扰
      </label>
      {quiet && hour !== 12 && (
        <p>此时段处于免打扰时间，请更换时间或关闭免打扰。</p>
      )}
      <div className="row">
        <button
          disabled={!enabled || (quiet && hour !== 12)}
          onClick={() => update(true)}
        >
          订阅提醒
        </button>
        <button onClick={() => update(false)}>全部关闭</button>
      </div>
      <p>{msg}</p>
    </details>
  );
}
