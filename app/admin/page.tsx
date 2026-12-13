"use client";
import { useState } from "react";
import type { Catalog } from "../../lib/editor";
import { createClient } from "@supabase/supabase-js";
import { topics, labels } from "../../lib/outlook";
import { signs } from "../../lib/content";
export default function Admin() {
  const [key, K] = useState(""),
    [data, D] = useState<{
      body: Catalog;
      role: string;
      date: string;
      database: string;
      provider: string;
      daily: { tokens: number; calls: number; last: string; running: boolean };
      settings?: {
        current: import("../../lib/provider").Provider;
        audit: unknown[];
      };
    }>(),
    [msg, M] = useState(""),
    [date, A] = useState(""),
    [sign, S] = useState(0),
    [section, T] = useState(0);
  async function api(op: string, v?: unknown) {
    try {
      M("处理中…");
      const r = await fetch("/api/admin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + key,
        },
        body: JSON.stringify({ op, v }),
      });
      if (!r.ok) {
        M(
          r.status === 403
            ? "未配置管理密钥或凭证无效"
            : "请检查角色权限、内容安全和审核状态。",
        );
        return;
      }
      const json = await r.json();
      D(json);
      if (!date) A(json.date);
      M("操作成功");
    } catch {
      M("连接失败");
    }
  }
  async function upload(file: File, target: HTMLInputElement) {
    try {
      M("上传中…");
      const ext = file.name.split(".").pop()?.toLowerCase();
      const r = await fetch("/api/admin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + key,
        },
        body: JSON.stringify({ op: "upload", v: ext }),
      });
      if (!r.ok) throw Error();
      const { path, token, url } = await r.json();
      const client = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        { auth: { persistSession: false, autoRefreshToken: false } },
      );
      const { error } = await client.storage
        .from("drama")
        .uploadToSignedUrl(path, token, file, {
          contentType: ext === "mp4" ? "video/mp4" : "text/vtt",
        });
      if (error) throw Error();
      target.value = url;
      M("已上传，请确认后保存排程");
    } catch {
      M("上传失败，请核对存储桶、权限与文件格式。");
    }
  }
  const db = data?.body,
    entry = db?.entries[date + "-" + sign];
  const sections = [
    "概览",
    "每日内容",
    "短剧管理",
    "会员价格",
    "审计日志",
    ...(data?.settings ? ["AI Providers"] : []),
  ];
  return (
    <article className="wrap" style={{ maxWidth: 920, paddingTop: 45 }}>
      <em>✦ DESTINY 365 / ADMIN</em>
      <h2>内容管理中心</h2>
      {!db ? (
        <>
          <input
            type="password"
            value={key}
            onChange={(e) => K(e.target.value)}
            placeholder="服务器配置的角色密钥"
          />
          <button onClick={() => api("load")}>登录</button>
        </>
      ) : (
        <>
          <p>
            {data?.role} · {data?.database} · AI {data?.provider}
          </p>
          <div className="row">
            {sections.map((x, i) => (
              <button
                key={i}
                className={section === i ? "selected" : ""}
                onClick={() => {
                  T(i);
                  M("");
                }}
              >
                {x}
              </button>
            ))}
            <button
              onClick={() => {
                K("");
                D(undefined);
                M("");
              }}
            >
              退出
            </button>
          </div>
          {section === 0 && (
            <>
              <h3>内容库存</h3>
              {["draft", "review", "scheduled", "published", "archived"].map(
                (k) => (
                  <p key={k}>
                    {k}　
                    {
                      Object.values(db.entries).filter((x) => x.status === k)
                        .length
                    }
                  </p>
                ),
              )}
              <p>运营与收入统计 · 暂无数据</p>
            </>
          )}
          {section === 1 && (
            <>
              {data && (
                <section className="panel">
                  <h3>每日生肖解读 · {data.date}</h3>
                  <p>
                    {data.provider === "OpenAI"
                      ? data.daily.running
                        ? "正在生成"
                        : data.daily.last
                      : "OpenAI 未启用，请检查服务器密钥和模型设置。"}
                  </p>
                  <p>
                    今日 AI 文章{" "}
                    {
                      Object.entries(db.entries).filter(
                        ([k, v]) =>
                          k.startsWith(data.date) &&
                          v.ai &&
                          v.status === "published",
                      ).length
                    }{" "}
                    / 12 · 请求 {data.daily.calls} 次 · {data.daily.tokens}{" "}
                    tokens
                  </p>
                  {(data.role === "Admin" || data.role === "Super Admin") && (
                    <button
                      disabled={
                        msg === "处理中…" ||
                        data.provider !== "OpenAI" ||
                        data.daily.running
                      }
                      onClick={() => api("daily")}
                    >
                      补齐今日 AI 解读
                    </button>
                  )}
                  <p>
                    通过安全与重复检查后自动发布。已有文章和人工编辑的稿件会保留。
                  </p>
                </section>
              )}
              <div className="row">
                <button onClick={() => api("generate", 7)}>
                  生成 7 天草稿
                </button>
                <button onClick={() => api("generate", 30)}>
                  生成 30 天草稿
                </button>
                <button onClick={() => api("tick")}>发布到期内容</button>
              </div>
              <input
                type="date"
                value={date}
                onChange={(e) => A(e.target.value)}
              />
              <select value={sign} onChange={(e) => S(+e.target.value)}>
                {[...signs].map((x, i) => (
                  <option key={x} value={i}>
                    {x}
                  </option>
                ))}
              </select>
              <form
                key={date + sign + JSON.stringify(entry)}
                onSubmit={(e) => {
                  e.preventDefault();
                  const status = (
                    e.nativeEvent as SubmitEvent
                  ).submitter?.getAttribute("value");
                  api("change", {
                    ...Object.fromEntries(new FormData(e.currentTarget)),
                    date,
                    sign,
                    status,
                  });
                }}
              >
                <p>状态 · {entry?.status || "未创建"}</p>
                <input
                  required
                  name="theme"
                  placeholder="主题"
                  defaultValue={entry?.theme}
                />
                {entry?.ai?.areas &&
                  topics.map((k) => (
                    <div key={k}>
                      <strong>{labels[k]}</strong>
                      <p>{entry.ai!.areas![k].insight}</p>
                      <p>{entry.ai!.areas![k].action}</p>
                    </div>
                  ))}
                {entry?.ai && (
                  <label>
                    正文 · {entry.ai.model}
                    <textarea
                      name="article"
                      defaultValue={entry.ai.body}
                      rows={6}
                      maxLength={220}
                      required
                    />
                  </label>
                )}
                <textarea
                  required
                  name="action"
                  placeholder="行动"
                  defaultValue={entry?.action}
                />
                <div className="row">
                  {Object.entries({
                    draft: "保存草稿",
                    review: "提交审核",
                    scheduled: "审核并排程",
                    published: "审核并发布",
                    archived: "撤回",
                  }).map(([k, x]) => (
                    <button key={k} value={k}>
                      {x}
                    </button>
                  ))}
                </div>
              </form>
            </>
          )}
          {section === 2 && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                api("media", {
                  ...Object.fromEntries(f),
                  episode: Number(f.get("episode")),
                });
              }}
            >
              <p>
                已配置 {Object.keys(db.media).length} 集 · 仅接受 MEDIA_ORIGIN
                下的 HTTPS 资源
              </p>
              {[
                "episode",
                "title",
                "description",
                "url",
                "caption",
                "release",
              ].map((x, i) => (
                <label key={x}>
                  {
                    [
                      "集号",
                      "标题",
                      "简介",
                      "MP4 链接",
                      "VTT 字幕（选填）",
                      "发布日期",
                    ][i]
                  }
                  <input
                    name={x}
                    required={i !== 4}
                    type={i === 5 ? "date" : "text"}
                  />
                  {data?.database === "Supabase" && (i === 3 || i === 4) && (
                    <input
                      type="file"
                      accept={i === 3 ? ".mp4" : ".vtt"}
                      onChange={(e) => {
                        const file = e.currentTarget.files?.[0];
                        if (file)
                          upload(
                            file,
                            e.currentTarget.form!.elements.namedItem(
                              x,
                            ) as HTMLInputElement,
                          );
                      }}
                    />
                  )}
                </label>
              ))}
              <button>保存排程</button>
            </form>
          )}
          {section === 3 && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                api(
                  "prices",
                  Array.from(new FormData(e.currentTarget).values(), Number),
                );
              }}
            >
              {db.prices.map((x, i) => (
                <label key={i}>
                  RM / {["月", "季度", "年"][i]}
                  <input
                    type="number"
                    name={String(i)}
                    step=".01"
                    min=".01"
                    defaultValue={x}
                  />
                </label>
              ))}
              <button>保存沙盒价格</button>
            </form>
          )}
          {section === 5 && data?.settings && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                api(
                  (e.nativeEvent as SubmitEvent).submitter!.getAttribute(
                    "value",
                  )!,
                  {
                    model: f.get("model"),
                    daily: Number(f.get("daily")),
                    monthly: Number(f.get("monthly")),
                    maxOutput: Number(f.get("maxOutput")),
                    active: f.has("active"),
                  },
                );
              }}
            >
              <p>
                仅使用 api.openai.com ·
                密钥由服务器环境变量管理。配额按请求次数计算。
              </p>
              <label>
                模型 ID
                <input
                  name="model"
                  required
                  defaultValue={data.settings.current.model}
                />
              </label>
              {(["daily", "monthly", "maxOutput"] as const).map((x, i) => (
                <label key={x}>
                  {["每日调用上限", "每月调用上限", "单次输出 token 上限"][i]}
                  <input
                    name={x}
                    required
                    type="number"
                    defaultValue={data.settings!.current[x]}
                  />
                </label>
              ))}
              <label>
                <input
                  type="checkbox"
                  defaultChecked={data.settings.current.active}
                  name="active"
                />
                启用
              </label>
              <div className="row">
                <button value="test">测试模型权限</button>
                <button value="model">更新设置</button>
              </div>
              <details>
                <summary>设置历史</summary>
                <p>{JSON.stringify(data.settings.audit)}</p>
              </details>
            </form>
          )}
          {section === 4 &&
            db.audit.map((a, i) => (
              <details key={i}>
                <summary>
                  {a.time} · {a.actor} · {a.key}
                </summary>
                <p>
                  {JSON.stringify(a.before)} → {JSON.stringify(a.after)}
                </p>
              </details>
            ))}
        </>
      )}
      <p role="status">{msg}</p>
    </article>
  );
}
