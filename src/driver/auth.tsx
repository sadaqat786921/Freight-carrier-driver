import { useEffect, useRef, useState, type ReactNode } from "react"
import { useNavigate } from "react-router"
import { AlarmClock, CircleDot as Steering, ArrowLeft, ArrowRight, Camera, Check, CheckCircle2, Eye, EyeOff, IdCard, MessageCircle, Route, ShieldCheck, Smartphone } from "lucide-react"
import Logo from "@/components/common/Logo"
import { Btn, Field, HomeIndicator, Note, StatusBar, inputCls } from "@/mobile/kit"
import cn from "@/utils/cn"

const CODE = "482193"

export function Splash() {
  const go = useNavigate()
  useEffect(() => { const t = window.setTimeout(() => go("/welcome", { replace: true }), 1600); return () => window.clearTimeout(t) }, [go])
  return (
    <div onClick={() => go("/welcome")} className="flex h-full flex-col bg-[#315BEA] text-white">
      <StatusBar dark />
      <div className="flex flex-1 flex-col items-center justify-center">
        <span className="grid size-20 place-items-center rounded-[26px] bg-white/15 ring-1 ring-white/25"><Steering size={38} /></span>
        <div className="mt-5"><Logo /></div>
        <span className="mt-4 text-[13px] font-medium text-white/70">Driver App</span>
      </div>
      <HomeIndicator dark />
    </div>
  )
}

const SLIDES = [
  { icon: Route, title: ["Your trip, ", "step by step"], text: "Pickup, photos, CMR, drive and proof of delivery. One clear button at a time." },
  { icon: AlarmClock, title: ["Rest safely, ", "we’ll wake you"], text: "Set a sleep, food or washroom break. If you miss the alarm, the EXTRIA AI calls you." },
  { icon: MessageCircle, title: ["Everyone ", "stays informed"], text: "Your breaks and the new arrival time go to the Transport Room by themselves." },
]
export function Onboarding() {
  const go = useNavigate()
  const [i, setI] = useState(0)
  const s = SLIDES[i]
  return (
    <div className="flex h-full flex-col bg-white">
      <StatusBar />
      <div className="flex h-12 items-center justify-end px-6"><button onClick={() => go("/login")} className="text-[14px] font-semibold text-[#315BEA]">Skip</button></div>
      <div className="mx-5 grid h-[330px] place-items-center rounded-[32px] bg-gradient-to-b from-[#EEF2FF] to-white">
        <span className="relative grid size-40 place-items-center rounded-full bg-white shadow-[0_20px_40px_-20px_rgba(49,91,234,0.5)]"><span className="absolute inset-4 rounded-full bg-[#EEF2FF]" /><s.icon size={64} className="relative text-[#315BEA]" /></span>
      </div>
      <div className="flex-1 px-8 pt-10 text-center">
        <h1 className="text-[28px] font-extrabold leading-tight text-[#0B1020]">{s.title[0]}<span className="text-[#315BEA]">{s.title[1]}</span></h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[#7A8399]">{s.text}</p>
      </div>
      <div className="flex items-center justify-between px-6 pb-4">
        {i > 0 ? <button aria-label="Previous" onClick={() => setI(i - 1)} className="grid size-14 place-items-center rounded-full border border-[#E3E7F0]"><ArrowLeft size={20} /></button> : <span className="size-14" />}
        <div className="flex gap-1.5">{SLIDES.map((_, k) => <span key={k} className={cn("h-2 rounded-full", k === i ? "w-6 bg-[#315BEA]" : "w-2 bg-[#D5DCEF]")} />)}</div>
        <button aria-label="Next" onClick={() => (i < 2 ? setI(i + 1) : go("/login"))} className="grid size-14 place-items-center rounded-full bg-[#315BEA] text-white shadow-lg"><ArrowRight size={20} /></button>
      </div>
      <HomeIndicator />
    </div>
  )
}

export function CodeBoxes({ onDone, to }: { onDone: () => void; to: string }) {
  const [v, setV] = useState("")
  const [err, setErr] = useState("")
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { ref.current?.focus() }, [])
  return (
    <div>
      <p className="mb-4 text-[13px] text-[#7A8399]">We sent a 6-digit code to {to}. Demo code: <b className="text-[#0B1020]">{CODE}</b></p>
      <label className="relative block">
        <input ref={ref} aria-label="Security code" inputMode="numeric" maxLength={6} value={v}
          onChange={(e) => { const x = e.target.value.replace(/\D/g, "").slice(0, 6); setV(x); setErr(""); if (x.length === 6) { if (x === CODE) onDone(); else setErr("That code is not right. Please try again.") } }}
          className="absolute inset-0 opacity-0" />
        <div className="flex justify-between gap-2">{Array.from({ length: 6 }, (_, k) => <span key={k} className={cn("grid h-14 flex-1 place-items-center rounded-2xl border text-[22px] font-bold", v.length === k ? "border-[#315BEA] bg-white" : "border-[#E8EBF3] bg-[#F7F8FB]", err && "border-[#EF4444]")}>{v[k] || ""}</span>)}</div>
      </label>
      {err && <p className="mt-3 text-[13px] font-semibold text-[#DC2626]">{err}</p>}
      <button onClick={() => { setV(""); setErr("") }} className="mt-4 text-[13px] font-semibold text-[#315BEA]">Send the code again</button>
    </div>
  )
}

function AuthPage({ title, sub, children, back, bottom }: { title: string; sub: string; children: ReactNode; back?: () => void; bottom?: ReactNode }) {
  return (
    <div className="flex h-full flex-col bg-white">
      <StatusBar />
      <div className="h-12 px-5">{back && <button aria-label="Go back" onClick={back} className="grid size-10 place-items-center rounded-full border border-[#E8EBF3]"><ArrowLeft size={18} /></button>}</div>
      <div className="flex-1 overflow-y-auto px-6 pb-6">
        <div className="mb-7 mt-2 text-center"><h1 className="text-[26px] font-extrabold text-[#0B1020]">{title}</h1><p className="mx-auto mt-2 max-w-[290px] text-[14px] leading-relaxed text-[#7A8399]">{sub}</p></div>
        {children}
      </div>
      {bottom && <div className="px-6 pb-2">{bottom}</div>}
      <HomeIndicator />
    </div>
  )
}

export function SignIn() {
  const go = useNavigate()
  const [phone, setPhone] = useState("+34 611 204 118")
  const [pw, setPw] = useState("")
  const [show, setShow] = useState(false)
  const [err, setErr] = useState("")
  const [code, setCode] = useState(false)
  if (code) return <AuthPage title="Check your phone" sub="For your safety we send a code each time you sign in." back={() => setCode(false)}><CodeBoxes to={phone} onDone={() => go("/home", { replace: true })} /></AuthPage>
  return (
    <AuthPage title="Hi, welcome back" sub="Sign in with the mobile number your company added." back={() => go("/welcome")}
      bottom={<><Btn className="w-full" onClick={() => (pw.length < 4 ? setErr("Please enter your password.") : setCode(true))}>Sign In</Btn><p className="mt-4 text-center text-[13px] text-[#7A8399]">Got an invite by SMS? <button onClick={() => go("/setup")} className="font-semibold text-[#315BEA]">Set up your account</button></p></>}>
      <div className="flex flex-col gap-4">
        <Field label="Mobile number"><input className={inputCls} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
        <Field label="Password">
          <span className="relative block"><input className={inputCls + " pr-12"} type={show ? "text" : "password"} value={pw} onChange={(e) => { setPw(e.target.value); setErr("") }} placeholder="Your password" />
            <button aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)} className="absolute right-3 top-3 text-[#7A8399]">{show ? <EyeOff size={20} /> : <Eye size={20} />}</button></span>
        </Field>
        {err && <p className="-mt-2 text-[13px] font-semibold text-[#DC2626]">{err}</p>}
        <button onClick={() => go("/forgot")} className="self-end text-[13px] font-semibold text-[#315BEA]">Forgot password?</button>
      </div>
    </AuthPage>
  )
}

export function Forgot() {
  const go = useNavigate()
  const [step, setStep] = useState(0)
  const [pw, setPw] = useState("")
  if (step === 2) return <AuthPage title="Password changed" sub="You can sign in with your new password." bottom={<Btn className="w-full" onClick={() => go("/login")}>Back to Sign In</Btn>}><div className="grid place-items-center pt-6"><span className="grid size-24 place-items-center rounded-full bg-[#E9F8EF] text-[#16A34A]"><CheckCircle2 size={44} /></span></div></AuthPage>
  if (step === 1) return <AuthPage title="New password" sub="At least 8 characters." back={() => setStep(0)} bottom={<Btn className="w-full" disabled={pw.length < 8} onClick={() => setStep(2)}>Save New Password</Btn>}><Field label="New password"><input className={inputCls} type="password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field></AuthPage>
  return <AuthPage title="Reset password" sub="We send a code to your mobile number." back={() => go("/login")}><CodeBoxes to="+34 611 •• •• 18" onDone={() => setStep(1)} /></AuthPage>
}

/** From the SMS invite: password, licence photos, ID and selfie, then EXTRIA checks. */
export function Setup() {
  const go = useNavigate()
  const [step, setStep] = useState(0)
  const [pw, setPw] = useState("")
  const [code, setCode] = useState(false)
  const [lic, setLic] = useState<string[]>([])
  const [idp, setIdp] = useState<string[]>([])
  useEffect(() => { if (step === 4) { const t = window.setTimeout(() => setStep(5), 2000); return () => window.clearTimeout(t) } }, [step])
  const steps = ["Password", "Driving licence", "ID and selfie"]
  const head = step >= 1 && step <= 3 && (
    <div className="mb-6"><div className="flex gap-1.5">{steps.map((_, k) => <span key={k} className={cn("h-1.5 flex-1 rounded-full", k + 1 < step ? "bg-[#16A34A]" : k + 1 === step ? "bg-[#315BEA]" : "bg-[#E8EBF3]")} />)}</div><p className="mt-2 text-[12px] font-semibold text-[#7A8399]">Step {step} of 3 · <span className="text-[#0B1020]">{steps[step - 1]}</span></p></div>
  )
  const Photo = ({ label, list, set }: { label: string; list: string[]; set: (x: string[]) => void }) => {
    const done = list.includes(label)
    return (
      <button onClick={() => set(done ? list : [...list, label])} className={cn("flex flex-col items-center justify-center gap-2 rounded-[20px] border-2 border-dashed p-5", done ? "border-[#A7F3D0] bg-[#ECFDF5]" : "border-[#E3E7F0]")}>
        <span className={cn("grid size-12 place-items-center rounded-2xl", done ? "bg-[#D1FAE5] text-[#16A34A]" : "bg-[#EEF2FF] text-[#315BEA]")}>{done ? <Check size={22} /> : <Camera size={22} />}</span>
        <span className="text-[13px] font-semibold text-[#0B1020]">{label}</span><span className="text-[11px] text-[#7A8399]">{done ? "Photo taken" : "Tap to take photo"}</span>
      </button>
    )
  }
  if (step === 0) return (
    <AuthPage title="You’re invited" sub="Iberia Express Cargo S.L. added you as a driver on EXTRIA." back={() => go("/login")} bottom={<Btn className="w-full" onClick={() => setStep(1)}>Start</Btn>}>
      <div className="rounded-[24px] bg-[#F3F6FF] p-5">
        {[[Smartphone, "Set a password", "Your mobile is your login"], [IdCard, "Driving licence", "Front and back photos"], [ShieldCheck, "ID and selfie", "So EXTRIA knows it’s you"]].map(([I, t, d]) => { const Icon = I as typeof Smartphone; return <div key={t as string} className="flex items-center gap-3 py-2.5"><span className="grid size-11 place-items-center rounded-2xl bg-white text-[#315BEA]"><Icon size={20} /></span><div><p className="text-[14px] font-semibold text-[#0B1020]">{t as string}</p><p className="text-[12px] text-[#7A8399]">{d as string}</p></div></div> })}
      </div>
      <p className="mt-4 text-center text-[12px] text-[#7A8399]">Takes about 3 minutes.</p>
    </AuthPage>
  )
  if (step === 1) return (
    <AuthPage title="Create a password" sub="Then confirm the code we send to +34 611 204 118." back={() => setStep(0)} bottom={<Btn className="w-full" disabled={pw.length < 8 || !code} onClick={() => setStep(2)}>Continue</Btn>}>
      {head}
      <Field label="Password" hint="At least 8 characters"><input className={inputCls} type="password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
      <div className="mt-5">{code ? <Note tone="green">Mobile number checked.</Note> : <CodeBoxes to="+34 611 204 118" onDone={() => setCode(true)} />}</div>
    </AuthPage>
  )
  if (step === 2) return (
    <AuthPage title="Your driving licence" sub="Clear photos, all four corners visible." back={() => setStep(1)} bottom={<Btn className="w-full" disabled={lic.length < 2} onClick={() => setStep(3)}>Continue</Btn>}>
      {head}<div className="grid grid-cols-2 gap-3"><Photo label="Front" list={lic} set={setLic} /><Photo label="Back" list={lic} set={setLic} /></div>
    </AuthPage>
  )
  if (step === 3) return (
    <AuthPage title="ID and selfie" sub="Your ID card or passport, then a selfie." back={() => setStep(2)} bottom={<Btn className="w-full" disabled={idp.length < 2} onClick={() => setStep(4)}>Send for Checking</Btn>}>
      {head}<div className="grid grid-cols-2 gap-3"><Photo label="ID card" list={idp} set={setIdp} /><Photo label="Selfie" list={idp} set={setIdp} /></div>
    </AuthPage>
  )
  if (step === 4) return <AuthPage title="Checking your papers" sub="EXTRIA is checking your licence and ID."><div className="grid place-items-center pt-10"><span className="size-16 animate-spin rounded-full border-4 border-[#315BEA] border-t-transparent" /></div></AuthPage>
  return (
    <AuthPage title="You’re ready to drive" sub="Your company can now give you jobs." bottom={<Btn className="w-full" onClick={() => go("/home", { replace: true })}>Go to Home</Btn>}>
      <div className="grid place-items-center pt-4"><span className="grid size-24 place-items-center rounded-full bg-[#E9F8EF] text-[#16A34A]"><CheckCircle2 size={48} /></span></div>
    </AuthPage>
  )
}
