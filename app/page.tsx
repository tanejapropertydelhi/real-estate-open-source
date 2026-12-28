"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

type Lead = {
  id: string;
  client_name: string;
  mobile: string;
  requirement: string;
  area: string | null;
  budget: string | null;
  property_type: string | null;
  status: string;
  follow_up_at: string | null;
  notes: string | null;
  created_at: string;
};

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const supabase: SupabaseClient | null = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

const emptyForm = {
  client_name: "", mobile: "", requirement: "", area: "Shastri Nagar",
  budget: "", property_type: "Rent", notes: "", follow_up_at: ""
};

export default function Home() {
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [leads, setLeads] = useState<Lead[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);

  async function loadLeads() {
    if (!supabase) return;
    const { data, error } = await supabase.from("leads").select("*").order("created_at", { ascending: false });
    if (error) setMessage(error.message);
    else setLeads((data ?? []) as Lead[]);
  }

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) loadLeads();
  }, [session]);

  async function signIn(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setMessage(error ? error.message : "Login successful.");
    setBusy(false);
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setLeads([]);
  }

  async function addLead(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage("");
    const { error } = await supabase.from("leads").insert({
      client_name: form.client_name.trim(),
      mobile: form.mobile.trim(),
      requirement: form.requirement.trim(),
      area: form.area.trim() || "Shastri Nagar",
      budget: form.budget.trim() || null,
      property_type: form.property_type,
      notes: form.notes.trim() || null,
      follow_up_at: form.follow_up_at ? new Date(form.follow_up_at).toISOString() : null,
      status: "New"
    });
    if (error) setMessage(error.message);
    else {
      setMessage("Lead saved.");
      setForm(emptyForm);
      setShowForm(false);
      await loadLeads();
    }
    setBusy(false);
  }

  async function changeStatus(id: string, status: string) {
    if (!supabase) return;
    const { error } = await supabase.from("leads").update({ status }).eq("id", id);
    if (error) setMessage(error.message); else await loadLeads();
  }

  const filtered = useMemo(() => leads.filter((lead) => {
    const term = search.toLowerCase();
    const matches = [lead.client_name, lead.mobile, lead.area ?? "", lead.requirement].some(v => v.toLowerCase().includes(term));
    return matches && (statusFilter === "All" || lead.status === statusFilter);
  }), [leads, search, statusFilter]);

  const counts = useMemo(() => ({
    total: leads.length,
    fresh: leads.filter(l => l.status === "New").length,
    active: leads.filter(l => ["Interested", "Negotiation", "Visit Scheduled"].includes(l.status)).length,
    closed: leads.filter(l => ["Closed", "Deal Done"].includes(l.status)).length
  }), [leads]);

  if (!supabase) return <main className="screen"><section className="panel narrow"><div className="brand">TP</div><h1>Connect your CRM</h1><p>Add the Supabase project URL and publishable key in Vercel Environment Variables.</p><code>NEXT_PUBLIC_SUPABASE_URL</code><code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code></section></main>;

  if (!session) return <main className="screen"><section className="panel login"><div className="brand">TP</div><p className="eyebrow">TANEJA PROPERTY DELHI</p><h1>CRM Login</h1><p className="muted">Sign in with the team account created in Supabase Authentication.</p><form onSubmit={signIn} className="stack"><label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="username" /></label><label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" /></label><button disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button></form>{message && <p className="notice">{message}</p>}<p className="tiny">Team accounts are created by the administrator. Public sign-up is disabled in this CRM.</p></section></main>;

  return <main className="app">
    <header className="topbar"><div className="brand small">TP</div><div><p className="eyebrow">TANEJA PROPERTY DELHI</p><strong>Property CRM</strong></div><button className="secondary logout" onClick={signOut}>Sign out</button></header>
    <section className="welcome"><div><p className="eyebrow">WORKSPACE</p><h1>Lead Management</h1><p className="muted">Track enquiries, property requirements and follow-ups.</p></div><button onClick={() => setShowForm(v => !v)}>{showForm ? "Close form" : "+ Add lead"}</button></section>
    <section className="stats"><article><span>Total leads</span><b>{counts.total}</b></article><article><span>New</span><b>{counts.fresh}</b></article><article><span>Active</span><b>{counts.active}</b></article><article><span>Closed</span><b>{counts.closed}</b></article></section>
    {showForm && <section className="panel"><h2>New enquiry</h2><form className="leadform" onSubmit={addLead}>
      <label>Client name<input value={form.client_name} onChange={e => setForm({...form, client_name:e.target.value})} required /></label>
      <label>Mobile number<input value={form.mobile} onChange={e => setForm({...form, mobile:e.target.value})} required inputMode="tel" /></label>
      <label>Requirement<input value={form.requirement} onChange={e => setForm({...form, requirement:e.target.value})} placeholder="2 BHK, 3 BHK, shop..." required /></label>
      <label>Area<input value={form.area} onChange={e => setForm({...form, area:e.target.value})} /></label>
      <label>Budget<input value={form.budget} onChange={e => setForm({...form, budget:e.target.value})} placeholder="e.g. 25k rent / 80 lakh" /></label>
      <label>Type<select value={form.property_type} onChange={e => setForm({...form, property_type:e.target.value})}><option>Rent</option><option>Buy</option><option>Sell</option><option>Commercial</option><option>Other</option></select></label>
      <label>Next follow-up<input type="datetime-local" value={form.follow_up_at} onChange={e => setForm({...form, follow_up_at:e.target.value})} /></label>
      <label className="wide">Notes<textarea value={form.notes} onChange={e => setForm({...form, notes:e.target.value})} rows={3} /></label>
      <div className="wide actions"><button disabled={busy}>{busy ? "Saving..." : "Save lead"}</button></div>
    </form></section>}
    <section className="toolbar"><input aria-label="Search leads" placeholder="Search name, mobile or area..." value={search} onChange={e => setSearch(e.target.value)} /><select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option>All</option><option>New</option><option>Interested</option><option>Visit Scheduled</option><option>Negotiation</option><option>Closed</option><option>Deal Done</option><option>Not Interested</option></select></section>
    {message && <p className="notice">{message}</p>}
    <section className="panel tablepanel"><div className="tablehead"><h2>Enquiries</h2><span>{filtered.length} records</span></div>
      {filtered.length === 0 ? <p className="empty">No leads found. Add your first enquiry.</p> : <div className="tablewrap"><table><thead><tr><th>Client</th><th>Requirement</th><th>Area</th><th>Budget</th><th>Status</th><th>Follow-up</th></tr></thead><tbody>{filtered.map(lead => <tr key={lead.id}><td><strong>{lead.client_name}</strong><small>{lead.mobile}</small></td><td>{lead.requirement}<small>{lead.property_type ?? ""}</small></td><td>{lead.area ?? "—"}</td><td>{lead.budget ?? "—"}</td><td><select value={lead.status} onChange={e => changeStatus(lead.id, e.target.value)}><option>New</option><option>Interested</option><option>Visit Scheduled</option><option>Negotiation</option><option>Closed</option><option>Deal Done</option><option>Not Interested</option></select></td><td>{lead.follow_up_at ? new Date(lead.follow_up_at).toLocaleString("en-IN") : "—"}</td></tr>)}</tbody></table></div>}
    </section>
    <footer>© {new Date().getFullYear()} Taneja Property Delhi · Internal team CRM</footer>
  </main>;
}
