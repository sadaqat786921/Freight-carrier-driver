import { useSyncExternalStore } from "react"

/*
 * EXTRIA Driver App sample data. Signed in as Carlos Romero, driver for Iberia Express Cargo S.L.
 * Everything a driver does (trip steps, breaks, alarms, wake-up calls) is saved here and posted
 * to the Transport Room so the customer, the carrier company and EXTRIA all see it.
 * Replace with the driver API.
 */

export type Msg = { who: string; text: string; time: string; kind?: "break" | "back" | "alert" | "ai" | "me" }
export type Hist = { when: string; text: string }
export type Site = { name: string; address: string; entrance: string; checkin: string; hours: string; safety: string; contact: string }
/** Trip steps the driver goes through. */
export type Stage = "To pickup" | "At pickup" | "On the Road" | "At drop-off" | "Delivered"
export type Job = {
  id: string; ref: string; from: string; to: string; customer: string; goods: string; category: string
  pickup: string; deliverBy: string; deliverByMin: number; etaMin: number; stage: Stage; progress: number
  van: string; pickupSite: Site; dropSite: Site; docs: string[]; room: Msg[]; unread: number
  problem?: string; pod?: { name: string; photos: number; time: string }; loadPhotos?: number; history: Hist[]; day: "Today" | "Tomorrow" | "Done"
}
export type BreakKind = "Sleep" | "Rest" | "Food" | "Washroom" | "Fuel"
export type BreakStatus = "Planned" | "On break" | "Done" | "Skipped"
export type Break = {
  id: string; kind: BreakKind; minutes: number; jobId: string; place: string
  /** clock times shown to people */ start: string; end: string
  /** real timers for the demo */ endsAt?: number; remindAt?: number
  status: BreakStatus; etaBefore?: number; etaAfter?: number; snoozes: number
  woke?: "Alarm" | "EXTRIA AI call" | "After the company was told" | "Ended early"
  history: Hist[]
}
export type Call = { id: string; dir: "Outgoing" | "Incoming" | "Missed"; who: string; topic: string; ref: string; length: string; when: string; summary: string; lines: [string, string][] }
/** What is on top of the screen right now. */
export type Alarm =
  | { type: "none" }
  | { type: "ringing"; breakId: string; since: number }
  | { type: "ai-call"; breakId: string; since: number; answered: boolean }
  | { type: "escalated"; breakId: string }
  | { type: "reminder"; breakId: string }

export const BREAK_INFO: Record<BreakKind, { label: string; lengths: number[]; def: number; color: string; soft: string }> = {
  Sleep: { label: "Sleep", lengths: [45, 180, 360, 540], def: 360, color: "#4F46E5", soft: "#EEF0FF" },
  Rest: { label: "Rest", lengths: [15, 30, 45, 60], def: 45, color: "#0EA5E9", soft: "#E6F6FD" },
  Food: { label: "Food", lengths: [20, 30, 45, 60], def: 45, color: "#F59E0B", soft: "#FFF6E5" },
  Washroom: { label: "Washroom", lengths: [5, 10, 15, 20], def: 10, color: "#14B8A6", soft: "#E6FAF7" },
  Fuel: { label: "Fuel", lengths: [10, 15, 20, 30], def: 15, color: "#EF4444", soft: "#FDECEC" },
}

/* ---------- time helpers (minutes from today 00:00) ---------- */
export const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() }
export const now = () => new Date().toTimeString().slice(0, 5)
const hhmm = (m: number) => { const x = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}` }
/** "16:05", or "Tomorrow 03:40" when it runs past midnight. */
export const clock = (m: number) => (m >= 1440 ? `Tomorrow ${hhmm(m)}` : hhmm(m))
export const plain = (m: number) => hhmm(m)
export const len = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ""}`)
export const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m }

const site = (name: string, address: string, p: Partial<Site> = {}): Site => ({ name, address, entrance: "Main gate", checkin: "Ask at reception", hours: "Mon–Fri 08:00–17:00", safety: "No special rules", contact: "Reception", ...p })
const bcn = site("Iberia Pharma Labs · Barcelona warehouse", "Carrer de Pallars 12, Barcelona", { entrance: "Gate 4 on the side street", checkin: "Show the delivery number and your ID at the security booth", hours: "Mon–Fri 07:00–15:00", safety: "Hi-vis vest required" })
const lyon = site("Lyon Distribution Centre", "Rue de l’Industrie 40, Lyon", { entrance: "Front gate (back entrance closed for works)", checkin: "Ring the bell at dock 3", hours: "Mon–Sat 06:00–14:00 · late deliveries to 17:00", safety: "Safety shoes required", contact: "Dock 3 · call 30 min before" })

const seedJobs: Job[] = [
  { id: "j1", ref: "EX-24081", from: "Barcelona, ES", to: "Lyon, FR", customer: "Iberia Pharma Labs", goods: "Medical devices · 4 pallets · 620 kg", category: "Pharma (keep at 2–8 °C)",
    pickup: "Today 08:00", deliverBy: "Today 16:30", deliverByMin: 990, etaMin: 965, stage: "On the Road", progress: 0.62, van: "7310 HJP", pickupSite: bcn, dropSite: lyon, unread: 1, loadPhotos: 2, day: "Today",
    docs: ["CMR waybill · signed by sender", "Commercial invoice", "Temperature log"],
    room: [
      { who: "AI Helper", text: "Heavy traffic near Perpignan. New arrival 16:05. The customer has been told.", time: "12:18", kind: "ai" },
      { who: "Laura Méndez (customer)", text: "Please call the Lyon warehouse 30 minutes before arrival.", time: "12:24" },
      { who: "Lucía Navarro (Iberia Express)", text: "Noted, Carlos will call ahead.", time: "12:26" },
    ],
    history: [{ when: "Today 07:41", text: "You arrived at pickup" }, { when: "Today 08:04", text: "Goods loaded · 2 photos · CMR signed by sender" }, { when: "Today 08:06", text: "Trip started" }] },
  { id: "j2", ref: "EX-24095", from: "Lyon, FR", to: "Zaragoza, ES", customer: "Andalucía Olive Co.", goods: "Empty pallets and returns · 12 pallets", category: "General goods",
    pickup: "Tomorrow 07:00", deliverBy: "Tomorrow 17:00", deliverByMin: 2460, etaMin: 2400, stage: "To pickup", progress: 0, van: "7310 HJP", unread: 0, day: "Tomorrow",
    pickupSite: site("Lyon Logistics Park, Hall C", "Avenue Jean Jaurès 210, Lyon", { checkin: "Office at the entrance, ask for Pierre" }), dropSite: site("Zaragoza Plaza logistics", "Calle Bari 25, Zaragoza", { hours: "Mon–Sat 07:00–19:00" }),
    docs: ["CMR waybill", "Returns list"], room: [{ who: "Marcos Vidal (Iberia Express)", text: "Carlos, this is your return trip for tomorrow.", time: "Yesterday 18:10" }],
    history: [{ when: "Yesterday 18:09", text: "Marcos Vidal added you to this job" }] },
  { id: "j3", ref: "EX-24074", from: "Madrid, ES", to: "Zaragoza, ES", customer: "Andalucía Olive Co.", goods: "Olive oil tins · 8 pallets", category: "Food (dry)",
    pickup: "Mon 08:00", deliverBy: "Mon 14:00", deliverByMin: 840, etaMin: 800, stage: "Delivered", progress: 1, van: "4821 KLM", unread: 0, day: "Done", loadPhotos: 2,
    pickupSite: site("Andalucía Olive Co. · Madrid depot", "Calle de Méndez Álvaro 72, Madrid"), dropSite: site("Zaragoza Plaza logistics", "Calle Bari 25, Zaragoza"),
    docs: ["CMR waybill · signed", "Commercial invoice"], room: [], pod: { name: "J. Lasheras", photos: 2, time: "Mon 13:20" },
    history: [{ when: "Mon 08:05", text: "Goods loaded" }, { when: "Mon 13:20", text: "Delivered · signed by J. Lasheras" }] },
]

const seed = {
  me: { name: "Carlos Romero", first: "Carlos", phone: "+34 611 204 118", company: "Iberia Express Cargo S.L.", companyContact: "Marcos Vidal", van: "7310 HJP · Refrigerated van", licence: "C1 · valid to 2029", language: "Spanish" },
  onBreak: null as string | null,
  drivenToday: 250, // minutes behind the wheel today
  jobs: seedJobs,
  breaks: [
    { id: "b1", kind: "Washroom", minutes: 10, jobId: "j1", place: "Área de La Jonquera, AP-7", start: "10:42", end: "10:52", status: "Done", snoozes: 0, woke: "Ended early", etaBefore: 950, etaAfter: 955, history: [{ when: "10:42", text: "Break started" }, { when: "10:51", text: "Back on the road" }] },
    { id: "b2", kind: "Food", minutes: 45, jobId: "j1", place: "Next rest area", start: "", end: "", remindAt: Date.now() + 1000 * 60 * 60 * 2, status: "Planned", snoozes: 0, history: [{ when: "09:15", text: "Lunch break planned" }] },
  ] as Break[],
  alarm: { type: "none" } as Alarm,
  settings: { sound: true, vibrate: true, aiAfter: 60, aiCall: true },
  calls: [
    { id: "c1", dir: "Incoming", who: "Marcos Vidal · Iberia Express", topic: "Call the Lyon warehouse ahead", ref: "EX-24081", length: "1:10", when: "Today 12:30", summary: "Marcos asked you to call the Lyon warehouse 30 minutes before you arrive.", lines: [["System", "This call is recorded."], ["Marcos", "Carlos, please call Lyon 30 minutes before arrival."], ["You", "OK, I will."]] },
    { id: "c2", dir: "Outgoing", who: "EXTRIA Support", topic: "Gate 4 was closed", ref: "EX-24081", length: "2:02", when: "Today 07:38", summary: "Gate 4 at the Barcelona warehouse was closed. EXTRIA called the site and it opened 5 minutes later.", lines: [["System", "This call is recorded."], ["You", "Gate 4 is closed."], ["EXTRIA", "We are calling the site now."]] },
  ] as Call[],
  ready: true,
}

export type DriverState = typeof seed
let state: DriverState = seed
const subs = new Set<() => void>()
export const driverStore = {
  get: () => state,
  set: (fn: (s: DriverState) => DriverState) => { state = fn(state); subs.forEach((f) => f()) },
}
export const useDriver = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, () => state)

const stamp = () => `Today ${now()}`

/** Change one job and add a history line. */
export const updateJob = (id: string, patch: Partial<Job>, text?: string) =>
  driverStore.set((s) => ({ ...s, jobs: s.jobs.map((j) => (j.id === id ? { ...j, ...patch, history: text ? [...j.history, { when: stamp(), text }] : j.history } : j)) }))

/** Post a line in a delivery's Transport Room (everyone sees it). */
export const post = (jobId: string, m: Omit<Msg, "time">) =>
  driverStore.set((s) => ({ ...s, jobs: s.jobs.map((j) => (j.id === jobId ? { ...j, room: [...j.room, { ...m, time: now() }] } : j)) }))

const setBreak = (id: string, patch: Partial<Break>, text?: string) =>
  driverStore.set((s) => ({ ...s, breaks: s.breaks.map((b) => (b.id === id ? { ...b, ...patch, history: text ? [...b.history, { when: now(), text }] : b.history } : b)) }))

export const activeJob = (s: DriverState = state) => s.jobs.find((j) => j.stage !== "Delivered" && j.stage !== "To pickup") || s.jobs.find((j) => j.stage === "To pickup")
const icon: Record<BreakKind, string> = { Sleep: "🛏", Rest: "☕", Food: "🍽", Washroom: "🚻", Fuel: "⛽" }
/** "where the van is now" or "at Área de Montseny". */
const whereText = (p: string) => (p.startsWith("Here") ? "where the van is now" : `at ${p.split(" (")[0].replace(/^Next (rest area|fuel station) · /, "")}`)
export const breakWord = (k: BreakKind) => (k === "Sleep" ? "a sleep break" : k === "Rest" ? "a rest break" : k === "Food" ? "a food break" : k === "Washroom" ? "a washroom stop" : "a fuel stop")

/** Start a break now. The arrival time moves by the break length and the room is told. */
export function startBreak(kind: BreakKind, minutes: number, place: string, planId?: string) {
  const s = state
  const job = activeJob(s)
  const jobId = job?.id || ""
  const startMin = nowMin()
  const etaBefore = job ? Math.max(job.etaMin, startMin) : undefined
  const etaAfter = etaBefore !== undefined ? etaBefore + minutes : undefined
  const id = planId || "b" + Date.now()
  const b: Break = { id, kind, minutes, jobId, place, start: plain(startMin), end: clock(startMin + minutes), endsAt: Date.now() + minutes * 60000, status: "On break", snoozes: 0, etaBefore, etaAfter, history: [{ when: now(), text: `${kind} break started · alarm set for ${clock(startMin + minutes)}` }] }
  driverStore.set((x) => ({ ...x, onBreak: id, breaks: planId ? x.breaks.map((y) => (y.id === planId ? { ...b, history: [...y.history, ...b.history] } : y)) : [b, ...x.breaks], alarm: { type: "none" } }))
  if (job && etaAfter !== undefined) {
    updateJob(job.id, { etaMin: etaAfter }, `${kind} break · ${len(minutes)} · new arrival ${clock(etaAfter)}`)
    post(job.id, { who: `${s.me.name} (driver)`, kind: "break", text: `${icon[kind]} ${s.me.first} is on ${breakWord(kind)} ${whereText(place)}. Back on the road at ${clock(startMin + minutes)} (${len(minutes)}). New arrival ${clock(etaAfter)}, was ${clock(etaBefore!)}.` })
    if (etaAfter > job.deliverByMin && etaBefore! <= job.deliverByMin)
      post(job.id, { who: "AI Helper", kind: "ai", text: `The new arrival ${clock(etaAfter)} is after the agreed time (${clock(job.deliverByMin)}). ${job.customer} and EXTRIA Dispatch have been told.` })
  }
}

/** Plan a break for later. The app reminds the driver at that time. */
export function planBreak(kind: BreakKind, minutes: number, place: string, at: string) {
  const job = activeJob()
  const diff = ((toMin(at) - nowMin()) + 1440) % 1440
  const b: Break = { id: "b" + Date.now(), kind, minutes, jobId: job?.id || "", place, start: at, end: clock(toMin(at) + minutes), remindAt: Date.now() + diff * 60000, status: "Planned", snoozes: 0, history: [{ when: now(), text: `Planned for ${at} · ${len(minutes)}` }] }
  driverStore.set((x) => ({ ...x, breaks: [b, ...x.breaks] }))
  if (job) post(job.id, { who: `${state.me.name} (driver)`, kind: "break", text: `${icon[kind]} ${state.me.first} plans ${breakWord(kind)} at ${at} (${len(minutes)}). The arrival time will update when it starts.` })
}

/** Driver is back on the road. If he came back early the arrival time moves back too. */
export function endBreak(woke: Break["woke"]) {
  const s = state
  const b = s.breaks.find((x) => x.id === s.onBreak)
  if (!b) return
  const job = s.jobs.find((j) => j.id === b.jobId)
  const left = b.endsAt ? Math.max(0, Math.round((b.endsAt - Date.now()) / 60000)) : 0
  setBreak(b.id, { status: "Done", woke, end: now() }, woke === "Ended early" ? `Back early (${len(left)} saved)` : `Awake · ${woke}`)
  driverStore.set((x) => ({ ...x, onBreak: null, alarm: { type: "none" } }))
  if (job) {
    if (left > 0) updateJob(job.id, { etaMin: job.etaMin - left }, `Back on the road early · arrival ${clock(job.etaMin - left)}`)
    else updateJob(job.id, {}, "Back on the road")
    post(job.id, { who: `${s.me.name} (driver)`, kind: "back", text: `🚚 ${s.me.first} is back on the road${woke === "EXTRIA AI call" ? " (woken by the EXTRIA AI call)" : woke === "After the company was told" ? " after the company checked in" : ""}. Arrival ${clock(job.etaMin - left)}.` })
  }
}

/** Add more time to the break that is running. */
export function extendBreak(mins: number, why: string) {
  const s = state
  const b = s.breaks.find((x) => x.id === s.onBreak)
  if (!b) return
  const endsAt = Math.max(b.endsAt || Date.now(), Date.now()) + mins * 60000
  const endMin = nowMin() + Math.round((endsAt - Date.now()) / 60000)
  setBreak(b.id, { endsAt, minutes: b.minutes + mins, end: clock(endMin), snoozes: why === "Snooze" ? b.snoozes + 1 : b.snoozes, etaAfter: (b.etaAfter || 0) + mins }, `${why}: +${len(mins)} · alarm ${clock(endMin)}`)
  driverStore.set((x) => ({ ...x, alarm: { type: "none" } }))
  const job = s.jobs.find((j) => j.id === b.jobId)
  if (job) {
    updateJob(job.id, { etaMin: job.etaMin + mins }, `Break longer by ${len(mins)} · arrival ${clock(job.etaMin + mins)}`)
    post(job.id, { who: `${s.me.name} (driver)`, kind: "break", text: `${icon[b.kind]} ${s.me.first} needs ${len(mins)} more (${why === "Snooze" ? "snoozed the alarm" : why.toLowerCase()}). Back on the road at ${clock(endMin)}. New arrival ${clock(job.etaMin + mins)}.` })
  }
}

/** Nobody answered the alarm or the AI call: tell the company and EXTRIA. */
export function escalate(breakId: string) {
  const s = state
  const b = s.breaks.find((x) => x.id === breakId)
  driverStore.set((x) => ({ ...x, alarm: { type: "escalated", breakId }, calls: [{ id: "c" + Date.now(), dir: "Missed", who: "EXTRIA AI · Wake-up call", topic: "Wake-up after break", ref: s.jobs.find((j) => j.id === b?.jobId)?.ref || "", length: "0:00", when: `Today ${now()}`, summary: `${s.me.first} did not answer the wake-up call. ${s.me.companyContact} (Iberia Express) and EXTRIA Dispatch were told.`, lines: [] }, ...x.calls] }))
  if (b) {
    setBreak(b.id, {}, `No answer to the alarm or the AI call · ${s.me.companyContact} and EXTRIA told`)
    if (b.jobId) post(b.jobId, { who: "AI Helper", kind: "alert", text: `⚠ ${s.me.first} did not answer the wake-up alarm or the EXTRIA AI call. ${s.me.companyContact} (Iberia Express) and EXTRIA Dispatch have been told and will call him.` })
  }
}

export const saveCall = (c: Omit<Call, "id">) => { const id = "c" + Date.now(); driverStore.set((x) => ({ ...x, calls: [{ ...c, id }, ...x.calls] })); return id }
export const skipPlan = (id: string) => { setBreak(id, { status: "Skipped" }, "Skipped"); driverStore.set((x) => ({ ...x, alarm: { type: "none" } })) }
export const remindLater = (id: string, mins: number) => { setBreak(id, { remindAt: Date.now() + mins * 60000, start: plain(nowMin() + mins) }, `Reminder moved ${mins} min later`); driverStore.set((x) => ({ ...x, alarm: { type: "none" } })) }
export const setAlarm = (a: Alarm) => driverStore.set((x) => ({ ...x, alarm: a }))
