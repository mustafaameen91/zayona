"use client";

import { useActionState } from "react";
import { signIn, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, {});
  const invalid = state.error ? true : undefined;

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <div>
        <label htmlFor="email" className="block mb-1.5 text-[14px] font-medium text-ink">
          البريد الإلكتروني
        </label>
        <input
          id="email"
          name="email"
          type="email"
          dir="ltr"
          autoComplete="username"
          required
          defaultValue={state.email}
          aria-invalid={invalid}
          aria-describedby={invalid && "login-error"}
          className="field text-start"
        />
      </div>
      <div>
        <label htmlFor="password" className="block mb-1.5 text-[14px] font-medium text-ink">
          كلمة المرور
        </label>
        <input
          id="password"
          name="password"
          type="password"
          dir="ltr"
          autoComplete="current-password"
          required
          aria-invalid={invalid}
          aria-describedby={invalid && "login-error"}
          className="field text-start"
        />
      </div>
      {state.error && (
        <p id="login-error" role="alert" className="rounded-[var(--radius-control)] bg-overdue-soft px-3.5 py-2.5 text-[14px] text-overdue">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn-primary mt-1 w-full">
        {pending ? "جارِ الدخول…" : "دخول"}
      </button>
    </form>
  );
}
