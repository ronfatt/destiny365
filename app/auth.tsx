"use client";
import { useState } from "react";
import { createClient } from "@supabase/supabase-js";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const auth = url && key ? createClient(url, key).auth : null;
export function Account() {
  const [email, E] = useState(""),
    [otp, O] = useState(""),
    [sent, S] = useState(false),
    [msg, M] = useState("");
  if (!auth) return null;
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!auth) return;
        if (!sent) {
          const { error } = await auth.signInWithOtp({ email });
          if (error) {
            M("验证码发送失败，请稍后再试。");
            return;
          }
          S(true);
          M("请查看邮箱验证码。");
        } else {
          const { error } = await auth.verifyOtp({
            email,
            token: otp,
            type: "email",
          });
          if (error) {
            M("验证码无效或已过期。");
            return;
          }
          location.reload();
        }
      }}
    >
      <h3>邮箱登录或注册</h3>
      <p>登录后使用独立账户，游客进度保留在当前浏览器会话。</p>
      <input
        type="email"
        required
        placeholder="邮箱地址"
        value={email}
        disabled={sent}
        onChange={(e) => E(e.target.value)}
      />
      {sent && (
        <input
          inputMode="numeric"
          required
          placeholder="邮箱验证码"
          value={otp}
          onChange={(e) => O(e.target.value)}
        />
      )}
      <button>{sent ? "验证并登录" : "发送验证码"}</button>
      <p>{msg}</p>
    </form>
  );
}
