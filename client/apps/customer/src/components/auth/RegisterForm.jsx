import { useState } from "react";
import toast from "react-hot-toast";
import Input, { PasswordInput } from "./ui/Input.jsx";
import Button from "./ui/Button.jsx";
import AvatarPicker from "./ui/AvatarPicker.jsx";
import PasswordStrength from "./ui/PasswordStrength.jsx";
import AuthHeader, { SwitchLine } from "./AuthHeader.jsx";
import { registerUser } from "./api.js";
import { ROLES, ROLE_INFO, SIGNUP_ROLES } from "@shared/config/roles.js";
import { getErrorMessage, getFieldErrors } from "./errors.js";
import { isEmail, isPhone, passwordError } from "./validate.js";

const emptyForm = {
  role: ROLES.CUSTOMER,
  name: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  terms: false,
};

const checkForm = (form) => {
  const errors = {};
  if (form.name.trim().length < 2) errors.name = "Enter your full name";
  if (!isEmail(form.email)) errors.email = "Enter a valid email";
  if (!isPhone(form.phone)) errors.phone = "Include the country code, e.g. +91";
  const pwError = passwordError(form.password);
  if (pwError) errors.password = pwError;
  if (form.confirmPassword !== form.password) errors.confirmPassword = "Passwords don't match";
  if (!form.terms) errors.terms = "Please accept the terms to continue";
  return errors;
};

export default function RegisterForm({ titleId, go }) {
  const [form, setForm] = useState(emptyForm);
  const [avatar, setAvatar] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (name, value) => {
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => ({ ...e, [name]: "" }));
  };
  const change = (e) => set(e.target.name, e.target.type === "checkbox" ? e.target.checked : e.target.value);

  const submit = async (e) => {
    e.preventDefault();
    const next = checkForm(form);
    setErrors(next);
    if (Object.keys(next).length) return;

    // multipart/form-data so the photo goes in the same request
    const body = new FormData();
    ["role", "name", "email", "phone", "password"].forEach((key) => body.append(key, form[key]));
    if (avatar) body.append("avatar", avatar);

    setLoading(true);
    try {
      const result = await registerUser(body);
      toast.success("Account created. Check your email for the code.");
      go("verify", { email: result.email, codeSent: true });
    } catch (error) {
      setErrors(getFieldErrors(error));
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AuthHeader id={titleId} title="Create an account" subtitle="It takes about a minute." />

      <form onSubmit={submit} className="space-y-4" noValidate>
        {/* Account type: a quiet segmented control (hidden when there is only one) */}
        {SIGNUP_ROLES.length > 1 && <fieldset>
          <legend className="mb-1.5 text-[13px] font-medium text-stone-700">I'm signing up</legend>
          <div className="grid grid-cols-2 rounded-lg bg-stone-100 p-1">
            {SIGNUP_ROLES.map((value) => {
              const active = form.role === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => set("role", value)}
                  aria-pressed={active}
                  className={`rounded-md px-3 py-2 text-left transition ${
                    active ? "bg-white shadow-sm ring-1 ring-stone-900/5" : "hover:bg-stone-50/60"
                  }`}
                >
                  <span className={`block text-sm font-medium ${active ? "text-stone-900" : "text-stone-600"}`}>
                    As a {ROLE_INFO[value].label.toLowerCase()}
                  </span>
                  <span className="block text-xs text-stone-500">{ROLE_INFO[value].signupText}</span>
                </button>
              );
            })}
          </div>
        </fieldset>}

        <AvatarPicker file={avatar} onChange={setAvatar} />

        <Input
          label="Full name"
          name="name"
          autoComplete="name"
          value={form.name}
          onChange={change}
          error={errors.name}
        />
        <Input
          label="Email"
          name="email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          value={form.email}
          onChange={change}
          error={errors.email}
        />
        <Input
          label="Phone"
          name="phone"
          type="tel"
          placeholder="+91 98765 43210"
          autoComplete="tel"
          value={form.phone}
          onChange={change}
          error={errors.phone}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <PasswordInput
            label="Password"
            name="password"
            autoComplete="new-password"
            value={form.password}
            onChange={change}
            error={errors.password}
          />
          <PasswordInput
            label="Confirm password"
            name="confirmPassword"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={change}
            error={errors.confirmPassword}
          />
        </div>
        <PasswordStrength password={form.password} />
        {!form.password && !errors.password && (
          <p className="-mt-2 text-xs text-stone-500">At least 8 characters, with a letter and a number.</p>
        )}

        <div>
          <label className="flex items-start gap-2.5 text-sm text-stone-600">
            <input
              type="checkbox"
              name="terms"
              checked={form.terms}
              onChange={change}
              className="mt-0.5 size-4 rounded border-stone-300 accent-stone-900"
            />
            <span>
              I agree to the{" "}
              <a href="#" className="text-stone-900 underline decoration-stone-300 underline-offset-2">
                Terms
              </a>{" "}
              and{" "}
              <a href="#" className="text-stone-900 underline decoration-stone-300 underline-offset-2">
                Privacy Policy
              </a>
              .
            </span>
          </label>
          {errors.terms && <p className="mt-1.5 text-xs text-red-700">{errors.terms}</p>}
        </div>

        <Button type="submit" size="lg" loading={loading} className="w-full">
          Create account
        </Button>
      </form>

      <SwitchLine text="Already have an account?" action="Log in" onClick={() => go("login")} />
    </>
  );
}
