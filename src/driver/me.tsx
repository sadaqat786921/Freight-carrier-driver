import { useState } from "react"
import { useNavigate, useParams } from "react-router"
import { AlarmClock, Bell, Building2, Check, FileText, Globe, History, LogOut, Phone, PhoneIncoming, PhoneMissed, PhoneOutgoing, ShieldCheck, Sparkles, Truck, Upload, Vibrate } from "lucide-react"
import { driverStore, useDriver } from "@/driver/store"
import { TabBar, callExtria, callTo } from "@/driver/shell"
import { Avatar, Btn, Card, Chip, Empty, Kv, ListRow, Note, Pills, Screen, SectionHead, UTabs, toast } from "@/mobile/kit"
import cn from "@/utils/cn"

export function Me() {
  const go = useNavigate()
  const s = useDriver()
  const missed = s.calls.filter((c) => c.dir === "Missed").length
  return (
    <Screen title="Me" canvas tabs={<TabBar />}>
      <Card className="flex items-center gap-3"><Avatar name={s.me.name} size={56} /><div className="flex-1"><p className="text-[17px] font-bold text-[#0B1020]">{s.me.name}</p><p className="text-[12px] text-[#7A8399]">Driver · {s.me.company}</p></div><Chip value="Active" /></Card>
      <SectionHead title="My work" />
      <Card className="py-1">
        <ListRow icon={<AlarmClock size={19} />} title="My Breaks" sub="Today and planned reminders" onClick={() => go("/breaks")} />
        <ListRow icon={<Phone size={19} />} tone={missed ? "red" : "blue"} title="Calls" sub={missed ? `${missed} missed` : "EXTRIA and your company"} onClick={() => go("/calls")} />
        <ListRow icon={<Truck size={19} />} title="My van" sub={s.me.van} />
      </Card>
      <SectionHead title="Settings" />
      <Card className="py-1">
        <ListRow icon={<Bell size={19} />} tone="purple" title="Alarm & wake-up" sub={`AI call after ${s.settings.aiAfter} sec`} onClick={() => go("/settings")} />
        <ListRow icon={<FileText size={19} />} tone="green" title="My documents" sub="Driving licence and ID" onClick={() => go("/documents")} />
        <ListRow icon={<Globe size={19} />} tone="grey" title="App language" sub={s.me.language} onClick={() => go("/settings")} />
      </Card>
      <SectionHead title="Help" />
      <Card className="py-1">
        <ListRow icon={<Phone size={19} />} tone="blue" title="Call EXTRIA" sub="Support and dispatch · recorded" onClick={() => callExtria()} />
        <ListRow icon={<Building2 size={19} />} tone="amber" title={`Call ${s.me.companyContact}`} sub={s.me.company} onClick={() => callTo(s.me.companyContact)} />
        <ListRow icon={<LogOut size={19} />} tone="red" title={<span className="text-[#DC2626]">Log out</span>} onClick={() => go("/login")} />
      </Card>
      <p className="mt-4 text-center text-[11px] text-[#A5ACBD]">You can call EXTRIA and your company. Talk to customers in the Transport Room.</p>
    </Screen>
  )
}

export function Calls() {
  const go = useNavigate()
  const s = useDriver()
  const [f, setF] = useState<"All" | "Missed">("All")
  const list = s.calls.filter((c) => f === "All" || c.dir === "Missed")
  return (
    <Screen title="Calls" back="/me" canvas bottom={<div className="flex gap-3"><Btn kind="outline" className="flex-1" onClick={() => callTo(s.me.companyContact)}>Call Company</Btn><Btn className="flex-1" icon={<Phone size={16} />} onClick={() => callExtria()}>Call EXTRIA</Btn></div>}>
      <Note icon={<ShieldCheck size={16} />}>Every call is recorded and written down. Wake-up calls from the EXTRIA AI are here too.</Note>
      <div className="mt-4"><Pills options={["All", "Missed"] as const} value={f} onChange={setF} /></div>
      <Card className="mt-4 py-1">
        {list.length === 0 && <Empty text="No calls." />}
        {list.map((c) => <ListRow key={c.id} tone={c.dir === "Missed" ? "red" : c.who.includes("AI") ? "purple" : "blue"} icon={c.dir === "Missed" ? <PhoneMissed size={18} /> : c.who.includes("AI") ? <Sparkles size={18} /> : c.dir === "Incoming" ? <PhoneIncoming size={18} /> : <PhoneOutgoing size={18} />} title={c.who.split(" · ")[0] + (c.who.includes("AI") ? " · Wake-up" : "")} sub={`${c.topic} · ${c.when}`} onClick={() => go(`/calls/${c.id}`)} right={<span className="text-[12px] text-[#A5ACBD]">{c.length}</span>} />)}
      </Card>
    </Screen>
  )
}

export function CallDetail() {
  const { id } = useParams()
  const s = useDriver()
  const c = s.calls.find((x) => x.id === id)
  const [tab, setTab] = useState<"Summary" | "Transcript">("Summary")
  if (!c) return <Screen title="Call" back="/calls"><Empty text="Not found." /></Screen>
  const ai = c.who.includes("AI")
  const ext = c.who.includes("EXTRIA")
  const person = c.who.split(" · ")[0]
  return (
    <Screen title="Call" back="/calls" bottom={!ai ? <Btn className="w-full" icon={<Phone size={16} />} onClick={() => (ext ? callExtria(c.topic, c.ref) : callTo(person, c.topic, c.ref))}>{c.dir === "Missed" ? "Call Back" : "Call Again"}</Btn> : undefined}>
      <div className="flex flex-col items-center text-center">
        {ai ? <span className="grid size-20 place-items-center rounded-full bg-[#F3EEFF] text-[#7C3AED]"><Sparkles size={34} /></span> : ext ? <span className="grid size-20 place-items-center rounded-full bg-[#315BEA] text-[22px] font-extrabold text-white">EX</span> : <Avatar name={person} size={80} />}
        <p className="mt-3 text-[18px] font-bold text-[#0B1020]">{c.who}</p>
        <p className="text-[12px] text-[#7A8399]">{c.dir} · {c.when}{c.ref ? ` · ${c.ref}` : ""}</p>
        <Chip value={c.dir === "Missed" ? "Missed" : "Completed"} className="mt-2" />
      </div>
      <div className="mt-5"><UTabs options={["Summary", "Transcript"] as const} value={tab} onChange={setTab} /></div>
      {tab === "Summary" && <div className="mt-4"><Note icon={<Sparkles size={16} />}><b>AI summary · </b>{c.summary}</Note></div>}
      {tab === "Transcript" && <div className="mt-4 flex flex-col gap-3">{c.lines.length === 0 && <Empty text="No transcript." />}{c.lines.map(([w, t], i) => w === "System" ? <p key={i} className="text-center text-[11px] text-[#A5ACBD]">{t}</p> : <div key={i} className={cn("max-w-[82%] rounded-[20px] px-4 py-2.5 text-[13px]", w === "You" ? "ml-auto rounded-br-md bg-[#315BEA] text-white" : "rounded-bl-md bg-[#F3F6FF] text-[#0B1020]")}><b className="block text-[11px] opacity-70">{w}</b>{t}</div>)}</div>}
    </Screen>
  )
}

export function Documents() {
  const [docs, setDocs] = useState([["Driving licence (C1)", "Expires 14 May 2029", "Valid"], ["ID card", "Expires 02 Aug 2030", "Valid"], ["Selfie check", "Checked 10 Jan 2026", "Passed"]])
  return (
    <Screen title="My Documents" back="/me" canvas>
      <Note>Your company and EXTRIA can see these. We remind you 30 days before anything expires.</Note>
      <Card className="mt-4 py-1">
        {docs.map(([n, e, st], i) => <ListRow key={n} icon={<FileText size={18} />} tone="green" title={n} sub={e} right={<div className="flex items-center gap-2"><Chip value={st} /><button aria-label={`Upload new ${n}`} onClick={() => { setDocs(docs.map((d, k) => (k === i ? [d[0], "Uploaded today", "Checking"] : d))); toast("Uploaded. EXTRIA is checking it.") }} className="grid size-8 place-items-center rounded-full bg-[#EEF2FF] text-[#315BEA]"><Upload size={14} /></button></div>} />)}
      </Card>
    </Screen>
  )
}

/** Alarm & wake-up settings. Telling the company is always on, for safety. */
export function AlarmSettings() {
  const s = useDriver()
  const set = (p: Partial<typeof s.settings>) => driverStore.set((x) => ({ ...x, settings: { ...x.settings, ...p } }))
  const Toggle = ({ on, onClick, label, locked }: { on: boolean; onClick?: () => void; label: string; locked?: boolean }) => (
    <button role="switch" aria-checked={on} aria-label={label} disabled={locked} onClick={onClick} className={cn("relative h-7 w-12 shrink-0 rounded-full transition", on ? "bg-[#315BEA]" : "bg-[#D5DCEF]", locked && "opacity-60")}><span className={cn("absolute top-1 size-5 rounded-full bg-white shadow transition-all", on ? "left-6" : "left-1")} /></button>
  )
  const Row = ({ icon, title, sub, right }: { icon: React.ReactNode; title: string; sub: string; right: React.ReactNode }) => <div className="flex items-center gap-3 border-b border-[#F1F3F8] py-3.5 last:border-0"><span className="grid size-10 place-items-center rounded-xl bg-[#EEF2FF] text-[#315BEA]">{icon}</span><div className="flex-1"><p className="text-[14px] font-semibold text-[#0B1020]">{title}</p><p className="text-[12px] text-[#7A8399]">{sub}</p></div>{right}</div>
  return (
    <Screen title="Alarm & Wake-up" back="/me" canvas>
      <Card className="py-1">
        <Row icon={<AlarmClock size={18} />} title="Loud alarm" sub="Rings even on silent" right={<Toggle label="Loud alarm" on={s.settings.sound} onClick={() => set({ sound: !s.settings.sound })} />} />
        <Row icon={<Vibrate size={18} />} title="Vibrate" sub="With the alarm" right={<Toggle label="Vibrate" on={s.settings.vibrate} onClick={() => set({ vibrate: !s.settings.vibrate })} />} />
        <Row icon={<Sparkles size={18} />} title="Wake-up call from EXTRIA AI" sub="If you don’t answer the alarm" right={<Toggle label="Wake-up call" on={s.settings.aiCall} onClick={() => set({ aiCall: !s.settings.aiCall })} />} />
      </Card>
      {s.settings.aiCall && (
        <>
          <SectionHead title="Call me after" />
          <div className="grid grid-cols-3 gap-2">{[30, 60, 120].map((n) => <button key={n} onClick={() => { set({ aiAfter: n }); toast("Saved") }} className={cn("flex h-12 items-center justify-center gap-1.5 rounded-2xl border-2 text-[14px] font-semibold", s.settings.aiAfter === n ? "border-[#315BEA] bg-[#F3F6FF] text-[#315BEA]" : "border-[#E8EBF3] bg-white text-[#5B6478]")}>{s.settings.aiAfter === n && <Check size={15} />}{n < 60 ? `${n} sec` : `${n / 60} min`}</button>)}</div>
        </>
      )}
      <SectionHead title="Always on, for your safety" />
      <Card><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-[#FDECEC] text-[#DC2626]"><ShieldCheck size={18} /></span><div className="flex-1"><p className="text-[14px] font-semibold text-[#0B1020]">Tell my company and EXTRIA</p><p className="text-[12px] text-[#7A8399]">If I don’t answer the alarm or the call, {s.me.companyContact} and EXTRIA Dispatch are told.</p></div><Toggle label="Tell my company" on locked /></div></Card>
      <SectionHead title="App language" />
      <div className="flex flex-wrap gap-2">{["Spanish", "English", "Romanian", "French", "Portuguese"].map((l) => <button key={l} onClick={() => { driverStore.set((x) => ({ ...x, me: { ...x.me, language: l } })); toast(`Language: ${l}`) }} className={cn("h-10 rounded-full px-4 text-[13px] font-semibold", s.me.language === l ? "bg-[#315BEA] text-white" : "border border-[#E3E7F0] bg-white text-[#5B6478]")}>{l}</button>)}</div>
      <div className="mt-6"><Kv items={[["Snoozes per alarm", "2 × 10 min"], ["Shared in the Transport Room", "Break start, new arrival, back on the road"]]} /></div>
      <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-[#A5ACBD]"><History size={12} /> Every alarm and call is saved in My Breaks</p>
    </Screen>
  )
}
