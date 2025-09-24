
  // Minimal, gyldig komponent. Byg herfra.
  import React, { useState, useEffect } from "react";

  /* ====== Små UI-stubs (erstatning for shadcn/ui + lucide) ====== */
  function Card({ children, style }) {
    return (
      <div
        style={{
          border: "1px solid #e5e7eb",
          borderRadius: 12,
          padding: 12,
          background: "#fff",
          ...style,
        }}
      >
        {children}
      </div>
    );
  }
  function CardHeader({ children, style }) {
    return <div style={{ marginBottom: 8, ...style }}>{children}</div>;
  }
  function CardTitle({ children, style, className }) {
    return (
      <div style={{ fontWeight: 600, fontSize: 16, ...style }} className={className}>
        {children}
      </div>
    );
  }
  function CardContent({ children, style }) {
    return <div style={{ ...style }}>{children}</div>;
  }
  function Button({ children, onClick, variant = "default", style, ...rest }) {
    const base = {
      height: 36,
      padding: "0 12px",
      borderRadius: 8,
      border: "1px solid #d1d5db",
      background: "#f9fafb",
      cursor: "pointer",
    };
    const styles =
      variant === "secondary"
        ? { background: "#eef2ff", borderColor: "#c7d2fe" }
        : variant === "ghost"
        ? { background: "transparent", borderColor: "transparent" }
        : {};
    return (
      <button onClick={onClick} style={{ ...base, ...styles, ...style }} {...rest}>
        {children}
      </button>
    );
  }
  function Input(props) {
    return (
      <input
        {...props}
        style={{
          height: 36,
          borderRadius: 8,
          border: "1px solid #e5e7eb",
          padding: "0 10px",
          width: "100%",
          ...(props.style || {}),
        }}
      />
    );
  }
  function Label({ htmlFor, children, style }) {
    return (
      <label htmlFor={htmlFor} style={{ fontSize: 12, color: "#4b5563", ...style }}>
        {children}
      </label>
    );
  }
  /* simple “ikoner” */
  const Coins = ({ className }) => <span className={className} style={{ marginRight: 6 }}>💰</span>;
  const Plus = ({ className }) => <span className={className}>➕</span>;
  const Trash2 = ({ className }) => <span className={className}>🗑️</span>;
  const ArrowLeft = ({ className }) => <span className={className}>←</span>;
  const Settings = ({ className }) => <span className={className}>⚙️</span>;
  
  /* ====== Helpers (fra din fil) ====== */
  function genId() {
    if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
    return "id_" + Math.random().toString(36).slice(2);
  }
  function useLocalStorage(key, initialValue) {
    const [value, setValue] = useState(() => {
      try {
        const item = window.localStorage.getItem(key);
        return item ? JSON.parse(item) : initialValue;
      } catch {
        return initialValue;
      }
    });
    useEffect(() => {
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
      } catch {}
    }, [key, value]);
    return [value, setValue];
  }
  function formatDKK(n) {
    if (n === null || n === undefined || Number.isNaN(n)) return "-";
    try {
      return new Intl.NumberFormat("da-DK", {
        style: "currency",
        currency: "DKK",
        maximumFractionDigits: 0,
      }).format(n || 0);
    } catch {
      return `${n} kr`;
    }
  }
  function getCurrentMonth() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    return `${d.getFullYear()}-${m}`;
  }
  function sumList(list) {
    return (list || []).reduce((s, it) => s + (Number(it.amount) || 0), 0);
  }
  function prevMonthKey(ym) {
    const [y, m] = ym.split("-").map((v) => parseInt(v, 10));
    const d = new Date(y, (m - 1) - 1, 1);
    const yy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    return `${yy}-${mm}`;
  }
  function addMonthsToYM(ym, add) {
    const [y, m] = ym.split("-").map((v) => parseInt(v, 10));
    const d = new Date(y, (m - 1) + add, 1);
    const yy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    return `${yy}-${mm}`;
  }
  function monthsDiff(fromYM, toYM) {
    try {
      const [fy, fm] = fromYM.split("-").map((v) => parseInt(v, 10));
      const [ty, tm] = toYM.split("-").map((v) => parseInt(v, 10));
      return (ty - fy) * 12 + (tm - fm);
    } catch {
      return 0;
    }
  }
  function isDueInMonth(item, ym) {
    const interval = Math.max(1, Number(item?.interval) || 1);
    const start = item?.start || "2000-01";
    const diff = monthsDiff(start, ym);
    return diff >= 0 && diff % interval === 0;
  }
  function nextDueMonth(item, fromYM) {
    const interval = Math.max(1, Number(item?.interval) || 1);
    const start = item?.start || "2000-01";
    const diff = monthsDiff(start, fromYM);
    if (diff <= 0) return start;
    const rem = diff % interval;
    return rem === 0 ? fromYM : addMonthsToYM(fromYM, interval - rem);
  }
  function deepCopyList(list) {
    return (list || []).map((it) => ({
      id: genId(),
      label: it.label || "",
      amount: it.amount || 0,
      start: it.start || "2000-01",
      interval: it.interval || 1,
    }));
  }
  function hasAnyData(m) {
    if (!m) return false;
    return (
      (m.fixedList && m.fixedList.length > 0) ||
      (m.spendList && m.spendList.length > 0) ||
      (m.vars && m.vars.length > 0) ||
      !!Number(m.income)
    );
  }
  function findCarryoverLists(month, store) {
    try {
      const candidate = prevMonthKey(month);
      if (store && store[candidate] && (store[candidate].fixedList || store[candidate].spendList)) {
        return {
          fixedList: deepCopyList(store[candidate].fixedList),
          spendList: deepCopyList(store[candidate].spendList),
        };
      }
      const keys = Object.keys(store || {})
        .filter((k) => /^\d{4}-\d{2}$/.test(k) && k < month)
        .sort();
      const last = keys.length ? keys[keys.length - 1] : null;
      if (last) {
        return {
          fixedList: deepCopyList(store[last].fixedList),
          spendList: deepCopyList(store[last].spendList),
        };
      }
    } catch {}
    return { fixedList: [], spendList: [] };
  }
  function sumFixedForMonth(list, ym) {
    return (list || []).reduce((s, it) => s + (isDueInMonth(it, ym) ? (Number(it.amount) || 0) : 0), 0);
  }
  
  /* ====== Beregninger ====== */
  function computePayout(income, fixed, varsArray) {
    const i = Number(income) || 0;
    const f = Number(fixed) || 0;
    const v = (varsArray || []).reduce((s, a) => s + (Number(a) || 0), 0);
    return i - f - v;
  }
  function computeMinimumPayout(companyDisponibel, privateNeed) {
    const d = Number(companyDisponibel) || 0;
    const need = Number(privateNeed) || 0;
    const payout = Math.max(0, Math.min(d, need));
    const deficit = Math.max(0, need - d);
    const leftover = d - payout;
    return { payout, deficit, leftover };
  }
  function runDevTests() {
    if (typeof window === "undefined") return;
    if (window.__payoutTestsDone) return;
    window.__payoutTestsDone = true;
    try {
      console.assert(computePayout(150000, 30000, [1000]) === 119000, "computePayout basic");
      let r = computeMinimumPayout(119000, 56000);
      console.assert(r.payout === 56000 && r.deficit === 0 && r.leftover === 63000, "min payout ample");
      r = computeMinimumPayout(40000, 50000);
      console.assert(r.payout === 40000 && r.deficit === 10000 && r.leftover === 0, "clamp");
      r = computeMinimumPayout(0, 0);
      console.assert(r.payout === 0 && r.deficit === 0 && r.leftover === 0, "zeros");
      console.assert(sumList([{ amount: "10" }, { amount: 5 }]) === 15, "sumList");
      const fake = { "2025-09": { fixedList: [{ amount: 100 }], spendList: [{ amount: 50 }] } };
      const c = findCarryoverLists("2025-10", fake);
      console.assert(sumList(c.fixedList) === 100 && sumList(c.spendList) === 50, "carryover");
      console.assert(monthsDiff("2025-01", "2025-03") === 2, "monthsDiff");
      console.assert(isDueInMonth({ start: "2025-01", interval: 2 }, "2025-03") === true, "due every 2");
      console.assert(nextDueMonth({ start: "2025-01", interval: 3 }, "2025-02") === "2025-03", "next due");
    } catch (e) {
      console.warn("Dev tests error:", e);
    }
  }
  
  /* ====== App-roden (viser samme layout som din) ====== */
  export default function MyComponent() {
    useEffect(() => runDevTests(), []);
  
    return (
      <div style={{ minHeight: "60vh", width: "100%", background: "#f9fafb", padding: 16 }}>
        <div style={{ maxWidth: 880, margin: "0 auto" }}>
          <header style={{ marginBottom: 16 }}>
            <h1 style={{ fontSize: 22, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
              <Coins /> Udbetalings-beregner (light)
            </h1>
            <p style={{ fontSize: 13, color: "#4b5563" }}>
              Indtast indtægt (virksomhed). Redigér faste/forbrug på deres faner. Forsiden beregner mindste udbetaling
              der dækker privat behov.
            </p>
          </header>
          <PayoutApp />
        </div>
      </div>
    );
  }
  
  /* ====== View-controller ====== */
  function PayoutApp() {
    const [view, setView] = useState("main"); // main | fixed | spend
    return (
      <>
        {view === "main" && <PayoutCard onGoFixed={() => setView("fixed")} onGoSpend={() => setView("spend")} />}
        {view === "fixed" && <FixedCard onBack={() => setView("main")} />}
        {view === "spend" && <SpendCard onBack={() => setView("main")} />}
      </>
    );
  }
  
  /* ====== Forside ====== */
  function PayoutCard({ onGoFixed, onGoSpend }) {
    const [month, setMonth] = useLocalStorage("payout:month", getCurrentMonth());
    const [store, setStore] = useLocalStorage("payout:data", {});
  
    // init / carryover
    useEffect(() => {
      if (!month) return;
      setStore((prev) => {
        const current = prev || {};
        const m = current[month];
        const earlierKeys = Object.keys(current).filter((k) => /^\d{4}-\d{2}$/.test(k) && k < month);
        const hasEarlierData = earlierKeys.some(
          (k) => (current[k]?.fixedList?.length || 0) > 0 || (current[k]?.spendList?.length || 0) > 0
        );
        const needsInit = !m || (m.__initialized !== true && !hasAnyData(m) && hasEarlierData);
        if (!needsInit) return current;
  
        const carry = findCarryoverLists(month, current);
        const nextMonthObj = {
          income: m?.income || 0,
          vars: [],
          fixedList: (m?.fixedList && m.fixedList.length > 0) ? m.fixedList : carry.fixedList,
          spendList: (m?.spendList && m.spendList.length > 0) ? m.spendList : carry.spendList,
          fixed: sumFixedForMonth((m?.fixedList && m.fixedList.length > 0) ? m.fixedList : carry.fixedList, month),
          spend: sumList((m?.spendList && m.spendList.length > 0) ? m.spendList : carry.spendList),
          __initialized: true,
        };
        return { ...current, [month]: nextMonthObj };
      });
    }, [month, setStore]);
  
    const data = (store && store[month]) || {
      income: 0,
      fixed: 0,
      spend: 0,
      vars: [],
      fixedList: [],
      spendList: [],
    };
  
    const fixedFromList = sumFixedForMonth(data.fixedList, month);
    const spendFromList = sumList(data.spendList);
  
    // sync totals
    useEffect(() => {
      setStore((prev) => {
        const current = prev || {};
        const m = current[month];
        if (!m) return prev;
        if (m.fixed === fixedFromList && m.spend === spendFromList) return prev;
        return { ...current, [month]: { ...m, fixed: fixedFromList, spend: spendFromList } };
      });
    }, [fixedFromList, spendFromList, month, setStore]);
  
    const setData = (patch) => {
      setStore((prev) => {
        const current = prev || {};
        const m = current[month] || {};
        return { ...current, [month]: { ...m, ...patch } };
      });
    };
  
    const addVar = () => setData({ vars: [{ id: genId(), label: "", amount: 0 }, ...(data.vars || [])] });
    const updateVar = (id, patch) => setData({ vars: (data.vars || []).map((v) => (v.id === id ? { ...v, ...patch } : v)) });
    const removeVar = (id) => setData({ vars: (data.vars || []).filter((v) => v.id !== id) });
  
    const varTotal = (data.vars || []).reduce((s, v) => s + (Number(v.amount) || 0), 0);
    const income = Number(data.income) || 0;
    const fixed = Number(fixedFromList) || 0;
    const spend = Number(spendFromList) || 0;
    const privateNeed = fixed + varTotal + spend;
  
    const disponibel = income;
    const { payout: minPayout, deficit, leftover } = computeMinimumPayout(disponibel, privateNeed);
  
    const exportData = async () => {
      try {
        const monthKey = month;
        const m = (store && store[monthKey]) || { income: 0, vars: [], fixedList: [], spendList: [] };
        const fixedTotal = sumFixedForMonth(m.fixedList || [], monthKey);
        const variableTotal = (m.vars || []).reduce((s, v) => s + (Number(v.amount) || 0), 0);
        const spendTotal = sumList(m.spendList || []);
        const privateNeedTotal = fixedTotal + variableTotal + spendTotal;
        const { payout: minPayoutExp, deficit, leftover } = computeMinimumPayout(Number(m.income) || 0, privateNeedTotal);
  
        const payload = {
          month: monthKey,
          exportedAt: new Date().toISOString(),
          summary: {
            income: Number(m.income) || 0,
            fixed: fixedTotal,
            variable: variableTotal,
            spend: spendTotal,
            privateNeed: privateNeedTotal,
            minPayout: minPayoutExp,
            leftover,
            deficit,
          },
          data: m,
        };
  
        const json = JSON.stringify(payload, null, 2);
        const blob = new Blob([json], { type: "application/json;charset=utf-8" });
        const filename = `udbetaling-${monthKey}.json`;
  
        // moderne "Gem som"
        if (typeof window !== "undefined" && "showSaveFilePicker" in window) {
          try {
            const handle = await window.showSaveFilePicker({
              suggestedName: filename,
              types: [{ description: "JSON", accept: { "application/json": [".json"] } }],
            });
            const writable = await handle.createWritable();
            await writable.write(blob);
            await writable.close();
            return;
          } catch {
            /* bruger annullerede → fallback */
          }
        }
  
        // klassisk download
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
  
        // iOS fallback (ny fane)
        const ua = navigator.userAgent || "";
        const isIOS = /iP(ad|hone|od)/.test(ua);
        if (isIOS) {
          const dataUrl = `data:application/json;charset=utf-8,${encodeURIComponent(json)}`;
          const win = window.open(dataUrl, "_blank", "noopener");
          if (win && typeof win.focus === "function") win.focus();
        }
      } catch (e) {
        alert("Kunne ikke eksportere: " + (e?.message || e));
        console.warn("Eksport-fejl:", e);
      }
    };
  
    const importFile = (file) => {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const json = JSON.parse(reader.result?.toString() || "{}");
          setStore(json);
        } catch (e) {
          alert("Kunne ikke importere: " + e?.message);
        }
      };
      reader.readAsText(file);
    };
  
    const row = { display: "grid", gap: 8, marginBottom: 8 };
  
    return (
      <Card>
        <CardHeader>
          <CardTitle style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>Månedlig beregning</span>
            <span style={{ display: "flex", gap: 8 }}>
              <Button variant="secondary" onClick={onGoFixed}><Settings /> Faste</Button>
              <Button variant="secondary" onClick={onGoSpend}><Settings /> Forbrug</Button>
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Inputs */}
          <div style={{ ...row, gridTemplateColumns: "1fr 1fr" }}>
            <div>
              <Label htmlFor="month">Måned</Label>
              <Input id="month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="income">Indtægt (DKK, ekskl. moms)</Label>
              <Input
                id="income"
                type="number"
                inputMode="decimal"
                value={data.income}
                onChange={(e) =>
                  setStore((prev) => {
                    const current = prev || {};
                    const m = current[month] || {};
                    return { ...current, [month]: { ...m, income: e.target.value } };
                  })
                }
              />
            </div>
          </div>
  
          {/* Variable udgifter */}
          <div style={{ marginTop: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Label>Variable udgifter (privat – månedsspecifik)</Label>
              <Button onClick={() => setData({ vars: [{ id: genId(), label: "", amount: 0 }, ...(data.vars || [])] })}>
                <Plus /> Tilføj post
              </Button>
            </div>
  
            <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
              {(data.vars || []).length === 0 && (
                <p style={{ fontSize: 13, color: "#6b7280" }}>Ingen variable udgifter endnu.</p>
              )}
              {(data.vars || []).map((v) => (
                <div key={v.id} style={{ display: "grid", gap: 8, gridTemplateColumns: "1fr 180px 40px", border: "1px solid #e5e7eb", borderRadius: 12, padding: 8 }}>
                  <Input placeholder="Beskrivelse" value={v.label} onChange={(e) => updateVar(v.id, { label: e.target.value })} />
                  <Input type="number" inputMode="decimal" placeholder="Beløb" value={v.amount} onChange={(e) => updateVar(v.id, { amount: e.target.value })} />
                  <Button variant="ghost" onClick={() => removeVar(v.id)}><Trash2 /></Button>
                </div>
              ))}
            </div>
          </div>
  
          {/* Opsummering */}
          <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(5, 1fr)", marginTop: 8 }}>
            <SummaryBox title="Indtægt (virksomhed)" value={formatDKK(income)} />
            <SummaryBox title="Faste (privat)" value={formatDKK(fixed)} />
            <SummaryBox title="Variable (privat)" value={formatDKK(varTotal)} />
            <SummaryBox title="Forbrug (privat)" value={formatDKK(spend)} />
            <SummaryBox title="Privat behov i alt" value={formatDKK(privateNeed)} />
          </div>
  
          {/* Resultat */}
          <div style={{ border: "1px solid #bfdbfe", background: "#eff6ff", color: "#1e3a8a", borderRadius: 12, padding: 12, marginTop: 8 }}>
            <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(3, 1fr)" }}>
              <SummaryBox title="Disponibel i virksomhed (før udbetaling)" value={formatDKK(income)} />
              <SummaryBox title="Anbefalet minimums-udbetaling" value={formatDKK(minPayout)} strong />
              <SummaryBox title="Rest i virksomhed (efter udbetaling)" value={formatDKK(leftover)} />
            </div>
            {deficit > 0 && (
              <p style={{ marginTop: 8, fontSize: 13 }}>
                Mangel for at dække privat behov: <b>{formatDKK(deficit)}</b>
              </p>
            )}
          </div>
  
          {/* Import/eksport */}
          <div style={{ display: "flex", gap: 8, alignItems: "center", borderTop: "1px solid #e5e7eb", paddingTop: 8, marginTop: 8 }}>
            <Button variant="outline" onClick={exportData}>Eksport data</Button>
            <label style={{ cursor: "pointer" }}>
              <input type="file" accept="application/json" style={{ display: "none" }} onChange={(e) => importFile(e.target.files?.[0])} />
              <span style={{ display: "inline-flex", height: 36, alignItems: "center", border: "1px solid #e5e7eb", borderRadius: 8, padding: "0 12px", fontSize: 14 }}>
                Import data
              </span>
            </label>
          </div>
  
          <p style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
            Note: Redigér faste og forbrug på deres faner. Forsiden summerer dem automatisk ind i den månedlige beregning.
          </p>
        </CardContent>
      </Card>
    );
  }
  
  function SummaryBox({ title, value, strong }) {
    return (
      <div style={{ border: "1px solid #e5e7eb", borderRadius: 12, padding: 12, fontSize: 14 }}>
        <div style={{ color: "#6b7280" }}>{title}</div>
        <div style={{ fontSize: 18, fontWeight: strong ? 700 : 600 }}>{value}</div>
      </div>
    );
  }
  
  /* ====== Faste-udgifter ====== */
  function FixedCard({ onBack }) {
    const [month] = useLocalStorage("payout:month", getCurrentMonth());
    const [store, setStore] = useLocalStorage("payout:data", {});
    const data = (store && store[month]) || { fixedList: [] };
    const list = data.fixedList || [];
  
    const setList = (next) =>
      setStore((prev) => {
        const current = prev || {};
        const m = current[month] || {};
        return { ...current, [month]: { ...m, fixedList: next } };
      });
    const add = () => setList([{ id: genId(), label: "", amount: 0, start: month, interval: 1 }, ...list]);
    const update = (id, patch) => setList(list.map((i) => (i.id === id ? { ...i, ...patch } : i)));
    const remove = (id) => setList(list.filter((i) => i.id !== id));
  
    useEffect(() => {
      try {
        const needs = list.some((i) => i.start == null || i.interval == null);
        if (needs) {
          setList(list.map((i) => ({ ...i, start: i.start ?? month, interval: i.interval ?? 1 })));
        }
      } catch {}
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
  
    const totalThisMonth = sumFixedForMonth(list, month);
  
    return (
      <Card>
        <CardHeader>
          <CardTitle style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Button variant="ghost" onClick={onBack}><ArrowLeft /></Button>
              Faste udgifter (privat)
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 14 }}>
              <div style={{ color: "#4b5563" }}>
                Denne måned: <span style={{ fontWeight: 600 }}>{formatDKK(totalThisMonth)}</span>
              </div>
              <Button variant="secondary" onClick={onBack}>Tilbage</Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <div style={{ fontSize: 14, color: "#4b5563" }}>
              Samlet (alle planlagte beløb for denne måned): <b>{formatDKK(totalThisMonth)}</b>
            </div>
            <Button onClick={add}><Plus /> Tilføj</Button>
          </div>
  
          <div style={{ display: "grid", gap: 8 }}>
            {list.length === 0 && <p style={{ fontSize: 13, color: "#6b7280" }}>Ingen faste udgifter endnu.</p>}
            {list.map((it) => {
              const due = isDueInMonth(it, month);
              const nextDue = nextDueMonth(it, month);
              return (
                <div key={it.id} style={{ border: "1px solid #e5e7eb", borderRadius: 12, padding: 8 }}>
                  <div style={{ display: "grid", gap: 8, gridTemplateColumns: "1fr 190px 170px 140px 40px" }}>
                    <Input placeholder="Beskrivelse" value={it.label} onChange={(e) => update(it.id, { label: e.target.value })} />
                    <Input type="month" value={it.start || month} onChange={(e) => update(it.id, { start: e.target.value })} />
                    <select
                      style={{ height: 36, borderRadius: 8, border: "1px solid #e5e7eb", padding: "0 8px" }}
                      value={it.interval ?? 1}
                      onChange={(e) => update(it.id, { interval: Number(e.target.value) })}
                    >
                      <option value={1}>Hver måned</option>
                      <option value={2}>Hver 2. måned</option>
                      <option value={3}>Kvartalsvis (3 mdr)</option>
                      <option value={6}>Halvårligt (6 mdr)</option>
                      <option value={12}>Årligt (12 mdr)</option>
                    </select>
                    <Input type="number" inputMode="decimal" placeholder="Beløb" value={it.amount} onChange={(e) => update(it.id, { amount: e.target.value })} />
                    <Button variant="ghost" onClick={() => remove(it.id)}><Trash2 /></Button>
                  </div>
                  <div style={{ marginTop: 4, fontSize: 12, color: "#6b7280" }}>
                    {due ? <span>Forfalder denne måned</span> : <span>Næste forfald: {nextDue}</span>}
                  </div>
                </div>
              );
            })}
          </div>
  
          <p style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
            Brug startmåned + interval for at styre, hvornår en fast udgift tæller med. Eksempel: start = 2025-01, interval = 2 ⇒ hver anden måned fra januar.
          </p>
        </CardContent>
      </Card>
    );
  }
  
  /* ====== Forbrug ====== */
  function SpendCard({ onBack }) {
    const [month] = useLocalStorage("payout:month", getCurrentMonth());
    const [store, setStore] = useLocalStorage("payout:data", {});
    const data = (store && store[month]) || { spendList: [] };
    const list = data.spendList || [];
  
    const setList = (next) =>
      setStore((prev) => {
        const current = prev || {};
        const m = current[month] || {};
        return { ...current, [month]: { ...m, spendList: next } };
      });
    const add = () => setList([{ id: genId(), label: "", amount: 0 }, ...list]);
    const update = (id, patch) => setList(list.map((i) => (i.id === id ? { ...i, ...patch } : i)));
    const remove = (id) => setList(list.filter((i) => i.id !== id));
  
    const total = sumList(list);
  
    return (
      <Card>
        <CardHeader>
          <CardTitle style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Button variant="ghost" onClick={onBack}><ArrowLeft /></Button>
              Forbrug (privat)
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 14 }}>
              <div style={{ color: "#4b5563" }}>
                Denne måned: <span style={{ fontWeight: 600 }}>{formatDKK(total)}</span>
              </div>
              <Button variant="secondary" onClick={onBack}>Tilbage</Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <div style={{ fontSize: 14, color: "#4b5563" }}>
              Samlet: <b>{formatDKK(total)}</b>
            </div>
            <Button onClick={add}><Plus /> Tilføj</Button>
          </div>
  
          <div style={{ display: "grid", gap: 8 }}>
            {list.length === 0 && <p style={{ fontSize: 13, color: "#6b7280" }}>Ingen forbrugsposter endnu.</p>}
            {list.map((it) => (
              <div key={it.id} style={{ display: "grid", gap: 8, gridTemplateColumns: "1fr 180px 40px", border: "1px solid #e5e7eb", borderRadius: 12, padding: 8 }}>
                <Input placeholder="Beskrivelse" value={it.label} onChange={(e) => update(it.id, { label: e.target.value })} />
                <Input type="number" inputMode="decimal" placeholder="Beløb" value={it.amount} onChange={(e) => update(it.id, { amount: e.target.value })} />
                <Button variant="ghost" onClick={() => removeVarOrSpend(remove, it.id)}><Trash2 /></Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }
  
  function removeVarOrSpend(removeFn, id) {
    // lille wrapper for at undgå inline arrow i JSX hvis du vil
    removeFn(id);
  }
  