"use client";

import { useState } from "react";
import { login } from "@/app/actions/auth";

type Props = {
  searchParams: Promise<{ activated?: string; from?: string; fromCode?: string }>;
};

export default function LoginForm({ searchParams }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setError(null);
    setLoading(true);

    // Add from and fromCode params to form data
    searchParams.then((params) => {
      if (params.from) {
        formData.set("from", params.from);
      }
      if (params.fromCode) {
        formData.set("fromCode", params.fromCode);
      }
    });

    const result = await login(formData);

    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
  }

  return (
    <form action={handleSubmit}>
      {/* Email field */}
      <label
        htmlFor="email"
        className="block text-xs font-bold tracking-[0.7px] text-[#6B5F52] mb-2"
      >
        EMAIL
      </label>
      <input
        id="email"
        type="email"
        name="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        disabled={loading}
        aria-describedby={error ? "form-error" : undefined}
        className="w-full py-3.5 px-4 rounded-[14px] border-[1.5px] border-[#EADFD0] bg-white text-[15px] text-[#3F362E] mb-[18px] disabled:opacity-50"
      />

      {/* Password field */}
      <label
        htmlFor="password"
        className="block text-xs font-bold tracking-[0.7px] text-[#6B5F52] mb-2"
      >
        PASSWORD
      </label>
      <input
        id="password"
        type="password"
        name="password"
        placeholder="••••••••"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        disabled={loading}
        aria-describedby={error ? "form-error" : undefined}
        className="w-full py-3.5 px-4 rounded-[14px] border-[1.5px] border-[#EADFD0] bg-white text-[15px] text-[#3F362E] mb-2.5 disabled:opacity-50"
      />

      {/* Forgot password link */}
      <div className="text-right mb-5">
        <a
          href="/forgot-password"
          className="text-[13.5px] font-bold text-[#B3482F]"
        >
          Forgot your password?
        </a>
      </div>

      {/* Error message — announced to assistive technology */}
      {error && (
        <div
          id="form-error"
          role="alert"
          className="text-red-600 text-sm mb-4 text-center"
        >
          {error}
        </div>
      )}

      {/* Sign in button */}
      <button
        type="submit"
        disabled={loading}
        className="w-full cursor-pointer py-[15px] rounded-[15px] bg-gradient-to-b from-[#B85540] to-[#A64633] text-white font-extrabold text-base shadow-[0_10px_22px_-8px_rgba(238,129,100,0.7)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {loading && (
          <svg
            className="animate-spin h-5 w-5 text-white"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        )}
        {loading ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
