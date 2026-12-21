import { useState } from "react";
import toast from "react-hot-toast";
import Input from "./ui/Input.jsx";
import Button from "./ui/Button.jsx";
import AuthHeader, { SwitchLine } from "./AuthHeader.jsx";
import { forgotPassword } from "./api.js";
import { getErrorMessage } from "./errors.js";
import { isEmail } from "./validate.js";

export default function ForgotPasswordForm({ titleId, go, email: startEmail }) {
  const [email, setEmail] = useState(startEmail || "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!isEmail(email)) return setError("Enter a valid email");

    setLoading(true);
    try {
      await forgotPassword(email.trim().toLowerCase());
      toast.success("If that email has an account, a code is on its way");
      go("reset", { email: email.trim().toLowerCase() });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AuthHeader
        id={titleId}
        title="Reset your password"
        subtitle="Enter the email you signed up with. We'll send you a 6-digit code."
      />

      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input
          label="Email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError("");
          }}
          error={error}
        />
        <Button type="submit" size="lg" loading={loading} className="w-full">
          Send code
        </Button>
      </form>

      <SwitchLine text="Remembered it?" action="Back to log in" onClick={() => go("login", { email })} />
    </>
  );
}
