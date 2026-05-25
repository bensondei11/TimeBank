import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#38bdf8";

const ABI = [
  { name: "register", type: "function", stateMutability: "nonpayable", inputs: [], outputs: [] },
  { name: "offerService", type: "function", stateMutability: "nonpayable", inputs: [{ name: "title", type: "string" }, { name: "description", type: "string" }, { name: "hoursOffered", type: "uint256" }, { name: "hoursWanted", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "request", type: "function", stateMutability: "nonpayable", inputs: [{ name: "serviceId", type: "uint256" }], outputs: [] },
  { name: "getService", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "provider", type: "address" }, { name: "title", type: "string" }, { name: "description", type: "string" }, { name: "hoursOffered", type: "uint256" }, { name: "hoursWanted", type: "uint256" }, { name: "active", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "timeCredits", type: "function", stateMutability: "view", inputs: [{ name: "addr", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "getMyServices", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "getMyExchanges", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "totalServices", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};

function ServiceCard({ id }: { id: bigint }) {
  const { address } = useAccount();
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getService", args: [id] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  if (!data) return null;
  const [provider, title, description, hoursOffered, hoursWanted, active] = data as [string, string, string, bigint, bigint, boolean, bigint];
  const isOwn = address?.toLowerCase() === provider.toLowerCase();
  return (
    <div style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontWeight: 700 }}>{title}</span>
        <span style={{ fontSize: 12, color: ACCENT }}>{hoursWanted.toString()} ⏰ credits</span>
      </div>
      <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 8 }}>{description}</div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 10 }}>Provider: {provider.slice(0, 10)}... • Offers {hoursOffered.toString()}h of service</div>
      {active && !isOwn && (
        <button style={{ ...s.btn, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "request", args: [id] })} disabled={isPending || isLoading}>
          {isPending || isLoading ? "Requesting..." : "Request Service ⏰"}
        </button>
      )}
    </div>
  );
}

export default function App() {
  const { isConnected, address } = useAccount();
  const [tab, setTab] = useState<"browse" | "offer">("browse");
  const [form, setForm] = useState({ title: "", description: "", hoursOffered: "2", hoursWanted: "1" });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: credits } = useReadContract({ address: ADDR, abi: ABI, functionName: "timeCredits", args: [address ?? "0x0000000000000000000000000000000000000000"] });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalServices" });
  const ids = Array.from({ length: Number(total ?? 0) }, (_, i) => BigInt(i)).reverse().slice(0, 10);

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>⏰ TimeBank</div><div style={{ fontSize: 13, color: "#64748b" }}>Trade time for time • {total?.toString() ?? 0} services</div></div>
        <ConnectButton />
      </div>
      {isConnected && (
        <div style={{ ...s.card, background: "#0f172a", marginBottom: 24, display: "flex", gap: 24, alignItems: "center", justifyContent: "space-between" }}>
          <div><div style={{ fontSize: 12, color: "#64748b" }}>Time Credits</div><div style={{ fontSize: 28, fontWeight: 700, color: ACCENT }}>{credits?.toString() ?? 0} ⏰</div></div>
          <button style={{ ...s.btn, fontSize: 12, padding: "8px 16px" }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "register" })}>Register (Get 5 Free Credits)</button>
        </div>
      )}
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to trade time credits</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "browse")} onClick={() => setTab("browse")}>Browse Services</button>
            <button style={s.tab(tab === "offer")} onClick={() => setTab("offer")}>Offer Service</button>
          </div>
          {tab === "browse" && <div>{ids.map(id => <ServiceCard key={id.toString()} id={id} />)}</div>}
          {tab === "offer" && (
            <div style={s.card}>
              <label style={s.label}>Service Title</label>
              <input style={s.input} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="UI Review, Code Review, Tutoring..." />
              <label style={s.label}>Description</label>
              <textarea style={{ ...s.input, minHeight: 80, resize: "vertical" as const }} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="What will you provide?" />
              <label style={s.label}>Hours of Service You Offer</label>
              <input type="number" style={s.input} value={form.hoursOffered} onChange={e => setForm({ ...form, hoursOffered: e.target.value })} />
              <label style={s.label}>Credits Required</label>
              <input type="number" style={s.input} value={form.hoursWanted} onChange={e => setForm({ ...form, hoursWanted: e.target.value })} />
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "offerService", args: [form.title, form.description, BigInt(form.hoursOffered || "1"), BigInt(form.hoursWanted || "1")] })} disabled={isPending || confirming}>
                {isPending || confirming ? "Posting..." : "Offer Service"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
