import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, Sparkles } from "lucide-react";
import { Button, Card, textInputClass } from "@/components/ui";
import { cn } from "@/utils/cn";
import { useAuth } from "@/contexts/AuthContext";

type Mode = "login" | "signup";

export function LoginPage({
  onGoToLanding,
  onAuthSuccess,
  initialMode = "signup",
}: {
  onGoToLanding: () => void;
  onAuthSuccess?: () => void;
  initialMode?: Mode;
}) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const { login, register } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "login") {
      await login(email, password);
    } else {
      await register(name, email, password);
    }
    onAuthSuccess?.();
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <nav className="border-b border-line/60 bg-paper/80 backdrop-blur-md sticky top-0 z-20">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 xl:px-10">
          <div className="flex h-16 items-center gap-2">
            <button type="button" onClick={onGoToLanding} className="-ml-1 flex items-center gap-2 text-ink-soft hover:text-forest transition-colors" aria-label="Back to home">
              <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
              <span className="text-[12px] font-medium hidden sm:inline">Back to home</span>
            </button>
          </div>
        </div>
      </nav>

      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-5 py-12 sm:px-8 xl:px-10">
        <Card className="w-full max-w-[440px] shadow-float">
          <div className="p-8 sm:p-10">
            <div className="flex items-center gap-2 mb-2">
              <span className="grid h-9 w-9 place-items-center rounded-[14px] bg-sprout text-forest-deep" aria-hidden="true">
                <Sparkles size={18} strokeWidth={2} />
              </span>
              <span className="font-display text-[20px] font-medium leading-none tracking-[-0.01em] text-ink">scholaris</span>
            </div>
            <p className="mb-8 text-[11px] font-medium uppercase tracking-[0.18em] text-ink-soft">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </p>

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {mode === "signup" ? (
                <div>
                  <label htmlFor="signup-name" className="block text-[12px] font-medium text-ink-soft mb-1.5">Full name</label>
                  <input id="signup-name" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Alex Rivera" className={cn(textInputClass)} />
                </div>
              ) : null}

              <div>
                <label htmlFor="auth-email" className="block text-[12px] font-medium text-ink-soft mb-1.5">Email address</label>
                <input id="auth-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@domain.com" className={cn(textInputClass)} />
              </div>

              <div className="relative">
                <label htmlFor="auth-password" className="block text-[12px] font-medium text-ink-soft mb-1.5">Password</label>
                <input id="auth-password" type={showPassword ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••••••" className={cn(textInputClass, "pr-10")} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-3 flex items-center text-ink-soft/50 hover:text-ink-soft transition-colors" aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? <EyeOff size={16} strokeWidth={2} /> : <Eye size={16} strokeWidth={2} />}
                </button>
              </div>

              <Button type="submit" className="w-full">
                {mode === "login" ? "Sign in" : "Create account"}
              </Button>
            </form>

            <div className="mt-8 flex items-center justify-center gap-3 text-[12px]">
              <span className="text-ink-soft/50">{mode === "login" ? "Don't have an account?" : "Already have an account?"}</span>
              <button type="button" onClick={() => setMode(mode === "login" ? "signup" : "login")} className="text-forest font-medium hover:text-forest-deep transition-colors">
                {mode === "login" ? "Sign up" : "Sign in"}
              </button>
            </div>

            <p className="mt-8 text-[11px] leading-relaxed text-ink-soft/50 text-center">
              Continue straight to the student performance workspace.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
