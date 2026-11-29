import { CheckCircle2, Cpu, ShieldCheck, Zap } from "lucide-react";

const TRUST_ITEMS = [
  {
    label: "100% Open & Verified",
    icon: CheckCircle2,
    accent: "text-[#00F0FF]",
  },
  {
    label: "VirusTotal Scanned",
    icon: ShieldCheck,
    accent: "text-emerald-400",
  },
  {
    label: "No Account Required",
    icon: Zap,
    accent: "text-[#A78BFA]",
  },
  {
    label: "Fabric Optimized",
    icon: Cpu,
    accent: "text-cyan-300",
  },
] as const;

export function TrustBar() {
  return (
    <section
      aria-label="Verification and safety guarantees"
      className="border-y border-white/[0.06] bg-[#0A0C14]/70 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-2.5 px-4 py-3.5 sm:gap-4 sm:px-6 lg:justify-between lg:px-8">
        {TRUST_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="inline-flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.03] px-3.5 py-1.5 text-xs font-medium text-slate-200 sm:text-sm"
            >
              <Icon className={`h-4 w-4 shrink-0 ${item.accent}`} />
              <span>{item.label}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
