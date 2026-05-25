import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#fb923c";

const ABI = [
  { name: "register", type: "function", stateMutability: "nonpayable", inputs: [{ name: "name", type: "string" }, { name: "bio", type: "string" }], outputs: [] },
  { name: "tip", type: "function", stateMutability: "payable", inputs: [{ name: "creator", type: "address" }, { name: "message", type: "string" }], outputs: [] },
  { name: "getCreator", type: "function", stateMutability: "view", inputs: [{ name: "addr", type: "address" }], outputs: [{ type: "tuple", components: [{ name: "addr", type: "address" }, { name: "name", type: "string" }, { name: "bio", type: "string" }, { name: "totalReceived", type: "uint256" }, { name: "tipCount", type: "uint256" }, { name: "registered", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getTopCreators", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ type: "tuple[]", components: [{ name: "addr", type: "address" }, { name: "name", type: "string" }, { name: "bio", type: "string" }, { name: "totalReceived", type: "uint256" }, { name: "tipCount", type: "uint256" }, { name: "registered", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "creators", type: "function", stateMutability: "view", inputs: [{ name: "addr", type: "address" }], outputs: [{ type: "address" }, { type: "string" }, { type: "string" }, { type: "uint256" }, { type: "uint256" }, { type: "bool" }, { type: "uint256" }] },
  { name: "totalCreators", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "totalTips", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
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

type Creator = { addr: string; name: string; bio: string; totalReceived: bigint; tipCount: bigint; registered: boolean };

function CreatorCard({ creator }: { creator: Creator }) {
  const [amount, setAmount] = useState("0.01"); const [msg, setMsg] = useState(""); const [showTip, setShowTip] = useState(false);
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  return (
    <div style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontWeight: 700, fontSize: 16 }}>{creator.name}</span>
        <span style={{ color: ACCENT, fontWeight: 600, fontSize: 13 }}>{formatEther(creator.totalReceived)} ETH • {creator.tipCount.toString()} tips</span>
      </div>
      <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 8 }}>{creator.bio}</div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 10 }}>{creator.addr.slice(0, 12)}...</div>
      {showTip ? (
        <div>
          <input type="number" style={{ ...s.input, marginBottom: 8 }} value={amount} onChange={e => setAmount(e.target.value)} placeholder="ETH amount" step="0.001" />
          <input style={s.input} value={msg} onChange={e => setMsg(e.target.value)} placeholder="Leave a message..." />
          <button style={{ ...s.btn, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => { writeContract({ address: ADDR, abi: ABI, functionName: "tip", args: [creator.addr as `0x${string}`, msg], value: parseEther(amount || "0") }); setShowTip(false); }} disabled={isPending || isLoading}>Send Tip 💸</button>
        </div>
      ) : (
        <button style={s.btn} onClick={() => setShowTip(true)}>Tip Creator 💸</button>
      )}
    </div>
  );
}

export default function App() {
  const { isConnected, address } = useAccount();
  const [tab, setTab] = useState<"discover" | "register">("discover");
  const [name, setName] = useState(""); const [bio, setBio] = useState("");
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: creators } = useReadContract({ address: ADDR, abi: ABI, functionName: "getTopCreators", args: [20n] });
  const { data: myProfile } = useReadContract({ address: ADDR, abi: ABI, functionName: "getCreator", args: [address ?? "0x0000000000000000000000000000000000000000"] });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalCreators" });

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>💸 TipRing</div><div style={{ fontSize: 13, color: "#64748b" }}>Tip your favorite creators • {total?.toString() ?? 0} creators</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to tip or register as creator</div> : (
        <>
          {myProfile && (myProfile as Creator).registered && (
            <div style={{ ...s.card, background: "#0f172a", marginBottom: 24, display: "flex", gap: 16, alignItems: "center" }}>
              <div>
                <div style={{ fontWeight: 700 }}>{(myProfile as Creator).name}</div>
                <div style={{ fontSize: 13, color: "#64748b" }}>Your earnings: {formatEther((myProfile as Creator).totalReceived)} ETH • {(myProfile as Creator).tipCount.toString()} tips</div>
              </div>
            </div>
          )}
          <div style={s.tabs}>
            <button style={s.tab(tab === "discover")} onClick={() => setTab("discover")}>Discover Creators</button>
            <button style={s.tab(tab === "register")} onClick={() => setTab("register")}>Register as Creator</button>
          </div>
          {tab === "discover" && <div>{(creators as Creator[])?.filter(c => c.registered).map((c, i) => <CreatorCard key={i} creator={c} />) ?? <div style={{ color: "#64748b", padding: 20 }}>No creators yet</div>}</div>}
          {tab === "register" && (
            <div style={s.card}>
              <label style={s.label}>Display Name</label>
              <input style={s.input} value={name} onChange={e => setName(e.target.value)} placeholder="Your name..." />
              <label style={s.label}>Bio</label>
              <textarea style={{ ...s.input, minHeight: 80, resize: "vertical" as const }} value={bio} onChange={e => setBio(e.target.value)} placeholder="Tell supporters about yourself..." />
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "register", args: [name, bio] })} disabled={isPending || confirming}>
                {isPending || confirming ? "Registering..." : "Register as Creator"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
