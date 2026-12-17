import { useEffect, useRef, useState } from "react"
import { useNavigate, useParams, useSearchParams } from "react-router"
import { AlertTriangle, AlarmClock, Camera, Check, CheckCircle2, ChevronRight, Clock, Coffee, FileText, MapPin, Navigation, Phone, Send, ShieldCheck, Sparkles } from "lucide-react"
import { LiveMap } from "@/phase2/map"
import { BREAK_INFO, activeJob, clock, driverStore, len, post, updateJob, useDriver, type Job, type Msg, type Stage } from "@/driver/store"
import { KindBadge, Pill, TabBar, callExtria, callTo } from "@/driver/shell"
import { Btn, Card, Chip, Empty, Field, Kv, Note, Pills, Progress, Screen, SectionHead, Sheet, StatusBar, UTabs, inputCls, toast } from "@/mobile/kit"
import cn from "@/utils/cn"

const city = (s: string) => s.split(",")[0]
const STAGES: Stage[] = ["To pickup", "At pickup", "On the Road", "At drop-off", "Delivered"]
const STEP_LABEL = ["Pickup", "Loading", "Driving", "Drop-off", "Done"]
const trackState = (j: Job) => (j.problem ? "problem" : j.stage === "Delivered" ? "done" : j.etaMin > j.deliverByMin ? "delay" : j.stage === "To pickup" ? "waiting" : "ok") as "problem" | "delay" | "done" | "waiting" | "ok"
const greeting = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 19 ? "Good afternoon" : "Good evening" }

/* ============================== Home ============================== */
export function HomeScreen() {
  const go = useNavigate()
  const s = useDriver()
  const job = activeJob(s)
  const brk = s.breaks.find((b) => b.id === s.onBreak)
  const planned = s.breaks.filter((b) => b.status === "Planned")
  const late = job && job.etaMin > job.deliverByMin
  const next = s.jobs.find((j) => j.day === "Tomorrow")
  return (
    <div className="flex h-full flex-col bg-[#F6F7FB]">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className={cn("rounded-b-[32px] pb-6 text-white", brk ? "bg-gradient-to-br from-[#312E81] to-[#4F46E5]" : "bg-[#315BEA]")}>
          <StatusBar dark />
          <div className="flex items-center gap-3 px-5 pt-2">
            <span className="grid size-12 place-items-center rounded-full bg-white/20 text-[16px] font-bold">CR</span>
            <div className="flex-1"><p className="text-[13px] text-white/75">{greeting()},</p><p className="text-[19px] font-bold">{s.me.name}</p></div>
            <button aria-label="Call EXTRIA" onClick={() => callExtria("Question from the road", job?.ref)} className="grid size-11 place-items-center rounded-full bg-white/15"><Phone size={19} /></button>
          </div>
          <div className="mx-5 mt-5 flex items-center gap-3 rounded-[20px] bg-white/12 bg-white/10 p-3.5">
            <span className={cn("size-3 rounded-full", brk ? "bg-[#A5B4FC]" : "bg-[#4ADE80]", "ring-4 ring-white/15")} />
            <div className="flex-1"><p className="text-[15px] font-bold">{brk ? `On ${brk.kind.toLowerCase()} break` : job?.stage === "On the Road" ? "Driving" : "On duty"}</p><p className="text-[12px] text-white/75">{brk ? `Alarm at ${brk.end} · everyone can see this` : `Driven today ${len(s.drivenToday)} · ${s.breaks.filter((b) => b.status === "Done").length} break taken`}</p></div>
            <button onClick={() => go("/break")} className="h-9 rounded-full bg-white px-4 text-[13px] font-bold text-[#315BEA]">{brk ? "Open" : "Take a Break"}</button>
          </div>
        </div>

        <div className="px-5 pb-6 pt-5">
          {job && (
            <>
              <SectionHead title={job.stage === "To pickup" ? "Next trip" : "Your trip now"} action="Open" onAction={() => go(`/jobs/${job.id}`)} />
              <Card onClick={() => go(`/jobs/${job.id}`)} className="overflow-hidden p-0">
                <LiveMap compact height={150} state={trackState(job)} progress={job.progress} from={city(job.from)} to={city(job.to)} />
                <div className="p-4">
                  <div className="flex items-center justify-between"><p className="text-[12px] font-semibold text-[#7A8399]">{job.ref} · {job.customer}</p><Chip value={job.problem ? "Problem" : late ? "At Risk" : job.stage === "On the Road" ? "On Time" : job.stage} /></div>
                  <p className="mt-1 text-[18px] font-bold text-[#0B1020]">{city(job.from)} → {city(job.to)}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="rounded-2xl bg-[#F3F6FF] p-3"><p className="text-[11px] text-[#7A8399]">Arrival</p><p className={cn("text-[15px] font-bold", late ? "text-[#D97706]" : "text-[#0B1020]")}>{clock(job.etaMin)}</p></div>
                    <div className="rounded-2xl bg-[#F3F6FF] p-3"><p className="text-[11px] text-[#7A8399]">Deliver by</p><p className="text-[15px] font-bold text-[#0B1020]">{clock(job.deliverByMin)}</p></div>
                  </div>
                  {late && <p className="mt-3 flex items-center gap-1.5 text-[12px] font-semibold text-[#B45309]"><Clock size={14} /> Later than agreed. The customer and EXTRIA have been told.</p>}
                </div>
              </Card>
            </>
          )}

          <div className="mt-4 grid grid-cols-4 gap-2">
            {([["Break", Coffee, () => go("/break"), "#EEF2FF", "#315BEA"], ["Problem", AlertTriangle, () => job && go(`/jobs/${job.id}?problem=1`), "#FDECEC", "#DC2626"], ["EXTRIA", Phone, () => callExtria("Question from the road", job?.ref), "#E9F8EF", "#16A34A"], ["Company", Phone, () => callTo(s.me.companyContact, "Question from the road", job?.ref), "#FFF6E5", "#D97706"]] as const).map(([t, I, f, bg, c]) => (
              <button key={t} onClick={f} className="flex flex-col items-center gap-2 rounded-[20px] bg-white py-3.5 shadow-sm"><span style={{ background: bg, color: c }} className="grid size-11 place-items-center rounded-2xl"><I size={19} /></span><span className="text-[12px] font-semibold text-[#0B1020]">{t}</span></button>
            ))}
          </div>

          <SectionHead title="Break reminders" action="Add" onAction={() => go("/break?later=1")} />
          {planned.length === 0 ? <Card><p className="text-[13px] text-[#7A8399]">No reminders. Plan your next stop so you get a reminder on time.</p></Card> : (
            <Card className="py-1">{planned.map((b) => (
              <div key={b.id} className="flex items-center gap-3 border-b border-[#F1F3F8] py-3 last:border-0">
                <KindBadge kind={b.kind} />
                <div className="min-w-0 flex-1"><p className="text-[14px] font-semibold text-[#0B1020]">{BREAK_INFO[b.kind].label} at {b.start}</p><p className="truncate text-[12px] text-[#7A8399]">{len(b.minutes)} · {b.place}</p></div>
                <button onClick={() => driverStore.set((x) => ({ ...x, breaks: x.breaks.map((y) => (y.id === b.id ? { ...y, remindAt: Date.now() } : y)) }))} className="rounded-full bg-[#EEF2FF] px-3 py-1.5 text-[11px] font-semibold text-[#315BEA]">Try it now</button>
              </div>
            ))}</Card>
          )}

          {next && next.id !== job?.id && (
            <>
              <SectionHead title="Tomorrow" />
              <Card onClick={() => go(`/jobs/${next.id}`)} className="flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-2xl bg-[#EEF2FF] text-[#315BEA]"><Navigation size={19} /></span>
                <div className="flex-1"><p className="text-[14px] font-bold text-[#0B1020]">{city(next.from)} → {city(next.to)}</p><p className="text-[12px] text-[#7A8399]">{next.ref} · pickup {next.pickup}</p></div>
                <ChevronRight size={18} className="text-[#B5BCCB]" />
              </Card>
            </>
          )}
        </div>
      </div>
      <TabBar />
    </div>
  )
}

/* ============================== Jobs ============================== */
export function Jobs() {
  const go = useNavigate()
  const s = useDriver()
  const [tab, setTab] = useState<"Today" | "Tomorrow" | "Done">("Today")
  const list = s.jobs.filter((j) => (tab === "Done" ? j.stage === "Delivered" : j.day === tab && j.stage !== "Delivered"))
  return (
    <Screen title="My Jobs" canvas tabs={<TabBar />}>
      <Pills options={["Today", "Tomorrow", "Done"] as const} value={tab} onChange={setTab} counts={{ Today: s.jobs.filter((j) => j.day === "Today" && j.stage !== "Delivered").length, Tomorrow: s.jobs.filter((j) => j.day === "Tomorrow").length }} />
      <div className="mt-4 flex flex-col gap-3">
        {list.length === 0 && <Card><Empty text="No jobs here." /></Card>}
        {list.map((j) => (
          <Card key={j.id} onClick={() => go(`/jobs/${j.id}`)}>
            <div className="flex items-center justify-between"><p className="text-[12px] font-semibold text-[#7A8399]">{j.ref}</p><Chip value={j.stage === "Delivered" ? "Delivered" : j.problem ? "Problem" : j.etaMin > j.deliverByMin ? "At Risk" : j.stage === "On the Road" ? "On Time" : j.stage} /></div>
            <div className="mt-3 flex gap-3">
              <div className="flex flex-col items-center pt-1"><span className="size-2.5 rounded-full border-2 border-[#315BEA]" /><span className="my-1 h-7 w-0.5 bg-[#DDE3F5]" /><span className="size-2.5 rounded-full bg-[#315BEA]" /></div>
              <div className="flex-1 text-[13px]"><p className="font-semibold text-[#0B1020]">{j.pickupSite.name}</p><p className="text-[#7A8399]">{j.pickup}</p><p className="mt-2 font-semibold text-[#0B1020]">{j.dropSite.name}</p><p className="text-[#7A8399]">{j.stage === "Delivered" ? `Delivered ${j.pod?.time}` : `Arrive ${clock(j.etaMin)} · by ${clock(j.deliverByMin)}`}</p></div>
            </div>
            {j.stage !== "Delivered" && <div className="mt-3"><Progress value={j.progress * 100} /></div>}
          </Card>
        ))}
      </div>
    </Screen>
  )
}

/* ============================== One job: the trip steps ============================== */
const PROBLEMS = ["Traffic or road closed", "Van breakdown", "Accident", "Goods damaged", "Can’t find the site", "Site closed or refused", "Other"]
export function JobDetail() {
  const { id } = useParams()
  const go = useNavigate()
  const [qs] = useSearchParams()
  const s = useDriver()
  const j = s.jobs.find((x) => x.id === id)
  const [tab, setTab] = useState<"Trip" | "Sites" | "Documents" | "History">("Trip")
  const [problem, setProblem] = useState(qs.get("problem") === "1")
  const [pType, setPType] = useState("")
  const [pText, setPText] = useState("")
  const [photos, setPhotos] = useState<string[]>([])
  const [cmr, setCmr] = useState(false)
  const [rname, setRname] = useState("")
  const [signed, setSigned] = useState(false)
  if (!j) return <Screen title="Job" back="/jobs"><Empty text="Not found." /></Screen>
  const at = STAGES.indexOf(j.stage)
  const late = j.etaMin > j.deliverByMin
  const brk = !!s.onBreak
  const me = `${s.me.name} (driver)`
  const move = (stage: Stage, patch: Partial<Job>, text: string, room: string) => { updateJob(j.id, { stage, ...patch }, text); post(j.id, { who: me, text: room }); setPhotos([]); toast(text) }

  let bottom: React.ReactNode = null
  if (j.stage === "To pickup") bottom = <Btn className="w-full" icon={<MapPin size={17} />} onClick={() => move("At pickup", { day: "Today", progress: 0.05 }, "You arrived at pickup", `📍 ${s.me.first} arrived at pickup (${j.pickupSite.name}).`)}>I’m at Pickup</Btn>
  if (j.stage === "At pickup") bottom = <Btn className="w-full" disabled={photos.length < 2 || !cmr} onClick={() => move("On the Road", { progress: 0.1, loadPhotos: 2 }, "Goods loaded · trip started", `🚚 Goods loaded (2 photos, CMR signed by sender). ${s.me.first} is on the way. Arrival ${clock(j.etaMin)}.`)}>Goods Loaded · Start Trip</Btn>
  if (j.stage === "On the Road") bottom = <div className="flex gap-3"><Btn kind="outline" className="flex-1" icon={<Coffee size={16} />} onClick={() => go("/break")}>{brk ? "On Break" : "Take a Break"}</Btn><Btn className="flex-1" disabled={brk} onClick={() => move("At drop-off", { progress: 0.98 }, "You arrived at drop-off", `📍 ${s.me.first} arrived at drop-off (${j.dropSite.name}).`)}>I’m at Drop-off</Btn></div>
  if (j.stage === "At drop-off") bottom = <Btn kind="success" className="w-full" disabled={photos.length < 2 || !rname.trim() || !signed} onClick={() => { move("Delivered", { progress: 1, day: "Done", pod: { name: rname.trim(), photos: 2, time: `Today ${new Date().toTimeString().slice(0, 5)}` } }, `Delivered · signed by ${rname.trim()}`, `✅ Delivered. Signed by ${rname.trim()}. Proof of delivery uploaded (2 photos).`); post(j.id, { who: "AI Helper", kind: "ai", text: "Proof of delivery checked. Thank you!" }) }}>Finish Delivery</Btn>

  const photoTiles = (labels: string[]) => (
    <div className="grid grid-cols-2 gap-3">{labels.map((l) => { const done = photos.includes(l); return (
      <button key={l} onClick={() => setPhotos(done ? photos : [...photos, l])} className={cn("flex h-28 flex-col items-center justify-center gap-2 rounded-[20px] border-2 border-dashed", done ? "border-[#A7F3D0] bg-[#ECFDF5]" : "border-[#E3E7F0] bg-white")}>
        <span className={cn("grid size-10 place-items-center rounded-xl", done ? "bg-[#D1FAE5] text-[#16A34A]" : "bg-[#EEF2FF] text-[#315BEA]")}>{done ? <Check size={18} /> : <Camera size={18} />}</span><span className="text-[12px] font-semibold text-[#0B1020]">{l}</span>
      </button>) })}</div>
  )

  return (
    <Screen title={j.ref} back="/jobs" right={<button aria-label="Call EXTRIA" onClick={() => callExtria("About this delivery", j.ref)} className="grid size-10 place-items-center rounded-full border border-[#E8EBF3]"><Phone size={17} /></button>} bottom={bottom}>
      <div className="overflow-hidden rounded-[24px]"><LiveMap compact height={170} state={trackState(j)} progress={j.progress} from={city(j.from)} to={city(j.to)} /></div>
      <div className="mt-4 flex items-start justify-between gap-3">
        <div><p className="text-[20px] font-extrabold text-[#0B1020]">{city(j.from)} → {city(j.to)}</p><p className="text-[13px] text-[#7A8399]">{j.customer}</p></div>
        {j.stage !== "Delivered" && <div className="text-right"><p className="text-[11px] text-[#7A8399]">Arrival</p><p className={cn("text-[16px] font-bold", late ? "text-[#D97706]" : "text-[#0B1020]")}>{clock(j.etaMin)}</p></div>}
      </div>
      {/* step tracker */}
      <div className="mt-4 flex items-center">
        {STEP_LABEL.map((l, i) => (
          <div key={l} className="flex flex-1 flex-col items-center">
            <div className="flex w-full items-center"><span className={cn("h-0.5 flex-1", i === 0 ? "opacity-0" : i <= at ? "bg-[#315BEA]" : "bg-[#E8EBF3]")} /><span className={cn("grid size-7 place-items-center rounded-full text-[11px] font-bold", i < at || j.stage === "Delivered" ? "bg-[#16A34A] text-white" : i === at ? "bg-[#315BEA] text-white" : "bg-[#F1F3F8] text-[#A5ACBD]")}>{i < at || j.stage === "Delivered" ? <Check size={14} /> : i + 1}</span><span className={cn("h-0.5 flex-1", i === 4 ? "opacity-0" : i < at ? "bg-[#315BEA]" : "bg-[#E8EBF3]")} /></div>
            <span className={cn("mt-1 text-[10px] font-semibold", i === at ? "text-[#315BEA]" : "text-[#7A8399]")}>{l}</span>
          </div>
        ))}
      </div>
      {brk && j.stage === "On the Road" && <div className="mt-4"><Note icon={<AlarmClock size={16} />}>You’re on a break. Everyone in the Transport Room can see it and the new arrival time.</Note></div>}
      {late && j.stage !== "Delivered" && !brk && <div className="mt-4"><Note tone="amber" icon={<Clock size={16} />}>Arrival is after {clock(j.deliverByMin)}. The customer and EXTRIA have been told.</Note></div>}
      {j.problem && <div className="mt-4"><Note tone="red" icon={<AlertTriangle size={16} />}><b>Problem reported:</b> {j.problem}. EXTRIA is arranging help.</Note></div>}

      <div className="mt-5"><UTabs options={["Trip", "Sites", "Documents", "History"] as const} value={tab} onChange={setTab} /></div>
      {tab === "Trip" && (
        <div className="mt-4 flex flex-col gap-4">
          {j.stage === "To pickup" && <Card><p className="text-[13px] font-bold text-[#0B1020]">Go to pickup</p><p className="mt-1 text-[13px] text-[#5B6478]">{j.pickupSite.name}, {j.pickupSite.address}</p><p className="mt-1 text-[12px] text-[#7A8399]">Pickup {j.pickup} · {j.pickupSite.entrance}</p><Btn kind="soft" small className="mt-3" icon={<Navigation size={14} />} onClick={() => toast("Opening directions in your maps app")}>Directions</Btn></Card>}
          {j.stage === "At pickup" && (
            <>
              <div><p className="mb-2 text-[14px] font-bold text-[#0B1020]">1. Photos of the goods</p>{photoTiles(["Goods loaded", "Seal / door"])}</div>
              <div><p className="mb-2 text-[14px] font-bold text-[#0B1020]">2. CMR waybill</p>
                <button onClick={() => setCmr(!cmr)} className={cn("flex w-full items-center gap-3 rounded-[20px] border p-4 text-left", cmr ? "border-[#A7F3D0] bg-[#ECFDF5]" : "border-[#E8EBF3]")}><span className={cn("grid size-6 place-items-center rounded-md border-2", cmr ? "border-[#16A34A] bg-[#16A34A] text-white" : "border-[#D5DCEF]")}>{cmr && <Check size={14} />}</span><span className="text-[13px] font-semibold text-[#0B1020]">The sender signed the CMR</span></button></div>
              <Note>Check: {j.goods}. {j.category}.</Note>
            </>
          )}
          {j.stage === "At drop-off" && (
            <>
              <div><p className="mb-2 text-[14px] font-bold text-[#0B1020]">1. Photos at delivery</p>{photoTiles(["Goods unloaded", "Signed CMR"])}</div>
              <Field label="2. Receiver’s name"><input className={inputCls} value={rname} onChange={(e) => setRname(e.target.value)} placeholder="Who received the goods?" /></Field>
              <div><p className="mb-2 text-[13px] font-semibold text-[#0B1020]">3. Receiver signs here</p><SignPad done={signed} onDone={() => setSigned(true)} onClear={() => setSigned(false)} /></div>
            </>
          )}
          {j.stage === "Delivered" && <Card className="text-center"><span className="mx-auto grid size-14 place-items-center rounded-full bg-[#E9F8EF] text-[#16A34A]"><CheckCircle2 size={28} /></span><p className="mt-3 text-[16px] font-bold text-[#0B1020]">Delivered</p><p className="text-[13px] text-[#7A8399]">Signed by {j.pod?.name} · {j.pod?.time} · {j.pod?.photos} photos</p></Card>}
          <Card><Kv items={[["Goods", j.goods], ["Type", j.category], ["Van", j.van], ["Deliver by", clock(j.deliverByMin)]]} /></Card>
          {j.stage !== "Delivered" && (
            <div className="grid grid-cols-2 gap-3">
              <Btn kind="outline" className="px-3 text-[14px]" icon={<Phone size={15} />} onClick={() => callTo(s.me.companyContact, "About this delivery", j.ref)}>Company</Btn>
              <Btn kind="danger" className="px-3 text-[14px]" icon={<AlertTriangle size={15} />} onClick={() => setProblem(true)}>Problem</Btn>
            </div>
          )}
          <button onClick={() => go(`/room/${j.id}`)} className="flex items-center justify-between rounded-[20px] bg-[#F3F6FF] p-4 text-left"><span><span className="block text-[14px] font-bold text-[#0B1020]">Transport Room</span><span className="text-[12px] text-[#7A8399]">Customer, your company and EXTRIA</span></span><ChevronRight size={18} className="text-[#315BEA]" /></button>
        </div>
      )}
      {tab === "Sites" && (
        <div className="mt-4 flex flex-col gap-4">
          {([["Pickup", j.pickupSite], ["Drop-off", j.dropSite]] as const).map(([t, x]) => (
            <Card key={t}><p className="text-[11px] font-bold uppercase text-[#7A8399]">{t}</p><p className="mt-1 text-[15px] font-bold text-[#0B1020]">{x.name}</p><p className="text-[12px] text-[#7A8399]">{x.address}</p>
              <div className="mt-2"><Kv items={[["Goods entrance", x.entrance], ["Check-in", x.checkin], ["Hours", x.hours], ["Safety", x.safety], ["Contact", x.contact]]} /></div></Card>
          ))}
        </div>
      )}
      {tab === "Documents" && <Card className="mt-4 py-1">{j.docs.map((d) => <div key={d} className="flex items-center gap-3 border-b border-[#F1F3F8] py-3 last:border-0"><span className="grid size-10 place-items-center rounded-xl bg-[#EEF2FF] text-[#315BEA]"><FileText size={17} /></span><span className="flex-1 text-[13px] font-semibold text-[#0B1020]">{d}</span><button onClick={() => toast(`Opening ${d}`)} className="text-[12px] font-semibold text-[#315BEA]">View</button></div>)}</Card>}
      {tab === "History" && <div className="mt-4">{[...j.history].reverse().map((h, i) => <div key={i} className="flex gap-3 pb-4"><span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-[#315BEA]" /><div><p className="text-[13px] text-[#0B1020]">{h.text}</p><p className="text-[11px] text-[#A5ACBD]">{h.when}</p></div></div>)}</div>}

      {problem && (
        <Sheet title="Report a problem" sub="EXTRIA and your company see it at once. If anyone is hurt, call 112 first." onClose={() => setProblem(false)}
          footer={<Btn kind="danger" className="flex-1" disabled={!pType} onClick={() => { updateJob(j.id, { problem: pType }, `Problem reported: ${pType}`); post(j.id, { who: me, kind: "alert", text: `⚠ Problem: ${pType}${pText.trim() ? ` · ${pText.trim()}` : ""}` }); post(j.id, { who: "AI Helper", kind: "ai", text: "EXTRIA Dispatch has been told and will call the driver. The customer will get an update." }); setProblem(false); toast("Sent. EXTRIA will call you.") }}>Send Report</Btn>}>
          <div className="flex flex-wrap gap-2">{PROBLEMS.map((p) => <button key={p} onClick={() => setPType(p)} className={cn("rounded-full border px-3.5 py-2 text-[13px] font-semibold", pType === p ? "border-[#DC2626] bg-[#FDECEC] text-[#DC2626]" : "border-[#E3E7F0] text-[#5B6478]")}>{p}</button>)}</div>
          <textarea className={inputCls + " mt-4 h-20 py-3"} value={pText} onChange={(e) => setPText(e.target.value)} placeholder="What happened? (optional)" />
        </Sheet>
      )}
    </Screen>
  )
}

/** Simple signature box: draw with a finger or the mouse. */
function SignPad({ done, onDone, onClear }: { done: boolean; onDone: () => void; onClear: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const pos = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  useEffect(() => { const c = ref.current; if (c) { c.width = c.offsetWidth * 2; c.height = c.offsetHeight * 2; const x = c.getContext("2d")!; x.scale(2, 2); x.lineWidth = 2.5; x.lineCap = "round"; x.strokeStyle = "#0B1020" } }, [])
  return (
    <div>
      <canvas ref={ref} aria-label="Signature box" className="h-32 w-full touch-none rounded-[20px] border-2 border-dashed border-[#D5DCEF] bg-[#F7F8FB]"
        onPointerDown={(e) => { drawing.current = true; const [x, y] = pos(e); const g = ref.current!.getContext("2d")!; g.beginPath(); g.moveTo(x, y) }}
        onPointerMove={(e) => { if (!drawing.current) return; const [x, y] = pos(e); const g = ref.current!.getContext("2d")!; g.lineTo(x, y); g.stroke() }}
        onPointerUp={() => { drawing.current = false; onDone() }} />
      <div className="mt-2 flex justify-between text-[12px]"><span className={done ? "font-semibold text-[#16A34A]" : "text-[#7A8399]"}>{done ? "Signed" : "Ask the receiver to sign"}</span><button onClick={() => { const c = ref.current!; c.getContext("2d")!.clearRect(0, 0, c.width, c.height); onClear() }} className="font-semibold text-[#315BEA]">Clear</button></div>
    </div>
  )
}

/* ============================== Transport Rooms ============================== */
export function Rooms() {
  const go = useNavigate()
  const s = useDriver()
  const list = s.jobs.filter((j) => j.room.length)
  return (
    <Screen title="Transport Rooms" canvas tabs={<TabBar />}>
      <p className="mb-4 text-[13px] text-[#7A8399]">One chat per delivery with the customer, your company and EXTRIA. Your breaks appear here by themselves.</p>
      <div className="flex flex-col gap-3">
        {list.map((j) => { const last = j.room[j.room.length - 1]; return (
          <Card key={j.id} onClick={() => go(`/room/${j.id}`)} className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-[#EEF2FF] text-[13px] font-bold text-[#315BEA]">{j.ref.slice(-3)}</span>
            <div className="min-w-0 flex-1"><div className="flex justify-between"><p className="text-[14px] font-bold text-[#0B1020]">{city(j.from)} → {city(j.to)}</p><span className="text-[11px] text-[#A5ACBD]">{last.time}</span></div><p className="truncate text-[12px] text-[#7A8399]">{last.who.split(" (")[0]}: {last.text}</p></div>
            {j.unread > 0 && <span className="grid size-5 place-items-center rounded-full bg-[#EF4444] text-[10px] font-bold text-white">{j.unread}</span>}
          </Card>
        ) })}
        {list.length === 0 && <Card><Empty text="No rooms yet." /></Card>}
      </div>
    </Screen>
  )
}

const QUICK = ["On my way", "Arrived", "Running about 15 min late", "Calling the site now"]
export function Room() {
  const { id } = useParams()
  const go = useNavigate()
  const s = useDriver()
  const j = s.jobs.find((x) => x.id === id)
  const [text, setText] = useState("")
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { if (j?.unread) updateJob(j.id, { unread: 0 }) }, [j?.id, j?.unread])
  useEffect(() => { end.current?.scrollIntoView() }, [j?.room.length])
  if (!j) return <Screen title="Room" back="/room"><Empty text="Not found." /></Screen>
  const brk = s.breaks.find((b) => b.id === s.onBreak && b.jobId === j.id)
  const send = (t: string) => { if (!t.trim()) return; post(j.id, { who: `${s.me.name} (driver)`, text: t.trim(), kind: "me" }); setText("") }
  return (
    <div className="flex h-full flex-col bg-[#F6F7FB]">
      <div className="shrink-0 bg-white">
        <StatusBar />
        <div className="flex h-14 items-center gap-3 px-5">
          <button aria-label="Go back" onClick={() => go("/room")} className="grid size-10 place-items-center rounded-full border border-[#E8EBF3]"><ChevronRight size={20} className="rotate-180" /></button>
          <button onClick={() => go(`/jobs/${j.id}`)} className="min-w-0 flex-1 text-center"><p className="truncate text-[16px] font-bold text-[#0B1020]">{j.ref} · {city(j.to)}</p><p className="truncate text-[11px] text-[#7A8399]">{j.customer} · Iberia Express · EXTRIA</p></button>
          <button aria-label="Call company" onClick={() => callTo(s.me.companyContact, "About this delivery", j.ref)} className="grid size-10 place-items-center rounded-full border border-[#E8EBF3]"><Phone size={17} /></button>
        </div>
        {brk && <button onClick={() => go("/break")} className="flex w-full items-center gap-2 bg-[#EEF0FF] px-5 py-2.5 text-left text-[12px] font-semibold text-[#4338CA]"><AlarmClock size={15} /> Everyone sees: you’re on a {brk.kind.toLowerCase()} break until {brk.end}</button>}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <p className="mb-4 flex items-center justify-center gap-1.5 text-[11px] text-[#A5ACBD]"><ShieldCheck size={13} /> Customers can’t see your phone number</p>
        <div className="flex flex-col gap-3">{j.room.map((m, i) => <Bubble key={i} m={m} mine={m.who.startsWith(s.me.name)} />)}</div>
        <div ref={end} />
      </div>
      <div className="shrink-0 border-t border-[#EEF0F6] bg-white px-4 pb-1 pt-3">
        <div className="-mx-4 mb-2 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">{QUICK.map((q) => <button key={q} onClick={() => send(q)} className="shrink-0 rounded-full border border-[#E3E7F0] px-3 py-1.5 text-[12px] font-semibold text-[#5B6478]">{q}</button>)}</div>
        <div className="flex items-center gap-2"><input className={inputCls + " h-11 rounded-full"} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send(text)} placeholder="Write a message…" /><button aria-label="Send" onClick={() => send(text)} className="grid size-11 shrink-0 place-items-center rounded-full bg-[#315BEA] text-white"><Send size={17} /></button></div>
        <div className="flex h-6 items-center justify-center"><span className="h-[5px] w-[134px] rounded-full bg-[#0B1020]" /></div>
      </div>
    </div>
  )
}

function Bubble({ m, mine }: { m: Msg; mine: boolean }) {
  if (m.kind === "break" || m.kind === "back" || m.kind === "alert") {
    const st = { break: "bg-[#EEF0FF] text-[#3730A3] border-[#DCDFFE]", back: "bg-[#E9F8EF] text-[#166534] border-[#C9EED8]", alert: "bg-[#FDECEC] text-[#991B1B] border-[#F8CFCF]" }[m.kind]
    return <div className={cn("mx-2 rounded-2xl border px-4 py-3 text-[13px] leading-relaxed", st)}><p className="mb-1 text-[10px] font-bold uppercase tracking-wide opacity-70">{m.kind === "break" ? "Break update" : m.kind === "back" ? "Back on the road" : "Alert"} · {m.time}</p>{m.text}</div>
  }
  if (m.kind === "ai") return <div className="max-w-[86%] rounded-[20px] rounded-bl-md bg-white px-4 py-3 text-[13px] text-[#0B1020] shadow-sm"><p className="mb-1 flex items-center gap-1 text-[11px] font-bold text-[#315BEA]"><Sparkles size={12} /> AI Helper</p>{m.text}<p className="mt-1 text-[10px] text-[#A5ACBD]">{m.time}</p></div>
  return (
    <div className={cn("max-w-[82%] rounded-[20px] px-4 py-2.5 text-[13px]", mine ? "ml-auto rounded-br-md bg-[#315BEA] text-white" : "rounded-bl-md bg-white text-[#0B1020] shadow-sm")}>
      {!mine && <p className="mb-0.5 text-[11px] font-bold text-[#315BEA]">{m.who}</p>}{m.text}<p className={cn("mt-1 text-[10px]", mine ? "text-white/70" : "text-[#A5ACBD]")}>{m.time}</p>
    </div>
  )
}

