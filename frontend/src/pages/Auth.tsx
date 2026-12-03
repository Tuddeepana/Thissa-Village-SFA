import { useState, useEffect } from "react";
import logo from "@/assets/images/village-bar-logo.png";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useLoginMutation } from "@/store/api/authApi";
import { useAppDispatch } from "@/store/hooks";
import { setCredentials } from "@/store/slices/authSlice";
import { APP_VERSION } from "@/utils/constants";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  ShieldCheck,
  BarChart3,
  ShoppingBag,
  Sparkles,
  AlertCircle,
} from "lucide-react";

const REMEMBER_EMAIL_KEY = "rememberedLoginEmail";

const Auth = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberEmail, setRememberEmail] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const navigate = useNavigate();
  const { toast } = useToast();
  const dispatch = useAppDispatch();

  const [login, { isLoading }] = useLoginMutation();

  useEffect(() => {
    const savedEmail = localStorage.getItem(REMEMBER_EMAIL_KEY);
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberEmail(true);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    try {
      const res = await login({ email: email.trim(), password }).unwrap();

      if (rememberEmail) {
        localStorage.setItem(REMEMBER_EMAIL_KEY, email.trim());
      } else {
        localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }

      dispatch(
        setCredentials({
          user: res.user,
          token: res.token,
        })
      );

      toast({ title: "Welcome back!", description: "Successfully signed in to your workspace." });
      navigate("/modules");
    } catch (err: unknown) {
      const error = err as { data?: { message?: string } };
      const msg = error?.data?.message || "Invalid email or password. Please try again.";
      setErrorMessage(msg);
      toast({ title: "Login failed", description: msg, variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen w-full grid lg:grid-cols-12 bg-background text-foreground">
      {/* Left Brand Showcase Panel (Desktop) */}
      <div className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#240a10] via-[#4a1520] to-[#17060a] p-10 xl:p-14 text-white">
        {/* Ambient Decorative Glows */}
        <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-amber-500/15 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-0 h-[28rem] w-[28rem] rounded-full bg-rose-500/20 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.8) 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />

        {/* Top Brand Header */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-1.5 shadow-lg flex items-center justify-center">
              <img
                src={logo}
                alt="Tissa Village Logo"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-white block leading-none">
                Tissa Village
              </span>
              <span className="text-xs text-amber-200/80 font-medium tracking-wider uppercase mt-1 block">
                Village Bar &amp; Wine Store
              </span>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 px-3 py-1 text-xs font-medium text-amber-200">
            <Sparkles className="h-3.5 w-3.5" />
            v{APP_VERSION}
          </span>
        </div>

        {/* Center Hero Content */}
        <div className="relative z-10 my-auto max-w-xl space-y-8 py-12">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/10 border border-amber-300/20 px-3.5 py-1.5 text-xs font-medium text-amber-200">
              <ShieldCheck className="h-3.5 w-3.5 text-amber-300" />
              Enterprise POS &amp; Sales Force Automation
            </div>
            <h1 className="text-4xl xl:text-5xl font-bold tracking-tight leading-[1.12] text-white">
              Elevate your cellar,{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-300 to-yellow-200">
                streamline every pour.
              </span>
            </h1>
            <p className="text-base xl:text-lg text-white/75 leading-relaxed">
              Manage inventory, fast counter billing, bottle returns, and real-time sales analytics
              from one unified platform built for modern hospitality.
            </p>
          </div>

          {/* Feature Highlights */}
          <div className="grid sm:grid-cols-2 gap-4 pt-2">
            <div className="rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/10 p-4 transition-colors hover:bg-white/[0.09]">
              <div className="h-9 w-9 rounded-xl bg-amber-400/15 border border-amber-300/20 flex items-center justify-center mb-3">
                <ShoppingBag className="h-4 w-4 text-amber-300" />
              </div>
              <h3 className="font-semibold text-sm text-white">Fast POS Billing</h3>
              <p className="text-xs text-white/65 mt-1 leading-relaxed">
                Barcode scanning, shot bottles, and instant thermal receipt printing.
              </p>
            </div>

            <div className="rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/10 p-4 transition-colors hover:bg-white/[0.09]">
              <div className="h-9 w-9 rounded-xl bg-rose-400/15 border border-rose-300/20 flex items-center justify-center mb-3">
                <BarChart3 className="h-4 w-4 text-rose-200" />
              </div>
              <h3 className="font-semibold text-sm text-white">Live SFA Insights</h3>
              <p className="text-xs text-white/65 mt-1 leading-relaxed">
                Track stock levels, supplier invoices, and daily revenue summaries.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Footer */}
        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-6 text-xs text-white/60">
          <span>&copy; {new Date().getFullYear()} Tissa Village. All rights reserved.</span>
          <span>Powered by Wrenix Pvt Ltd</span>
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="relative lg:col-span-6 xl:col-span-5 flex flex-col justify-between p-6 sm:p-10 md:p-12 bg-gradient-to-b from-background via-background to-secondary/25">
        {/* Subtle Mobile Ambient Glow */}
        <div className="pointer-events-none absolute top-0 inset-x-0 h-48 bg-gradient-to-b from-primary/5 to-transparent lg:hidden" />

        {/* Top Bar (Mobile Brand + Version) */}
        <div className="relative z-10 flex items-center justify-between lg:justify-end">
          <div className="flex items-center gap-3 lg:hidden">
            <div className="h-10 w-10 rounded-xl bg-card border shadow-sm p-1 flex items-center justify-center">
              <img
                src={logo}
                alt="Tissa Village Logo"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <span className="font-bold text-base text-foreground block leading-none">
                Tissa Village
              </span>
              <span className="text-[11px] text-muted-foreground">Village Bar System</span>
            </div>
          </div>

          <span className="inline-flex items-center rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm">
            Version {APP_VERSION}
          </span>
        </div>

        {/* Main Form Container */}
        <div className="relative z-10 mx-auto w-full max-w-[400px] my-auto py-8">
          <div className="rounded-2xl border bg-card/95 backdrop-blur-sm p-6 sm:p-8 shadow-xl shadow-black/[0.04] space-y-6">
            {/* Heading */}
            <div className="space-y-2 text-center sm:text-left">
              <div className="hidden sm:inline-flex lg:hidden items-center justify-center w-14 h-14 rounded-2xl bg-primary/10 border border-primary/15 mb-2">
                <img src={logo} alt="Village Bar Logo" className="w-10 h-10 object-contain" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                Welcome back
              </h2>
              <p className="text-sm text-muted-foreground">
                Sign in with your account credentials to continue.
              </p>
            </div>

            {/* Inline Error Alert */}
            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-xs sm:text-sm text-destructive animate-in fade-in-0 slide-in-from-top-1 duration-200"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium">
                  Email address
                </Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@tissavillage.com"
                    className="h-11 pl-10 rounded-xl bg-background/60 transition-colors focus-visible:bg-background"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    disabled={isLoading}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-sm font-medium">
                    Password
                  </Label>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className="h-11 pl-10 pr-10 rounded-xl bg-background/60 transition-colors focus-visible:bg-background"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    disabled={isLoading}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    tabIndex={0}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="remember-email"
                    checked={rememberEmail}
                    onCheckedChange={(checked) => setRememberEmail(checked === true)}
                    disabled={isLoading}
                  />
                  <Label
                    htmlFor="remember-email"
                    className="text-xs sm:text-sm font-normal text-muted-foreground cursor-pointer select-none"
                  >
                    Remember my email
                  </Label>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-11 rounded-xl font-semibold text-sm shadow-md shadow-primary/20 transition-all hover:shadow-lg hover:shadow-primary/25 active:scale-[0.99]"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing In...
                  </>
                ) : (
                  <>
                    Sign In
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          </div>
        </div>

        {/* Bottom Mobile/Form Footer */}
        <div className="relative z-10 text-center text-xs text-muted-foreground space-y-1">
          <p>
            Tissa Village Management System &bull;{" "}
            <span className="font-medium text-foreground/80">v{APP_VERSION}</span>
          </p>
          <p className="lg:hidden">Powered by Wrenix Pvt Ltd</p>
        </div>
      </div>
    </div>
  );
};

export default Auth;
