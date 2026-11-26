import { useEffect, useRef, useState } from "react";
import { api, Select, Chips, Modal, H, CodeBanner, Err, lab, box } from "./ui";
const TABS: [string, string][] = [["dash", "Dashboard"], ["students", "Students"], ["teachers", "Teachers"], ["parents", "Parents"], ["fees", "Fees"], ["news", "News"], ["setup", "Classes & subjects"]];
const parseCsv = (t: string) => { const L = t.split(/\r?\n/).filter((x) => x.trim()); const h = L[0].split(",").map((x) => x.trim().toLowerCase()); return L.slice(1).map((l) => { const c = l.split(",").map((x) => x.trim()); const o: any = {}; h.forEach((k, i) => (o[k] = c[i] || "")); return o; }); };

export default function Admin() {
  const [v, setV] = useState("dash"); const [d, setD] = useState<any>(null); const [m, setM] = useState<any>(null); const [err, setErr] = useState("");
  const load = async () => { try { const [meta, students, teachers, parents, news] = await Promise.all([api("admin/meta"), api("admin/students"), api("admin/teachers"), api("admin/parents"), api("news")]); setD({ ...meta, students, teachers, parents, news }); } catch (e: any) { setErr(e.message); } };
  useEffect(() => { load(); }, []);
  if (!d) return <div style={lab}>{err || "Loading…"}</div>;
  const cn = (id: string) => d.classes.find((c: any) => c.id === id)?.name || "?";
  const sn = (id: string) => d.subjects.find((s: any) => s.id === id)?.name || "?";
  const compulsory = (cid: string) => d.classSubjects.filter((x: any) => x.class_id === cid).map((x: any) => x.subject_id);
  const P = { d, load, cn, sn, compulsory, setM, setV };
  return (<div className="max-w-5xl">
    <nav className="flex gap-2 overflow-x-auto pb-3 mb-3 noprint" aria-label="Admin sections">{TABS.map(([k, l]) => <button key={k} className="btn whitespace-nowrap" style={{ background: v === k ? "var(--hl)" : "var(--surf)", padding: ".3rem .8rem" }} onClick={() => setV(k)}>{l}</button>)}</nav>
    <CodeBanner m={m} x={() => setM(null)} />
    {v === "dash" && <Dash {...P} />}{v === "students" && <Students {...P} />}{v === "teachers" && <Teachers {...P} />}
    {v === "parents" && <Parents {...P} />}{v === "fees" && <Fees {...P} />}{v === "news" && <News {...P} />}{v === "setup" && <Setup {...P} />}
  </div>);
}
function Dash({ d, setV }: any) {
  const [comp, setComp] = useState<any[] | null>(null);
  const loadC = () => api("admin/completeness").then(setComp).catch(() => setComp([]));
  useEffect(() => { loadC(); }, []);
  const unpaid = d.students.filter((s: any) => !s.paid).length;
  const cards = [["students", "Students", d.students.length], ["teachers", "Teachers", d.teachers.length], ["parents", "Parents", d.parents.length], ["fees", "Fees unpaid", unpaid]];
  return (<><H t="Dashboard" s={d.term.label} />
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-8">{cards.map(([k, l, n]) => <button key={k as string} onClick={() => setV(k)} className="text-left bg-white border-2 p-4" style={{ ...box, borderColor: k === "fees" ? "var(--red)" : "var(--ink)" }}><div className="text-4xl sm:text-5xl font-extrabold">{n}</div><div className="font-bold mt-1">{l}</div></button>)}</div>
    {!d.classes.length && <p className="mb-6 font-semibold">Start in “Classes & subjects”: add your classes and subjects first.</p>}
    <h2 className="text-xl font-bold mb-1">Result completeness</h2><p className="text-sm mb-3" style={lab}>A class's results reach parents only when every subject is submitted, every student is rated, and fees are paid. Unlocking a subject lets the teacher edit it and hides the class's results until it is submitted again.</p>
    <div className="grid md:grid-cols-2 gap-4">{(comp || []).filter((c) => c.students > 0).map((c) => { const total = c.items.length + 1, dn = c.items.filter((i: any) => i.submitted).length + (c.rated === c.students ? 1 : 0);
      return <div key={c.class_id} className="bg-white/90 border-2 p-4" style={{ borderColor: "var(--line)", borderRadius: 8 }}>
        <div className="flex justify-between font-bold"><span>{c.name} · {c.students} students</span><span style={{ color: c.complete ? "var(--ok)" : "var(--red)" }}>{c.complete ? "Released" : "Incomplete"}</span></div>
        <div className="h-2 my-2 rounded" style={{ background: "var(--line)" }}><div className="h-2 rounded" style={{ width: (dn / total) * 100 + "%", background: "var(--ok)" }} /></div>
        <ul className="text-sm">{c.items.map((i: any) => <li key={i.subject_id} className="flex justify-between items-center gap-2 py-0.5"><span>{i.name} <span style={{ color: i.submitted ? "var(--ok)" : "var(--red)" }}>{i.submitted ? "submitted" : "waiting on " + i.teachers}</span>{i.requested && <b style={{ color: "var(--red)" }}> · unlock requested</b>}</span>{i.submitted && <button className="btn" style={{ padding: ".1rem .5rem" }} onClick={async () => { await api("admin/unlock", "POST", { class_id: c.class_id, subject_id: i.subject_id }); loadC(); }}>Unlock</button>}</li>)}
          <li style={{ color: c.rated === c.students ? "var(--ok)" : "var(--red)" }}>Behaviour ratings: {c.rated} of {c.students}</li></ul></div>; })}
      {comp && !comp.some((c) => c.students > 0) && <p style={lab}>No students registered yet.</p>}</div></>);
}
function Students({ d, load, cn, sn, compulsory, setM }: any) {
  const [q, setQ] = useState(""); const [c, setC] = useState("All"); const [reg, setReg] = useState(false); const [sub, setSub] = useState<any>(null); const [imp, setImp] = useState<any>(null); const [err, setErr] = useState("");
  const first = d.classes[0]?.id || "";
  const [f, setF] = useState<any>({ name: "", gender: "F", class_id: first, subject_ids: compulsory(first), p: "new", pn: "", ph: "" });
  const file = useRef<any>(null);
  const rows = d.students.filter((s: any) => (c === "All" || s.class_id === c) && (s.name + s.adm_no).toLowerCase().includes(q.toLowerCase()));
  const save = async () => { setErr(""); try { const r = await api("admin/students", "POST", { name: f.name, gender: f.gender, class_id: f.class_id, subject_ids: f.subject_ids, ...(f.p === "new" ? { parent: { name: f.pn, phone: f.ph } } : { parent_id: f.p }) }); setM({ text: `${r.student.name} registered (${r.student.adm_no}).` + (r.parentCode ? ` Parent login code for ${r.parentName}:` : ` Linked to ${r.parentName}.`), code: r.parentCode }); setReg(false); setF({ ...f, name: "", pn: "", ph: "", p: "new" }); load(); } catch (e: any) { setErr(e.message); } };
  const upload = async (e: any) => { const fl = e.target.files?.[0]; if (!fl) return; try { setImp(await api("admin/students/import", "POST", { rows: parseCsv(await fl.text()) })); load(); } catch (x: any) { setImp({ created: 0, errors: [x.message], parents: [] }); } e.target.value = ""; };
  return (<><H t="Students" s="Register, import, and manage subjects." />
    <div className="flex flex-wrap gap-2 mb-4 items-center"><button className="btn pri" onClick={() => { setErr(""); setReg(true); }} disabled={!d.classes.length}>Register student</button><button className="btn" onClick={() => file.current.click()}>Upload CSV</button><input ref={file} type="file" accept=".csv,text/csv" hidden onChange={upload} />
      <div className="sm:ml-auto flex gap-2 flex-wrap"><input aria-label="Search students" className="field" style={{ width: "13rem" }} placeholder="Search name or ID…" value={q} onChange={(e) => setQ(e.target.value)} /><Select label="Class" value={c} onChange={setC} opts={[{ v: "All", l: "All classes" }, ...d.classes.map((x: any) => ({ v: x.id, l: x.name }))]} /></div></div>
    <div className="tscroll"><table className="w-full bg-white/80"><thead><tr><th>ID</th><th>Name</th><th>Class</th><th>Gender</th><th>Fees</th><th>Subjects</th></tr></thead><tbody>
      {rows.map((s: any) => <tr key={s.id}><td className="text-sm whitespace-nowrap">{s.adm_no}</td><td className="font-semibold">{s.name}</td><td className="whitespace-nowrap">{cn(s.class_id)}</td><td>{s.gender === "F" ? "Female" : "Male"}</td><td className="whitespace-nowrap" style={{ color: s.paid ? "var(--ok)" : "var(--red)" }}>● {s.paid ? "Paid" : "Unpaid"}</td><td><button className="btn" style={{ padding: ".15rem .6rem" }} onClick={() => setSub({ ...s })}>{s.subject_ids.length} subjects</button></td></tr>)}
      {!rows.length && <tr><td colSpan={6} style={lab}>No students found.</td></tr>}</tbody></table></div>
    {reg && <Modal t="Register student" x={() => setReg(false)}><div className="flex flex-col gap-3">
      <input aria-label="Full name" className="field" placeholder="Full name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <div className="flex gap-2"><Select label="Gender" w="45%" value={f.gender} onChange={(v: string) => setF({ ...f, gender: v })} opts={[{ v: "F", l: "Female" }, { v: "M", l: "Male" }]} /><Select label="Class" w="55%" value={f.class_id} onChange={(v: string) => setF({ ...f, class_id: v, subject_ids: compulsory(v) })} opts={d.classes.map((x: any) => ({ v: x.id, l: x.name }))} /></div>
      <div><div className="text-sm font-bold mb-1">Subjects (the class's compulsory ones are ticked)</div><Chips opts={d.subjects.map((x: any) => ({ v: x.id, l: x.name }))} val={f.subject_ids} on={(v) => setF({ ...f, subject_ids: v })} /></div>
      <Select search label="Parent" w="100%" value={f.p} onChange={(v: string) => setF({ ...f, p: v })} opts={[{ v: "new", l: "Create new parent" }, ...d.parents.map((p: any) => ({ v: p.id, l: `${p.name} · ${p.phone || "no phone"}${p.children.length ? " · " + p.children.map((k: any) => k.name).join(", ") : ""}` }))]} />
      {f.p === "new" && <div className="flex gap-2 flex-wrap"><input aria-label="Parent name" className="field" style={{ flex: "1 1 10rem" }} placeholder="Parent name" value={f.pn} onChange={(e) => setF({ ...f, pn: e.target.value })} /><input aria-label="Parent phone" className="field" style={{ flex: "1 1 10rem" }} placeholder="Phone number" inputMode="tel" value={f.ph} onChange={(e) => setF({ ...f, ph: e.target.value })} /></div>}
      <Err e={err} /><button className="btn pri" onClick={save}>Register student</button></div></Modal>}
    {sub && <Modal t={"Subjects · " + sub.name} x={() => setSub(null)}><Chips opts={d.subjects.map((x: any) => ({ v: x.id, l: x.name }))} val={sub.subject_ids} on={(v) => setSub({ ...sub, subject_ids: v })} />
      <button className="btn pri mt-4" onClick={async () => { await api("admin/students/" + sub.id, "PUT", { subject_ids: sub.subject_ids }); setSub(null); load(); }}>Save subjects</button></Modal>}
    {imp && <Modal t="Import finished" x={() => setImp(null)}><p><b>{imp.created}</b> students added.</p>
      {imp.errors.length > 0 && <div className="mt-2 text-sm" style={{ color: "var(--red)" }}>{imp.errors.map((e: string) => <div key={e}>{e}</div>)}</div>}
      {imp.parents.length > 0 && <><div className="font-bold mt-3">New parent codes (shown once)</div><div className="tscroll"><table className="w-full text-sm"><tbody>{imp.parents.map((p: any) => <tr key={p.code}><td>{p.parent}</td><td className="tracking-widest font-bold">{p.code}</td></tr>)}</tbody></table></div>
        <button className="btn mt-3" onClick={() => { try { navigator.clipboard.writeText(imp.parents.map((p: any) => p.parent + "\t" + p.code).join("\n")); } catch { /* empty */ } }}>Copy all</button></>}
      <p className="text-sm mt-3" style={lab}>CSV columns: name, gender, class, parent_name, parent_phone. In Excel, use Save As CSV.</p></Modal>}</>);
}
function Teachers({ d, load, cn, sn, setM }: any) {
  const [reg, setReg] = useState<any>(null); const [err, setErr] = useState("");
  const save = async () => { setErr(""); const b = { name: reg.n, subject_ids: reg.s, class_ids: reg.c }; try { if (reg.id) { await api("admin/teachers/" + reg.id, "PUT", b); } else { const r = await api("admin/teachers", "POST", b); setM({ text: `${r.name} registered. Login code:`, code: r.code }); } setReg(null); load(); } catch (e: any) { setErr(e.message); } };
  const code = async (t: any) => { const r = await api(`admin/users/${t.id}/code`, "POST"); setM({ text: `New login code for ${t.name}:`, code: r.code }); };
  return (<><H t="Teachers" s="Subjects, classes, form teachers and login codes." />
    <button className="btn pri mb-4" onClick={() => { setErr(""); setReg({ id: null, n: "", s: [], c: [] }); }}>Register teacher</button>
    <div className="tscroll"><table className="w-full bg-white/80 mb-8"><thead><tr><th>Teacher</th><th>Subjects</th><th>Classes</th><th /></tr></thead><tbody>
      {d.teachers.map((t: any) => <tr key={t.id}><td className="font-semibold whitespace-nowrap">{t.name}</td><td>{t.subject_ids.map(sn).join(", ") || "—"}</td><td>{t.class_ids.map(cn).join(", ") || "—"}</td><td className="whitespace-nowrap"><button className="btn" style={{ padding: ".15rem .6rem" }} onClick={() => code(t)}>New code</button> <button className="btn" style={{ padding: ".15rem .6rem" }} onClick={() => { setErr(""); setReg({ id: t.id, n: t.name, s: t.subject_ids, c: t.class_ids }); }}>Edit</button></td></tr>)}
      {!d.teachers.length && <tr><td colSpan={4} style={lab}>No teachers yet.</td></tr>}</tbody></table></div>
    <h2 className="text-xl font-bold mb-1">Form teachers</h2><p className="text-sm mb-3" style={lab}>The form teacher fills behaviour, skills and comments for the class.</p>
    <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">{d.classes.map((c: any) => <div key={c.id} className="bg-white/90 border-2 p-3" style={{ borderColor: "var(--line)", borderRadius: 8 }}><div className="font-bold mb-1">{c.name}</div>
      <Select label={"Form teacher " + c.name} w="100%" value={d.teachers.find((t: any) => t.form_class_ids.includes(c.id))?.id || ""} onChange={async (v: string) => { await api("admin/form-teachers", "PUT", { class_id: c.id, teacher_id: v }); load(); }} opts={d.teachers.map((t: any) => ({ v: t.id, l: t.name }))} /></div>)}</div>
    {reg && <Modal t={reg.id ? "Edit teacher" : "Register teacher"} x={() => setReg(null)}><div className="flex flex-col gap-4">
      <input aria-label="Teacher name" className="field" placeholder="Full name" value={reg.n} onChange={(e) => setReg({ ...reg, n: e.target.value })} />
      <div><div className="text-sm font-bold mb-1">Subjects taught</div><Chips opts={d.subjects.map((x: any) => ({ v: x.id, l: x.name }))} val={reg.s} on={(v) => setReg({ ...reg, s: v })} /></div>
      <div><div className="text-sm font-bold mb-1">Classes taught</div><Chips opts={d.classes.map((x: any) => ({ v: x.id, l: x.name }))} val={reg.c} on={(v) => setReg({ ...reg, c: v })} /></div>
      <Err e={err} /><button className="btn pri" onClick={save}>{reg.id ? "Save changes" : "Register teacher"}</button></div></Modal>}</>);
}
function Parents({ d, cn, setM }: any) {
  const [q, setQ] = useState(""); const [c, setC] = useState("All");
  const rows = d.parents.filter((p: any) => (c === "All" || p.children.some((k: any) => k.class_id === c)) && (p.name + p.phone + p.children.map((k: any) => k.name).join(" ")).toLowerCase().includes(q.toLowerCase()));
  return (<><H t="Parents" s="One login code per parent covers all their children." />
    <div className="flex gap-2 flex-wrap mb-4"><input aria-label="Search parents" className="field" style={{ width: "16rem" }} placeholder="Search parent, phone or child…" value={q} onChange={(e) => setQ(e.target.value)} /><Select label="Class filter" value={c} onChange={setC} opts={[{ v: "All", l: "All classes" }, ...d.classes.map((x: any) => ({ v: x.id, l: x.name }))]} /></div>
    <div className="tscroll"><table className="w-full bg-white/80"><thead><tr><th>Parent</th><th>Phone</th><th>Children</th><th /></tr></thead><tbody>
      {rows.map((p: any) => <tr key={p.id}><td className="font-semibold whitespace-nowrap">{p.name}</td><td className="whitespace-nowrap">{p.phone || "—"}</td><td>{p.children.map((k: any) => `${k.name} (${cn(k.class_id)})`).join(", ")}</td><td><button className="btn" style={{ padding: ".15rem .6rem" }} onClick={async () => { const r = await api(`admin/users/${p.id}/code`, "POST"); setM({ text: `New login code for ${p.name}:`, code: r.code }); }}>New code</button></td></tr>)}
      {!rows.length && <tr><td colSpan={4} style={lab}>No parents found.</td></tr>}</tbody></table></div></>);
}
function Fees({ d, load, cn }: any) {
  const [q, setQ] = useState(""); const [f, setF] = useState("unpaid"); const [cl, setCl] = useState("All");
  const rows = d.students.filter((s: any) => (f === "all" || !s.paid) && (cl === "All" || s.class_id === cl) && s.name.toLowerCase().includes(q.toLowerCase()));
  return (<><H t="School fees" s={`${d.term.label}. Results stay hidden from parents until fees are marked paid.`} />
    <div className="flex gap-2 flex-wrap mb-4"><input aria-label="Search students" className="field" style={{ width: "14rem" }} placeholder="Search student…" value={q} onChange={(e) => setQ(e.target.value)} /><Select label="Class" value={cl} onChange={setCl} opts={[{ v: "All", l: "All classes" }, ...d.classes.map((x: any) => ({ v: x.id, l: x.name }))]} /><Select label="Show" value={f} onChange={setF} opts={[{ v: "unpaid", l: "Unpaid only" }, { v: "all", l: "Everyone" }]} /></div>
    <div className="tscroll"><table className="w-full bg-white/80"><thead><tr><th>Student</th><th>Class</th><th>Parent</th><th /></tr></thead><tbody>
      {rows.map((s: any) => <tr key={s.id}><td className="font-semibold">{s.name}</td><td className="whitespace-nowrap">{cn(s.class_id)}</td><td>{s.parent?.name} · {s.parent?.phone}</td><td><button className="btn" style={{ padding: ".15rem .7rem", background: s.paid ? "var(--surf)" : "var(--hl)" }} onClick={async () => { await api("admin/fees", "PUT", { student_id: s.id, paid: !s.paid }); load(); }}>{s.paid ? "Paid · undo" : "Mark paid"}</button></td></tr>)}
      {!rows.length && <tr><td colSpan={4} style={lab}>Nothing to show.</td></tr>}</tbody></table></div></>);
}
function News({ d, load }: any) {
  const [t, setT] = useState(""); const [b, setB] = useState(""); const [err, setErr] = useState("");
  return (<><H t="News for parents" s="Parents see this first when they log in." />
    <div className="flex flex-col gap-2 bg-white/80 p-3 border-2 mb-5" style={{ borderColor: "var(--line)", borderRadius: 8 }}><input aria-label="Headline" className="field" placeholder="Headline" value={t} onChange={(e) => setT(e.target.value)} /><textarea aria-label="Message" className="field" rows={3} placeholder="What should parents know?" value={b} onChange={(e) => setB(e.target.value)} /><Err e={err} />
      <button className="btn pri self-start" onClick={async () => { try { await api("admin/news", "POST", { title: t, body: b }); setT(""); setB(""); setErr(""); load(); } catch (e: any) { setErr(e.message); } }}>Post news</button></div>
    <ul className="flex flex-col gap-3">{d.news.map((n: any) => <li key={n.id} className="bg-white/90 border-2 p-3 flex gap-3 items-start" style={{ borderColor: "var(--line)", borderRadius: 8 }}><div className="flex-1"><div className="font-bold">{n.title}</div><div className="text-sm" style={lab}>{new Date(n.at).toLocaleDateString()} · {n.body}</div></div><button className="btn" style={{ padding: ".15rem .6rem" }} onClick={async () => { await api("admin/news/" + n.id, "DELETE"); load(); }}>Delete</button></li>)}</ul></>);
}
function Settings({ d, load }: any) {
  const [s, setS] = useState<any>(null); const [t, setT] = useState(""); const [ask, setAsk] = useState(false); const [msg, setMsg] = useState("");
  useEffect(() => { api("admin/settings").then(setS); }, []);
  if (!s) return null;
  return (<div className="grid md:grid-cols-2 gap-4 mb-8">
    <div className="bg-white/90 border-2 p-3 flex flex-col gap-2" style={{ borderColor: "var(--line)", borderRadius: 8 }}><div className="font-bold">School details on the report card</div>
      <input aria-label="School name" className="field" placeholder="School name" value={s.school_name} onChange={(e) => setS({ ...s, school_name: e.target.value })} /><input aria-label="Principal's name" className="field" placeholder="Principal's name" value={s.principal} onChange={(e) => setS({ ...s, principal: e.target.value })} /><input aria-label="Next term begins" className="field" placeholder="Next term begins, e.g. Monday 5 January" value={s.resumption} onChange={(e) => setS({ ...s, resumption: e.target.value })} />
      <div className="flex items-center gap-3"><button className="btn pri" onClick={async () => { await api("admin/settings", "PUT", s); setMsg("Saved."); }}>Save</button><span style={{ color: "var(--ok)" }}>{msg}</span></div></div>
    <div className="bg-white/90 border-2 p-3 flex flex-col gap-2" style={{ borderColor: "var(--line)", borderRadius: 8 }}><div className="font-bold">Term</div><p className="text-sm" style={lab}>Current: {d.term.label}. Starting a new term keeps the old results in the archive and begins a fresh score sheet.</p>
      <input aria-label="New term name" className="field" placeholder="e.g. 3rd Term 2025/2026" value={t} onChange={(e) => setT(e.target.value)} /><button className="btn self-start" disabled={!t.trim()} onClick={() => setAsk(true)}>Start new term</button></div>
    {ask && <Modal t="Start a new term?" x={() => setAsk(false)}><p><b>{t}</b> becomes the current term. Teachers start with empty score sheets and parents see {d.term.label} under the term picker.</p><div className="flex gap-2 mt-4"><button className="btn pri" onClick={async () => { await api("admin/terms", "POST", { label: t }); setAsk(false); setT(""); load(); }}>Start new term</button><button className="btn" onClick={() => setAsk(false)}>Cancel</button></div></Modal>}</div>);
}
function Setup({ d, load }: any) {
  const [c, setC] = useState(""); const [s, setS] = useState(""); const [err, setErr] = useState("");
  const add = async (p: string, name: string, clear: () => void) => { try { await api(p, "POST", { name }); clear(); setErr(""); load(); } catch (e: any) { setErr(e.message); } };
  return (<><H t="Classes & subjects" s="Tick each class's compulsory subjects once. New students get them automatically; electives are chosen per student." /><Err e={err} /><Settings d={d} load={load} />
    <div className="grid sm:grid-cols-2 gap-4 mb-6">
      <div className="flex gap-2"><input aria-label="New class" className="field" placeholder="New class, e.g. SS 1 Science" value={c} onChange={(e) => setC(e.target.value)} /><button className="btn pri" onClick={() => add("admin/classes", c, () => setC(""))}>Add</button></div>
      <div className="flex gap-2"><input aria-label="New subject" className="field" placeholder="New subject" value={s} onChange={(e) => setS(e.target.value)} /><button className="btn pri" onClick={() => add("admin/subjects", s, () => setS(""))}>Add</button></div></div>
    <div className="flex flex-col gap-4">{d.classes.map((cl: any) => { const cur = d.classSubjects.filter((x: any) => x.class_id === cl.id).map((x: any) => x.subject_id);
      return <div key={cl.id} className="bg-white/90 border-2 p-3" style={{ borderColor: "var(--line)", borderRadius: 8 }}><div className="font-bold mb-2">{cl.name} · compulsory subjects</div>
        <Chips opts={d.subjects.map((x: any) => ({ v: x.id, l: x.name }))} val={cur} on={async (v) => { await api("admin/class-subjects", "PUT", { class_id: cl.id, subject_ids: v }); load(); }} /></div>; })}</div></>);
}
