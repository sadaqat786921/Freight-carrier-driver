import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react"
import { Outlet, useLocation, useNavigate } from "react-router"
import { AlarmClock, Bath, Bed, Briefcase, Coffee, Fuel, Home, MessageCircle, Mic, MicOff, Phone, PhoneOff, ShieldAlert, Sparkles, User, Utensils } from "lucide-react"
import { BREAK_INFO, driverStore, endBreak, escalate, extendBreak, len, now, remindLater, saveCall, setAlarm, skipPlan, startBreak, useDriver, type BreakKind } from "@/driver/store"
import { Avatar, HomeIndicator, StatusBar, ToastHost, toast } from "@/mobile/kit"
import cn from "@/utils/cn"

export const KIND_ICON: Record<BreakKind, typeof Bed> = { Sleep: Bed, Rest: Coffee, Food: Utensils, Washroom: Bath, Fuel: Fuel }
export function KindIcon({ kind, size = 20, className }: { kind: BreakKind; size?: number; className?: string }) {
  const I = KIND_ICON[kind]
  return <I size={size} className={className} />
}
export function KindBadge({ kind, size = 44 }: { kind: BreakKind; size?: number }) {
  const i = BREAK_INFO[kind]
  return <span style={{ width: size, height: size, background: i.soft, color: i.color }} className="grid shrink-0 place-items-center rounded-2xl"><KindIcon kind={kind} size={size * 0.45} /></span>
}

/* ============================== Phone frame + timers ============================== */
export function Frame() {
  const [small, setSmall] = useState(() => typeof window !== "undefined" && window.innerWidth < 480)
  useEffect(() => { const f = () => setSmall(window.innerWidth < 480); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f) }, [])
  useBreakClock()
  const phone = (
    <div className={cn("relative overflow-hidden bg-white", small ? "h-[100dvh] w-full" : "h-[812px] w-[375px] rounded-[44px] shadow-[0_40px_80px_-30px_rgba(11,16,32,0.45),0_0_0_10px_#0B1020]")}>
      <Outlet />
      <AlarmLayer />
      <CallScreen />
      <ToastHost />
    </div>
  )
  if (small) return phone
  return <div className="flex min-h-screen items-center justify-center bg-[#E9ECF5] py-10">{phone}</div>
}

/** Checks every second: break over → alarm; no answer → AI call; still no answer → tell the company. */
function useBreakClock() {
  useEffect(() => {
    const t = window.setInterval(() => {
      const s = driverStore.get()
      const a = s.alarm
      const b = s.breaks.find((x) => x.id === s.onBreak)
      if (a.type === "none" && b?.endsAt && Date.now() >= b.endsAt) return setAlarm({ type: "ringing", breakId: b.id, since: Date.now() })
      if (a.type === "ringing" && Date.now() - a.since >= s.settings.aiAfter * 1000) return s.settings.aiCall ? setAlarm({ type: "ai-call", breakId: a.breakId, since: Date.now(), answered: false }) : escalate(a.breakId)
      if (a.type === "ai-call" && !a.answered && Date.now() - a.since >= 25000) return escalate(a.breakId)
      if (a.type === "none" && !s.onBreak) {
        const due = s.breaks.find((x) => x.status === "Planned" && x.remindAt && Date.now() >= x.remindAt)
        if (due) setAlarm({ type: "reminder", breakId: due.id })
      }
    }, 1000)
    return () => window.clearInterval(t)
  }, [])
}

const useTick = () => { const [, set] = useState(0); useEffect(() => { const i = window.setInterval(() => set((n) => n + 1), 1000); return () => window.clearInterval(i) }, []) }
const mmss = (n: number) => `${Math.floor(n / 60)}:${String(Math.max(0, n) % 60).padStart(2, "0")}`

/* ============================== Alarm, AI wake-up call, company told, reminder ============================== */
function AlarmLayer() {
  const s = useDriver()
  const go = useNavigate()
  useTick()
  const a = s.alarm
  if (a.type === "none") return null
  const b = s.breaks.find((x) => x.id === a.breakId)
  if (!b) return null
  const info = BREAK_INFO[b.kind]

  if (a.type === "reminder") return (
    <div className="absolute inset-0 z-[58] flex flex-col bg-white">
      <StatusBar />
      <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
        <span className="relative grid size-28 place-items-center rounded-full" style={{ background: info.soft, color: info.color }}><span className="absolute inset-0 animate-ping rounded-full opacity-30" style={{ background: info.soft }} /><KindIcon kind={b.kind} size={46} /></span>
        <p className="mt-6 text-[13px] font-semibold uppercase tracking-wide text-[#7A8399]">Reminder · {b.start}</p>
        <h2 className="mt-2 text-[26px] font-extrabold leading-tight text-[#0B1020]">Time for your {b.kind.toLowerCase()} break</h2>
        <p className="mt-2 text-[14px] text-[#7A8399]">{len(b.minutes)} · {b.place}. Stop when it is safe.</p>
      </div>
      <div className="flex flex-col gap-3 px-6 pb-4">
        <button onClick={() => { startBreak(b.kind, b.minutes, b.place, b.id); go("/break") }} className="h-14 rounded-full bg-[#315BEA] text-[16px] font-bold text-white">Start Break Now</button>
        <div className="flex gap-3">
          <button onClick={() => { remindLater(b.id, 15); toast("I’ll remind you in 15 minutes") }} className="h-12 flex-1 rounded-full border border-[#DDE2EE] text-[14px] font-semibold text-[#0B1020]">In 15 min</button>
          <button onClick={() => { skipPlan(b.id); toast("Break skipped") }} className="h-12 flex-1 rounded-full bg-[#F1F3F8] text-[14px] font-semibold text-[#5B6478]">Skip</button>
        </div>
      </div>
      <HomeIndicator />
    </div>
  )

  if (a.type === "ringing") {
    const left = s.settings.aiAfter - Math.floor((Date.now() - a.since) / 1000)
    return (
      <div className="absolute inset-0 z-[58] flex flex-col bg-gradient-to-b from-[#1E1B4B] via-[#312E81] to-[#0B1020] text-white">
        <StatusBar dark />
        <div className="flex flex-1 flex-col items-center px-8 pt-12 text-center">
          <p className="text-[64px] font-extralight leading-none tracking-tight">{now()}</p>
          <div className="relative mt-10 grid size-32 place-items-center">
            <span className="absolute inset-0 animate-ping rounded-full bg-white/15" />
            <span className="absolute inset-3 rounded-full bg-white/10" />
            <AlarmClock size={56} className="relative animate-[wiggle_0.4s_ease-in-out_infinite]" />
          </div>
          <h2 className="mt-8 text-[26px] font-extrabold leading-tight">Time to get back on the road</h2>
          <p className="mt-2 text-[14px] text-white/70">Your {b.kind.toLowerCase()} break of {len(b.minutes)} is over.</p>
          <p className="mt-6 flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-[12px] text-white/85"><Sparkles size={14} /> No answer in {mmss(left)}: the EXTRIA AI will call you</p>
        </div>
        <div className="flex flex-col gap-3 px-6 pb-4">
          <button onClick={() => { endBreak("Alarm"); toast("Drive safely. Everyone has been told.") }} className="h-16 rounded-full bg-white text-[18px] font-extrabold text-[#1E1B4B]">I’m Awake</button>
          <button disabled={b.snoozes >= 2} onClick={() => { extendBreak(10, "Snooze"); toast("Alarm in 10 minutes. Arrival time updated.") }} className="h-12 rounded-full bg-white/10 text-[15px] font-semibold disabled:opacity-40">{b.snoozes >= 2 ? "No more snoozes" : `Snooze 10 min (${2 - b.snoozes} left)`}</button>
        </div>
        <HomeIndicator dark />
      </div>
    )
  }

  if (a.type === "ai-call") {
    const secs = Math.floor((Date.now() - a.since) / 1000)
    const job = s.jobs.find((j) => j.id === b.jobId)
    const finish = (awake: boolean) => {
      saveCall({ dir: "Incoming", who: "EXTRIA AI · Wake-up call", topic: "Wake-up after break", ref: job?.ref || "", length: mmss(Math.max(secs, 8)), when: `Today ${now()}`,
        summary: awake ? `${s.me.first}'s ${b.kind.toLowerCase()} break ended and he did not answer the alarm. The EXTRIA AI called and he confirmed he is awake and ready to drive.` : `${s.me.first} answered the wake-up call and asked for 15 more minutes. The arrival time was updated.`,
        lines: [["System", "This call is recorded."], ["EXTRIA AI", `Hello ${s.me.first}, this is the EXTRIA assistant. Your break has ended. Are you awake and ready to drive?`], ["You", awake ? "Yes, I’m awake." : "I need 15 more minutes."], ["EXTRIA AI", awake ? "Thank you. I’ve told everyone you are back on the road. Drive safely." : "OK. I’ll call again in 15 minutes and update the arrival time."]] })
      if (awake) { endBreak("EXTRIA AI call"); toast("Drive safely. Everyone has been told.") } else { extendBreak(15, "Asked the AI for more time"); toast("15 more minutes. Arrival time updated.") }
    }
    return (
      <div className="absolute inset-0 z-[59] flex flex-col bg-gradient-to-b from-[#1B2A6B] to-[#0B1020] text-white">
        <StatusBar dark />
        <div className="flex flex-1 flex-col items-center px-8 pt-16 text-center">
          <span className="relative grid size-24 place-items-center rounded-full bg-[#315BEA]">{!a.answered && <span className="absolute inset-0 animate-ping rounded-full bg-[#315BEA]/50" />}<Sparkles size={40} className="relative" /></span>
          <p className="mt-6 text-[24px] font-bold">EXTRIA AI</p>
          <p className="mt-1 text-[14px] text-white/60">Wake-up call{job ? ` · ${job.ref}` : ""}</p>
          <p className="mt-4 text-[15px] font-semibold">{a.answered ? mmss(secs) : "Incoming call…"}</p>
          <p className="mt-6 rounded-full bg-white/10 px-4 py-1.5 text-[12px] text-white/80"><span className="text-[#F87171]">●</span> This call is recorded</p>
          {a.answered && <div className="mt-8 w-full rounded-3xl bg-white/10 p-4 text-left text-[14px] leading-relaxed">“Hello {s.me.first}, this is the EXTRIA assistant. Your {b.kind.toLowerCase()} break has ended. Are you awake and ready to drive?”</div>}
          {!a.answered && <p className="mt-8 text-[12px] text-white/50">If you don’t answer, {s.me.companyContact} and EXTRIA will be told.</p>}
        </div>
        {a.answered ? (
          <div className="flex flex-col gap-3 px-6 pb-4">
            <button onClick={() => finish(true)} className="h-14 rounded-full bg-[#16A34A] text-[16px] font-bold">Yes, I’m Awake</button>
            <button onClick={() => finish(false)} className="h-12 rounded-full bg-white/10 text-[15px] font-semibold">I Need 15 More Minutes</button>
          </div>
        ) : (
          <div className="flex items-start justify-center gap-16 pb-8">
            <div className="flex flex-col items-center gap-2"><button aria-label="Decline call" onClick={() => escalate(b.id)} className="grid size-18 size-[72px] place-items-center rounded-full bg-[#EF4444]"><PhoneOff size={28} /></button><span className="text-[12px] text-white/70">Decline</span></div>
            <div className="flex flex-col items-center gap-2"><button aria-label="Answer call" onClick={() => setAlarm({ ...a, answered: true, since: Date.now() })} className="grid size-[72px] animate-bounce place-items-center rounded-full bg-[#16A34A]"><Phone size={28} /></button><span className="text-[12px] text-white/70">Answer</span></div>
          </div>
        )}
        <HomeIndicator dark />
      </div>
    )
  }

  /* escalated */
  return (
    <div className="absolute inset-0 z-[58] flex flex-col bg-white">
      <StatusBar />
      <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
        <span className="grid size-24 place-items-center rounded-full bg-[#FDECEC] text-[#DC2626]"><ShieldAlert size={44} /></span>
        <h2 className="mt-6 text-[24px] font-extrabold leading-tight text-[#0B1020]">We couldn’t wake you</h2>
        <p className="mt-2 text-[14px] leading-relaxed text-[#7A8399]">You didn’t answer the alarm or the EXTRIA AI call. For your safety, <b className="text-[#0B1020]">{s.me.companyContact}</b> (your company) and <b className="text-[#0B1020]">EXTRIA Dispatch</b> have been told and will call you.</p>
        <div className="mt-6 w-full rounded-2xl bg-[#F6F7FB] p-4 text-left text-[13px] text-[#5B6478]">The Transport Room shows this message so the customer knows the delivery may be later.</div>
      </div>
      <div className="flex flex-col gap-3 px-6 pb-4">
        <button onClick={() => { endBreak("After the company was told"); toast("Glad you’re OK. Everyone has been told.") }} className="h-14 rounded-full bg-[#315BEA] text-[16px] font-bold text-white">I’m Awake Now</button>
        <button onClick={() => callTo(s.me.companyContact, "I missed the wake-up alarm", "")} className="h-12 rounded-full border border-[#DDE2EE] text-[15px] font-semibold text-[#0B1020]">Call {s.me.companyContact}</button>
      </div>
      <HomeIndicator />
    </div>
  )
}

/* ============================== Calls: EXTRIA or your company (never the customer) ============================== */
type Live = { to: string; topic: string; ref: string; started: number; muted: boolean }
let live: Live | null = null
const lsubs = new Set<() => void>()
const setLive = (l: Live | null) => { live = l; lsubs.forEach((f) => f()) }
const useLive = () => useSyncExternalStore((f) => { lsubs.add(f); return () => { lsubs.delete(f) } }, () => live)
export const callTo = (to: string, topic = "General question", ref = "") => setLive({ to, topic, ref, started: Date.now(), muted: false })
export const callExtria = (topic?: string, ref?: string) => callTo("EXTRIA", topic, ref)

function CallScreen() {
  const c = useLive()
  const go = useNavigate()
  const s = useDriver()
  useTick()
  if (!c) return null
  const secs = Math.max(0, Math.floor((Date.now() - c.started) / 1000))
  const on = secs >= 3
  const ext = c.to === "EXTRIA"
  const end = () => {
    const id = saveCall({ dir: on ? "Outgoing" : "Missed", who: ext ? (on ? "Raúl Campos · EXTRIA Dispatch" : "EXTRIA Support") : `${c.to} · Iberia Express`, topic: c.topic, ref: c.ref, length: on ? mmss(Math.max(secs, 1)) : "0:00", when: `Today ${now()}`,
      summary: on ? `You called ${ext ? "EXTRIA" : c.to}${c.ref ? ` about ${c.ref}` : ""}: ${c.topic.toLowerCase()}. The AI adds the full summary when the transcript is ready.` : "Nobody answered. They will call you back.",
      lines: on ? [["System", "This call is recorded."], [ext ? "EXTRIA" : c.to.split(" ")[0], `Hello ${s.me.first}, go ahead.`], ["You", c.topic]] : [] })
    setLive(null)
    go(`/calls/${id}`)
  }
  return (
    <div className="absolute inset-0 z-[60] flex flex-col bg-gradient-to-b from-[#1B2A6B] to-[#0B1020] text-white">
      <StatusBar dark />
      <div className="flex flex-1 flex-col items-center px-8 pt-16 text-center">
        {ext ? <span className="grid size-24 place-items-center rounded-full bg-[#315BEA] text-3xl font-extrabold">EX</span> : <Avatar name={c.to} size={96} className="bg-white/15 text-white" />}
        <p className="mt-6 text-[24px] font-bold">{ext ? "EXTRIA team" : c.to}</p>
        <p className="mt-1 text-[14px] text-white/60">{ext ? "Support & dispatch" : "Your company"}{c.ref ? ` · ${c.ref}` : ""}</p>
        <p className="mt-4 text-[15px] font-semibold">{on ? mmss(secs) : "Calling…"}</p>
        <p className="mt-6 rounded-full bg-white/10 px-4 py-1.5 text-[12px] text-white/80"><span className="text-[#F87171]">●</span> This call is recorded</p>
        <p className="mt-3 text-[12px] text-white/50">{c.topic}</p>
      </div>
      <div className="flex items-center justify-center gap-8 pb-10">
        <button aria-label={c.muted ? "Unmute" : "Mute"} onClick={() => setLive({ ...c, muted: !c.muted })} className={cn("grid size-16 place-items-center rounded-full", c.muted ? "bg-white text-[#0B1020]" : "bg-white/10")}>{c.muted ? <MicOff size={24} /> : <Mic size={24} />}</button>
        <button aria-label="End call" onClick={end} className="grid size-20 place-items-center rounded-full bg-[#EF4444] shadow-lg"><PhoneOff size={30} /></button>
      </div>
      <HomeIndicator dark />
    </div>
  )
}

/* ============================== Bottom tab bar ============================== */
export function TabBar() {
  const go = useNavigate()
  const loc = useLocation()
  const s = useDriver()
  const on = (to: string) => loc.pathname === to || loc.pathname.startsWith(to + "/")
  const Tab = ({ to, label, icon: Icon, badge = 0 }: { to: string; label: string; icon: typeof Home; badge?: number }) => (
    <button onClick={() => go(to)} className={cn("relative flex flex-1 flex-col items-center gap-1 py-1 text-[11px] font-semibold", on(to) ? "text-[#315BEA]" : "text-[#9AA2B5]")}>
      <span className={cn("grid h-8 w-12 place-items-center rounded-full", on(to) && "bg-[#EEF2FF]")}><Icon size={20} strokeWidth={on(to) ? 2.4 : 2} /></span>
      {label}
      {badge > 0 && <span className="absolute right-[calc(50%-22px)] top-0 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#EF4444] px-1 text-[10px] font-bold text-white ring-2 ring-white">{badge}</span>}
    </button>
  )
  const brk = !!s.onBreak
  return (
    <div className="relative shrink-0 border-t border-[#EEF0F6] bg-white">
      <div className="flex px-2 pt-2">
        <Tab to="/home" label="Home" icon={Home} />
        <Tab to="/jobs" label="Jobs" icon={Briefcase} badge={s.jobs.filter((j) => j.day === "Today" && j.stage !== "Delivered").length} />
        <div className="flex flex-1 flex-col items-center">
          <button aria-label="Break" onClick={() => go("/break")} className={cn("-mt-7 grid size-[60px] place-items-center rounded-full text-white shadow-[0_10px_24px_-8px_rgba(49,91,234,0.8)] ring-4 ring-white", brk ? "bg-[#4F46E5]" : "bg-[#315BEA]")}>{brk ? <Bed size={24} /> : <Coffee size={24} />}</button>
          <span className={cn("mt-1 text-[11px] font-semibold", on("/break") ? "text-[#315BEA]" : "text-[#9AA2B5]")}>{brk ? "On break" : "Break"}</span>
        </div>
        <Tab to="/room" label="Room" icon={MessageCircle} badge={s.jobs.reduce((n, j) => n + j.unread, 0)} />
        <Tab to="/me" label="Me" icon={User} />
      </div>
      <HomeIndicator />
    </div>
  )
}

export const Pill = ({ children, className }: { children: ReactNode; className?: string }) => <span className={cn("inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold", className)}>{children}</span>
