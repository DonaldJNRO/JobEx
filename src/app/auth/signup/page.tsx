"use client";

import { useState } from "react";
import { fieldClass } from "@/lib/ui-recipes";
import Button from "@/components/ui/Button";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, Lock, User, Eye, EyeOff, AlertCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export default function SignupPage() {
  const router = useRouter();
  const { signup, loginWithGoogle } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 6) { setError("Password must be at least 6 characters"); return; }
    setLoading(true);
    try {
      await signup(email, password, name);
      router.push("/");
    } catch (err: any) {
      setError(err.code === "auth/email-already-in-use" ? "Email already in use" : err.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError("");
    setLoading(true);
    try {
      await loginWithGoogle();
      router.push("/");
    } catch (err: any) {
      setError(err.message || "Google signup failed");
    } finally {
      setLoading(false);
    }
  };

  // py-10, because centring alone is not enough on a short screen. The shell
  // already pads 64px for the fixed bar, but at 320x568 this card is taller
  // than what is left, and `items-center` on a box that cannot fit resolves
  // to the content starting at the top: the heading landed at 64px against a
  // 65px bar, touching it. Vertical padding gives it somewhere to go and the
  // page scrolls, which is the right answer for a form that does not fit.
  return (    <div className="min-h-screen bg-surface flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          {/* NO MARK HERE. The bee sat at the top of this page as a 48px
              charcoal tile, with the Sabię wordmark in the bar directly
              above it. House rule: the wordmark already contains the bee,
              in the bowl of the b, so it is one or the other and never
              both on one screen. logo-sabie.jpg was the only thing in the
              repo still using the standalone mark, and both places it
              appeared sat under the wordmark.

              It was also a JPEG with the charcoal baked in, so it could
              only ever render as a hard square tile on cream: the one
              square corner and the one non-cream surface above the fold,
              on a page where every other control is a pill.

              The bar names the brand. The heading says what the page is
              for. Nothing is missing. brand-marks.test.mjs holds this. */}
          <h1 className="t-title text-ink">Create your account</h1>
          <p className="text-body text-ink-muted mt-1">Join Sabię and start planning trips</p>
        </div>

        {/* CREAM, NOT WHITE, and the shared tile radius. bg-card is #ffffff
            and the page under it is #FAF6ED, so a pure white panel
            announced itself by colour against a cream page, which is the
            same thing that was wrong with the rail. One ground, one
            hairline. The square corners were the only ones on a card
            whose every control is a pill. */}
        <div className="rounded-tile border border-line bg-surface p-8">
          {error && (
            <div className="flex items-center gap-2 rounded-tile bg-alarm-bg text-alarm-ink border border-alarm-line text-body p-3 mb-5">
              <AlertCircle size={16} /> {error}
            </div>
          )}

          <button
            onClick={handleGoogle}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 rounded-control bg-card hover:bg-surface-sunken border border-line py-3 text-body font-medium transition-colors disabled:opacity-50"
          >
            <svg width="18" height="18" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
            Continue with Google
          </button>

          <div className="flex items-center gap-3 my-5">
            <hr className="flex-1 border-line" />
            <span className="text-caption text-ink-muted">or</span>
            <hr className="flex-1 border-line" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Same three problems as the login form: no labels, so a screen
                reader announces an unnamed edit box and the only hint vanishes
                the moment you type; and a 16x16 reveal button, a quarter of the
                44px minimum. The password rule moves out of the placeholder to
                a hint under the field, where it survives being typed into. */}
            <div>
              <label htmlFor="signup-name" className="block text-body text-ink-muted mb-1.5">Full name</label>
              <div className="relative">
                <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
                <input id="signup-name" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required className={fieldClass({ icon: true })} />
              </div>
            </div>
            <div>
              <label htmlFor="signup-email" className="block text-body text-ink-muted mb-1.5">Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
                <input id="signup-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required className={fieldClass({ icon: true })} />
              </div>
            </div>
            <div>
              <label htmlFor="signup-password" className="block text-body text-ink-muted mb-1.5">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
                <input id="signup-password" type={showPassword ? "text" : "password"} autoComplete="new-password" aria-describedby="signup-password-hint" value={password} onChange={(e) => setPassword(e.target.value)} required className={fieldClass({ icon: true, trailing: true })} />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 inline-flex items-center justify-center text-ink-muted hover:text-ink"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <p id="signup-password-hint" className="mt-1.5 text-caption text-ink-muted">
                At least 6 characters.
              </p>
            </div>
            <Button type="submit" size="lg" block loading={loading}>
              {loading ? "Creating account" : "Create account"}
            </Button>
          </form>

          <p className="text-caption text-ink-muted text-center mt-4">
            By signing up, you agree to our <Link href="/terms" className="text-primary hover:underline">Terms</Link> and <Link href="/privacy" className="text-primary hover:underline">Privacy Policy</Link>.
          </p>
        </div>

        <p className="text-center text-body text-ink-muted mt-6">
          Already have an account?{" "}
          <Link href="/auth/login" className="text-primary font-medium hover:underline">Log in</Link>
        </p>
      </div>
    </div>
  );
}
