import { useState } from "react";
import toast from "react-hot-toast";
import { PasswordInput } from "./ui/Input.jsx";
import Button from "./ui/Button.jsx";
import OtpInput from "./ui/OtpInput.jsx";
import PasswordStrength from "./ui/PasswordStrength.jsx";
import AuthHeader, { ResendLine, SwitchLine } from "./AuthHeader.jsx";
import useCountdown from "./useCountdown.js";
import { forgotPassword, resetPassword } from "./api.js";
import { getErrorCode, getErrorMessage, getFieldErrors } from "./errors.js";
import { passwordError } from "./validate.js";

// Needs the email from the "forgot password" step (AuthModal makes sure of that)
export default function ResetPasswordForm({ titleId, go, email }) {
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [wait, setWait] = useCountdown(60);

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (otp.length !== 6) next.otp = "Enter all 6 digits";
    const pwError = passwordError(password);
    if (pwError) next.password = pwError;
    if (confirm !== password) next.confirm = "Passwords don't match";
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      await resetPassword({ email, otp, password });
      toast.success("Password changed. Log in with your new password.");
      go("login", { email });
    } catch (err) {
      const isCodeError = getErrorCode(err)?.startsWith("OTP");
      setErrors({ ...getFieldErrors(err), ...(isCodeError && { otp: getErrorMessage(err) }) });
      if (!isCodeError) toast.error(getErrorMessage(err));
      setOtp("");
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    setSending(true);
    try {
      await forgotPassword(email);
      toast.success("A new code is on its way");
      setWait(60);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <AuthHeader
        id={titleId}
        title="Choose a new password"
        subtitle={
          <>
            Enter the code sent to <span className="font-medium text-stone-800">{email}</span>, then pick a new
            password. You'll be logged out everywhere else.
          </>
        }
      />

      <form onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-stone-700">Code</p>
          <OtpInput
            value={otp}
            onChange={(v) => {
              setOtp(v);
              setErrors((e) => ({ ...e, otp: "" }));
            }}
            error={errors.otp}
          />
        </div>
        <div>
          <PasswordInput
            label="New password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
          />
          <PasswordStrength password={password} />
        </div>
        <PasswordInput
          label="Confirm new password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={errors.confirm}
        />
        <Button type="submit" size="lg" loading={loading} className="w-full">
          Save new password
        </Button>
      </form>

      <ResendLine wait={wait} sending={sending} onResend={resend} />
      <SwitchLine text="Changed your mind?" action="Back to log in" onClick={() => go("login", { email })} />
    </>
  );
}
