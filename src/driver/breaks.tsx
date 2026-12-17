import { useEffect, useState } from "react"
import { useNavigate, useSearchParams } from "react-router"
import { AlarmClock, ArrowRight, BellRing, History, MapPin, MessageCircle, PhoneCall, ShieldAlert, Users } from "lucide-react"
import { BREAK_INFO, activeJob, clock, driverStore, endBreak, extendBreak, len, nowMin, plain, planBreak, skipPlan, startBreak, toMin, useDriver, type BreakKind } from "@/driver/store"
import { KindBadge, KindIcon, TabBar } from "@/driver/shell"
import { Btn, Card, Chip, Empty, Kv, Pills, Screen, SectionHead, StatusBar, inputCls, toast } from "@/mobile/kit"
import cn from "@/utils/cn"

const KINDS: BreakKind[] = ["Sleep", "Rest", "Food", "Washroom", "Fuel"]
const PLACES = ["Here, where the van is now", "Next rest area · Área de Montseny (14 km)", "Next fuel station · Repsol AP-7 (22 km)"]

export function BreakPage() {
  const s = useDriver()
  return s.onBreak ? <ActiveBreak /> : <TakeBreak />
}

/* ============================== Take or plan a break ============================== */
function TakeBreak() {
  const go = useNavigate()
  const [qs] = useSearchParams()
  const s = useDriver()
  const job = activeJob(s)
  const [when, setWhen] = useState<"Now" | "Later">(qs.get("later") ? "Later" : "Now")
  const [kind, setKind] = useState<BreakKind>("Sleep")
  const [mins, setMins] = useState<number | "time">(BREAK_INFO.Sleep.def)
  const [wake, setWake] = useState(plain(nowMin() + 360))
  const [at, setAt] = useState(plain(Math.ceil((nowMin() + 60) / 15) * 15))
  const [place, setPlace] = useState(PLACES[0])
  const pick = (k: BreakKind) => { setKind(k); setMins(BREAK_INFO[k].def) }
  const startMin = when === "Now" ? nowMin() : toMin(at)
  const minutes = mins === "time" ? ((toMin(wake) - startMin + 1440) % 1440) || 1440 : mins
  const etaBefore = job ? Math.max(job.etaMin, nowMin()) : 0
  const etaAfter = etaBefore + minutes
  const late = job && etaAfter > job.deliverByMin
  const info = BREAK_INFO[kind]
  const go1 = () => {
    if (when === "Now") { startBreak(kind, minutes, place); toast("Break started. Alarm set and everyone told.") }
    else { planBreak(kind, minutes, place, at); toast(`Reminder set for ${at}`); go("/home") }
  }
  return (
    <Screen title="Take a Break" back={true} canvas right={<button aria-label="Break history" onClick={() => go("/breaks")} className="grid size-10 place-items-center rounded-full border border-[#E8EBF3] bg-white"><History size={17} /></button>}
      bottom={<Btn className="w-full" icon={when === "Now" ? <AlarmClock size={17} /> : <BellRing size={17} />} onClick={go1}>{when === "Now" ? `Start ${info.label} Break` : `Set Reminder for ${at}`}</Btn>} tabs={undefined}>
      <Pills options={["Now", "Later"] as const} value={when} onChange={setWhen} />
      <p className="mt-2 text-[12px] text-[#7A8399]">{when === "Now" ? "Stop the van safely first. The alarm wakes you when the time is up." : "We remind you at the time you choose, so you can plan your stop."}</p>

      <SectionHead title="What kind of break?" />
      <div className="grid grid-cols-5 gap-2">
        {KINDS.map((k) => (
          <button key={k} onClick={() => pick(k)} className={cn("flex flex-col items-center gap-1.5 rounded-[18px] border-2 bg-white py-3", kind === k ? "border-[#315BEA]" : "border-transparent shadow-sm")}>
            <KindBadge kind={k} size={40} /><span className="text-[11px] font-semibold text-[#0B1020]">{BREAK_INFO[k].label}</span>
          </button>
        ))}
      </div>

      <SectionHead title="How long?" />
      <div className="flex flex-wrap gap-2">
        {info.lengths.map((l) => <button key={l} onClick={() => setMins(l)} className={cn("h-10 rounded-full px-4 text-[13px] font-semibold", mins === l ? "bg-[#315BEA] text-white" : "border border-[#E3E7F0] bg-white text-[#5B6478]")}>{len(l)}</button>)}
        <button onClick={() => setMins("time")} className={cn("h-10 rounded-full px-4 text-[13px] font-semibold", mins === "time" ? "bg-[#315BEA] text-white" : "border border-[#E3E7F0] bg-white text-[#5B6478]")}>{kind === "Sleep" ? "Wake me at…" : "Until…"}</button>
      </div>
      {mins === "time" && <label className="mt-3 block"><span className="mb-1.5 block text-[13px] font-semibold text-[#0B1020]">{kind === "Sleep" ? "Wake me at" : "Back on the road at"}</span><input aria-label="Wake-up time" type="time" className={inputCls} value={wake} onChange={(e) => setWake(e.target.value)} /></label>}
      {when === "Later" && <label className="mt-4 block"><span className="mb-1.5 block text-[13px] font-semibold text-[#0B1020]">Remind me at</span><input aria-label="Reminder time" type="time" className={inputCls} value={at} onChange={(e) => setAt(e.target.value)} /></label>}

      <SectionHead title="Where?" />
      <Card className="py-1">
        {PLACES.map((p) => <button key={p} onClick={() => setPlace(p)} className="flex w-full items-center gap-3 border-b border-[#F1F3F8] py-3 text-left last:border-0"><span className={cn("grid size-5 place-items-center rounded-full border-2", place === p ? "border-[#315BEA]" : "border-[#D5DCEF]")}>{place === p && <span className="size-2.5 rounded-full bg-[#315BEA]" />}</span><MapPin size={16} className="text-[#7A8399]" /><span className="text-[13px] text-[#0B1020]">{p}</span></button>)}
      </Card>

      {/* what changes */}
      <div className="mt-5 overflow-hidden rounded-[24px] bg-[#0B1020] text-white">
        <div className="flex items-center gap-3 p-4">
          <span style={{ background: info.color }} className="grid size-11 place-items-center rounded-2xl"><KindIcon kind={kind} size={20} /></span>
          <div className="flex-1"><p className="text-[12px] text-white/60">{when === "Now" ? `Alarm` : `Break ${at}–${plain(startMin + minutes)}`}</p><p className="text-[20px] font-extrabold">{when === "Now" ? clock(nowMin() + minutes) : len(minutes)}</p></div>
          <span className="rounded-full bg-white/10 px-3 py-1 text-[12px] font-semibold">{len(minutes)}</span>
        </div>
        {job && (
          <div className="border-t border-white/10 p-4">
            <p className="text-[12px] text-white/60">{job.ref} · new arrival time</p>
            <div className="mt-1 flex items-center gap-3"><span className="text-[15px] text-white/50 line-through">{clock(etaBefore)}</span><ArrowRight size={16} className="text-white/50" /><span className={cn("text-[20px] font-extrabold", late ? "text-[#FBBF24]" : "text-[#4ADE80]")}>{clock(etaAfter)}</span></div>
            {late && <p className="mt-2 text-[12px] text-[#FCD34D]">After the agreed time ({clock(job.deliverByMin)}). The customer and EXTRIA will be told.</p>}
          </div>
        )}
        <div className="flex items-center gap-2 border-t border-white/10 px-4 py-3 text-[12px] text-white/75"><MessageCircle size={14} /> Shared in the Transport Room with {job?.customer || "the customer"}, Iberia Express and EXTRIA</div>
      </div>

      <SectionHead title="If you don’t wake up" />
      <Card className="py-1">
        {([[AlarmClock, "Loud alarm with snooze", "At the end of the break, twice 10 min snooze at most"], [PhoneCall, `EXTRIA AI calls you`, `If you don’t answer the alarm in ${s.settings.aiAfter} seconds`], [ShieldAlert, `${s.me.companyContact} and EXTRIA are told`, "If you don’t answer the call either"]] as const).map(([I, t, d], i) => (
          <div key={t} className="flex items-center gap-3 border-b border-[#F1F3F8] py-3 last:border-0"><span className="grid size-9 place-items-center rounded-xl bg-[#EEF2FF] text-[12px] font-bold text-[#315BEA]">{i + 1}</span><div className="flex-1"><p className="flex items-center gap-1.5 text-[13px] font-semibold text-[#0B1020]"><I size={14} className="text-[#315BEA]" />{t}</p><p className="text-[12px] text-[#7A8399]">{d}</p></div></div>
        ))}
      </Card>
    </Screen>
  )
}

/* ============================== Break running ============================== */
function ActiveBreak() {
  const go = useNavigate()
  const s = useDriver()
  const b = s.breaks.find((x) => x.id === s.onBreak)!
  const job = s.jobs.find((j) => j.id === b.jobId)
  const [, tick] = useState(0)
  useEffect(() => { const i = window.setInterval(() => tick((n) => n + 1), 1000); return () => window.clearInterval(i) }, [])
  const left = Math.max(0, Math.round(((b.endsAt || 0) - Date.now()) / 1000))
  const total = b.minutes * 60
  const pct = 1 - left / (total || 1)
  const h = Math.floor(left / 3600), m = Math.floor((left % 3600) / 60), sec = left % 60
  const info = BREAK_INFO[b.kind]
  const sleep = b.kind === "Sleep"
  const R = 104, C = 2 * Math.PI * R
  return (
    <div className={cn("flex h-full flex-col text-white", sleep ? "bg-gradient-to-b from-[#1E1B4B] via-[#262262] to-[#0B1020]" : "bg-gradient-to-b from-[#1B2A6B] to-[#0B1020]")}>
      <StatusBar dark />
      <div className="flex h-14 shrink-0 items-center justify-between px-5">
        <button aria-label="Go back" onClick={() => go("/home")} className="grid size-10 place-items-center rounded-full bg-white/10"><ArrowRight size={18} className="rotate-180" /></button>
        <p className="text-[17px] font-bold">{info.label} break</p>
        <button aria-label="Break history" onClick={() => go("/breaks")} className="grid size-10 place-items-center rounded-full bg-white/10"><History size={17} /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
        <div className="relative mx-auto mt-2 grid size-[240px] place-items-center">
          <svg viewBox="0 0 240 240" className="absolute inset-0 -rotate-90"><circle cx="120" cy="120" r={R} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="12" /><circle cx="120" cy="120" r={R} fill="none" stroke={sleep ? "#A5B4FC" : "#7DD3FC"} strokeWidth="12" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} /></svg>
          <div className="text-center">
            <KindIcon kind={b.kind} size={26} className="mx-auto text-white/70" />
            <p className="mt-2 text-[40px] font-extrabold tabular-nums leading-none">{h > 0 ? `${h}:${String(m).padStart(2, "0")}` : `${m}:${String(sec).padStart(2, "0")}`}</p>
            <p className="mt-1 text-[12px] text-white/60">{h > 0 ? "hours left" : "minutes left"}</p>
          </div>
        </div>
        <p className="mt-4 text-center text-[14px] text-white/75">Alarm at <b className="text-white">{b.end}</b> · started {b.start}</p>

        <div className="mt-5 rounded-[24px] bg-white/8 bg-white/10 p-4">
          {job && <div className="flex items-center justify-between"><div><p className="text-[12px] text-white/60">{job.ref} · arrival</p><p className="text-[18px] font-bold">{clock(job.etaMin)}</p></div>{job.etaMin > job.deliverByMin ? <span className="rounded-full bg-[#FBBF24]/20 px-3 py-1 text-[11px] font-semibold text-[#FCD34D]">After {clock(job.deliverByMin)}</span> : <span className="rounded-full bg-[#4ADE80]/20 px-3 py-1 text-[11px] font-semibold text-[#86EFAC]">On time</span>}</div>}
          <p className="mt-3 flex items-center gap-2 border-t border-white/10 pt-3 text-[12px] text-white/75"><Users size={14} /> Everyone in the Transport Room sees you’re on a break</p>
          <p className="mt-2 flex items-center gap-2 text-[12px] text-white/75"><MapPin size={14} /> {b.place}</p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <button onClick={() => { extendBreak(15, "Needed more time"); toast("15 more minutes. Arrival time updated.") }} className="h-12 rounded-full bg-white/10 text-[14px] font-semibold">+15 min</button>
          <button onClick={() => { extendBreak(30, "Needed more time"); toast("30 more minutes. Arrival time updated.") }} className="h-12 rounded-full bg-white/10 text-[14px] font-semibold">+30 min</button>
        </div>
        {job && <button onClick={() => go(`/room/${job.id}`)} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white/10 text-[14px] font-semibold"><MessageCircle size={16} /> Open Transport Room</button>}
        <button onClick={() => driverStore.set((x) => ({ ...x, breaks: x.breaks.map((y) => (y.id === b.id ? { ...y, endsAt: Date.now() } : y)) }))} className="mx-auto mt-4 block text-[12px] text-white/50 underline">Try the alarm now</button>
      </div>
      <div className="shrink-0 px-5 pb-1 pt-2">
        <button onClick={() => { endBreak("Ended early"); toast("Back on the road. Everyone has been told.") }} className="h-14 w-full rounded-full bg-white text-[16px] font-bold text-[#1E1B4B]">I’m Back on the Road</button>
      </div>
      <TabBar />
    </div>
  )
}

/* ============================== Break history ============================== */
export function BreakHistory() {
  const go = useNavigate()
  const s = useDriver()
  const [tab, setTab] = useState<"Today" | "Planned">("Today")
  const done = s.breaks.filter((b) => b.status === "Done" || b.status === "On break" || b.status === "Skipped")
  const planned = s.breaks.filter((b) => b.status === "Planned")
  const rest = s.breaks.filter((b) => b.status === "Done").reduce((n, b) => n + b.minutes, 0)
  return (
    <Screen title="My Breaks" back={true} canvas bottom={<Btn className="w-full" icon={<AlarmClock size={16} />} onClick={() => go("/break")}>{s.onBreak ? "Open My Break" : "Take a Break"}</Btn>}>
      <div className="grid grid-cols-3 gap-2">
        {[[len(s.drivenToday), "Driving today"], [String(s.breaks.filter((b) => b.status === "Done").length), "Breaks taken"], [rest ? len(rest) : "0 min", "Rest today"]].map(([v, k]) => <div key={k} className="rounded-[20px] bg-white p-3 text-center shadow-sm"><p className="text-[17px] font-extrabold text-[#0B1020]">{v}</p><p className="text-[11px] text-[#7A8399]">{k}</p></div>)}
      </div>
      <div className="mt-4"><Pills options={["Today", "Planned"] as const} value={tab} onChange={setTab} counts={{ Planned: planned.length }} /></div>
      <div className="mt-4 flex flex-col gap-3">
        {tab === "Today" && (done.length === 0 ? <Card><Empty text="No breaks yet today." /></Card> : done.map((b) => {
          const job = s.jobs.find((j) => j.id === b.jobId)
          return (
            <Card key={b.id}>
              <div className="flex items-center gap-3"><KindBadge kind={b.kind} /><div className="flex-1"><p className="text-[14px] font-bold text-[#0B1020]">{BREAK_INFO[b.kind].label} · {len(b.minutes)}</p><p className="text-[12px] text-[#7A8399]">{b.start} – {b.end} · {b.place}</p></div><Chip value={b.status === "On break" ? "On break" : b.status === "Skipped" ? "Skipped" : "Done"} className={b.status === "On break" ? "!bg-[#EEF0FF] !text-[#4338CA]" : b.status === "Done" ? "!bg-[#E9F8EF] !text-[#15803D]" : ""} /></div>
              <div className="mt-3"><Kv items={[...(b.woke ? [["Woke up by", b.woke] as [string, string]] : []), ...(job && b.etaBefore !== undefined ? [["Arrival", `${clock(b.etaBefore)} → ${clock(b.etaAfter || b.etaBefore)}`] as [string, string]] : []), ["Shared in", job ? `${job.ref} Transport Room` : "—"]]} /></div>
              {b.history.length > 1 && <div className="mt-2 border-t border-[#F1F3F8] pt-2">{b.history.map((h, i) => <p key={i} className="text-[11px] text-[#7A8399]"><span className="font-semibold text-[#5B6478]">{h.when}</span> · {h.text}</p>)}</div>}
            </Card>
          )
        }))}
        {tab === "Planned" && (planned.length === 0 ? <Card><Empty text="No reminders planned." /></Card> : planned.map((b) => (
          <Card key={b.id} className="flex items-center gap-3"><KindBadge kind={b.kind} /><div className="flex-1"><p className="text-[14px] font-bold text-[#0B1020]">{BREAK_INFO[b.kind].label} at {b.start}</p><p className="text-[12px] text-[#7A8399]">{len(b.minutes)} · reminder at {b.start}</p></div><button onClick={() => { skipPlan(b.id); toast("Reminder removed") }} className="text-[12px] font-semibold text-[#DC2626]">Remove</button></Card>
        )))}
      </div>
    </Screen>
  )
}

