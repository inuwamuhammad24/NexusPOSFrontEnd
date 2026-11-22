// components/Reusables/NexusDailyBriefing.js
import React, { useState, useEffect, useContext } from "react"
import {
  Sparkles,
  RefreshCw,
  AlertTriangle,
  TrendingUp,
  Users,
} from "lucide-react"
import Axios from "axios"
import StateContext from "../../StateContext"
import formatNaira from "./NairaFormatter"

export default function NexusDailyBriefing() {
  const appState = useContext(StateContext)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  const role = String(
    appState.user?.role || localStorage.getItem("role") || "",
  ).toLowerCase()
  const isManagerOrAdmin = ["admin", "owner", "manager"].includes(role)

  const fetchBriefing = async (forceRefresh = false) => {
    if (!appState.user?.token || !isManagerOrAdmin) return

    const todayKey = `nexus_briefing_${new Date().toISOString().slice(0, 10)}`
    if (!forceRefresh) {
      const cached = sessionStorage.getItem(todayKey)
      if (cached) {
        try {
          setData(JSON.parse(cached))
          return
        } catch (e) {}
      }
    }

    setLoading(true)
    try {
      const res = await Axios.post(`${appState.backendURL}/ai/briefing`, {
        token: appState.user.token,
      })
      setData(res.data)
      sessionStorage.setItem(todayKey, JSON.stringify(res.data))
    } catch (err) {
      console.error("Failed to fetch NexusAI briefing:", err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBriefing(false)
  }, [appState.user?.token])

  if (!isManagerOrAdmin) return null

  const metrics = data?.metrics

  return (
    <div className="mb-5 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 text-white rounded-2xl p-4 sm:p-5 shadow-lg border border-slate-800">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
            <Sparkles size={15} />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-extrabold tracking-tight">
              NexusAI Daily Briefing
            </h3>
            <p className="text-[10px] text-slate-400">
              Good day, {appState.user?.username || "Manager"} • Automated Store
              Pulse
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fetchBriefing(true)}
          disabled={loading}
          className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white/10 hover:bg-white/15 rounded-lg text-[11px] font-semibold text-slate-200 transition disabled:opacity-50"
        >
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
      </div>

      {loading && !data ? (
        <div className="py-6 text-xs text-indigo-300 animate-pulse">
          Analyzing sales trends, stock thresholds, and customer balances...
        </div>
      ) : metrics ? (
        <div className="mt-3.5 space-y-3">
          {/* Quick KPI Pills */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="bg-white/5 border border-white/10 rounded-xl p-3">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase">
                <span>Today's Sales</span>
                <TrendingUp size={13} className="text-emerald-400" />
              </div>
              <p className="text-base font-black mt-1">
                {formatNaira(metrics.todayRevenueNGN)}
              </p>
              <p className="text-[11px] text-emerald-300 mt-0.5">
                {metrics.revenueChangePercent !== null
                  ? `${metrics.revenueChangePercent >= 0 ? "+" : ""}${metrics.revenueChangePercent}% vs yesterday`
                  : `${metrics.todaySalesCount} transaction(s) today`}
              </p>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-xl p-3">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase">
                <span>Inventory Alert</span>
                <AlertTriangle
                  size={13}
                  className={
                    metrics.lowStockCount > 0
                      ? "text-amber-400"
                      : "text-emerald-400"
                  }
                />
              </div>
              <p className="text-base font-black mt-1">
                {metrics.lowStockCount} Low-Stock
              </p>
              <p className="text-[11px] text-slate-300 truncate mt-0.5">
                {metrics.lowStockCount > 0
                  ? metrics.lowStockProducts.map(p => p.name).join(", ")
                  : "All items above reorder threshold"}
              </p>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-xl p-3">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase">
                <span>Customer Credit</span>
                <Users size={13} className="text-rose-400" />
              </div>
              <p className="text-base font-black mt-1">
                {formatNaira(metrics.totalReceivablesNGN)}
              </p>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Across {metrics.debtorCount} customer(s)
              </p>
            </div>
          </div>

          {/* Executive Recommendation Box */}
          <div className="bg-indigo-500/10 border border-indigo-400/20 rounded-xl p-3 text-xs text-slate-200 leading-relaxed whitespace-pre-line">
            {data.briefing.replace(/\*\*/g, "")}
          </div>
        </div>
      ) : null}
    </div>
  )
}
