// components/Pages/Sales/ThermalReceipt.js
import React, { useEffect, useState, useContext, useMemo } from "react"
import { Printer, X, Loader2, FileText, Receipt } from "lucide-react"
import { QRCodeSVG } from "qrcode.react"
import DispatchContext from "../../../DispatchContext"
import StateContext from "../../../StateContext"
import formatNaira from "../../Reusables/NairaFormatter"
import Axios from "axios"

export default function ReceiptContainer({ receiptId }) {
  const appState = useContext(StateContext)
  const appDispatch = useContext(DispatchContext)

  const initialData =
    appState.tempReceiptData ||
    appState.receiptData ||
    appState.receitData ||
    null

  const [localSaleData, setLocalSaleData] = useState(initialData)
  const [companyConfig, setCompanyConfig] = useState(null)
  const [isFetching, setIsFetching] = useState(false)
  const [layoutType, setLayoutType] = useState("thermal")

  // --- HARDWARE STACK PRINT IFRAME ENGINE ---
  const handlePrint = () => {
    const printableContent = document.getElementById(
      "nexus-printable-area",
    )?.innerHTML
    if (!printableContent) return

    const existingFrame = document.getElementById("nexus-print-frame")
    if (existingFrame) existingFrame.remove()

    const iframe = document.createElement("iframe")
    iframe.id = "nexus-print-frame"
    iframe.style.position = "fixed"
    iframe.style.left = "-9999px"
    iframe.style.top = "0"
    iframe.style.width = layoutType === "thermal" ? "320px" : "820px"
    iframe.style.height = "1120px"
    iframe.style.border = "0"
    iframe.style.visibility = "hidden"
    document.body.appendChild(iframe)

    const frameWindow = iframe.contentWindow
    const doc = frameWindow.document
    const isThermal = layoutType === "thermal"

    doc.open()
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Invoice - ${
            localSaleData?.invoiceId || localSaleData?.receiptNumber || "POS"
          }</title>
          <style>
            * {
              box-sizing: border-box;
              margin: 0;
              padding: 0;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            @page {
              size: ${isThermal ? "80mm auto" : "A4 portrait"};
              margin: ${isThermal ? "0mm" : "12mm"};
            }
            html, body {
              width: ${isThermal ? "74mm" : "100%"};
              background: #ffffff !important;
              color: #111827 !important;
              font-family: ${
                isThermal
                  ? "'Courier New', Courier, monospace"
                  : "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
              };
              padding: ${isThermal ? "4mm 3mm 8mm 3mm" : "4mm"};
              margin: 0 auto;
              font-size: ${isThermal ? "11px" : "12.5px"};
              line-height: ${isThermal ? "1.35" : "1.45"};
            }
            .flex { display: flex !important; }
            .flex-col { flex-direction: column !important; }
            .grid { display: grid !important; }
            .grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
            .gap-4 { gap: 14px !important; }
            .gap-6 { gap: 20px !important; }
            .gap-8 { gap: 28px !important; }
            .items-center { align-items: center !important; }
            .items-start { align-items: flex-start !important; }
            .items-end { align-items: flex-end !important; }
            .justify-between { justify-content: space-between !important; }
            .justify-end { justify-content: flex-end !important; }
            .text-center { text-align: center !important; }
            .text-right { text-align: right !important; }
            .text-left { text-align: left !important; }
            .font-mono { font-family: 'Courier New', Courier, monospace !important; }
            .font-bold { font-weight: 700 !important; }
            .font-semibold { font-weight: 600 !important; }
            .font-extrabold { font-weight: 800 !important; }
            .font-black { font-weight: 900 !important; }
            .uppercase { text-transform: uppercase !important; }
            .tracking-tight { letter-spacing: -0.02em !important; }
            .tracking-wider { letter-spacing: 0.05em !important; }
            .tracking-widest { letter-spacing: 0.1em !important; }
            .italic { font-style: italic !important; }
            .text-\\[10px\\] { font-size: 9.5px !important; }
            .text-\\[11px\\] { font-size: 10.5px !important; }
            .text-xs { font-size: 11px !important; }
            .text-sm { font-size: 13px !important; }
            .text-base { font-size: 14px !important; }
            .text-lg { font-size: 16px !important; }
            .text-xl { font-size: 19px !important; }
            .text-2xl { font-size: 24px !important; }
            .text-3xl { font-size: 28px !important; }
            .text-white { color: #ffffff !important; }
            .text-gray-400, .text-gray-500 { color: #6b7280 !important; }
            .text-gray-600, .text-gray-700 { color: #374151 !important; }
            .text-gray-800, .text-gray-900 { color: #111827 !important; }
            .text-indigo-700, .text-indigo-900 { color: #1e1b4b !important; }
            .text-emerald-700 { color: #047857 !important; }
            .text-rose-700 { color: #be123c !important; }
            .bg-slate-900 { background-color: #0f172a !important; color: #ffffff !important; }
            .bg-slate-50, .bg-gray-50 { background-color: #f8fafc !important; }
            .bg-emerald-50 { background-color: #ecfdf5 !important; }
            .bg-rose-50 { background-color: #fff1f2 !important; }
            .rounded { border-radius: 4px !important; }
            .rounded-lg { border-radius: 6px !important; }
            .rounded-xl { border-radius: 8px !important; }
            .p-3 { padding: 10px !important; }
            .p-4 { padding: 14px !important; }
            .px-2\\.5 { padding-left: 8px !important; padding-right: 8px !important; }
            .px-3 { padding-left: 10px !important; padding-right: 10px !important; }
            .px-4 { padding-left: 14px !important; padding-right: 14px !important; }
            .py-1 { padding-top: 3px !important; padding-bottom: 3px !important; }
            .py-2 { padding-top: 6px !important; padding-bottom: 6px !important; }
            .py-2\\.5 { padding-top: 8px !important; padding-bottom: 8px !important; }
            .py-3 { padding-top: 10px !important; padding-bottom: 10px !important; }
            .pt-1 { padding-top: 4px !important; }
            .pt-1\\.5 { padding-top: 6px !important; }
            .pt-2 { padding-top: 8px !important; }
            .pt-3 { padding-top: 10px !important; }
            .pt-4 { padding-top: 14px !important; }
            .pt-8 { padding-top: 28px !important; }
            .pb-1 { padding-bottom: 4px !important; }
            .pb-4 { padding-bottom: 14px !important; }
            .pb-5 { padding-bottom: 18px !important; }
            .mt-0\\.5 { margin-top: 2px !important; }
            .mt-1 { margin-top: 4px !important; }
            .mt-2 { margin-top: 6px !important; }
            .mt-3 { margin-top: 8px !important; }
            .mt-4 { margin-top: 12px !important; }
            .mt-6 { margin-top: 16px !important; }
            .mt-8 { margin-top: 24px !important; }
            .mt-12 { margin-top: 36px !important; }
            .mb-1 { margin-bottom: 4px !important; }
            .mb-2 { margin-bottom: 6px !important; }
            .mb-3 { margin-bottom: 8px !important; }
            .mb-4 { margin-bottom: 12px !important; }
            .mb-5 { margin-bottom: 16px !important; }
            .mb-6 { margin-bottom: 20px !important; }
            .space-y-0\\.5 > * + * { margin-top: 2px !important; }
            .space-y-1 > * + * { margin-top: 3px !important; }
            .space-y-1\\.5 > * + * { margin-top: 5px !important; }
            .space-y-2 > * + * { margin-top: 6px !important; }
            .space-y-3 > * + * { margin-top: 8px !important; }
            .w-full { width: 100% !important; }
            .w-10 { width: 32px !important; }
            .w-14 { width: 45px !important; }
            .w-24 { width: 85px !important; }
            .w-28 { width: 98px !important; }
            .w-72 { width: 260px !important; }
            .border { border: 1px solid #d1d5db !important; }
            .border-t { border-top: ${isThermal ? "1px dashed #555" : "1px solid #d1d5db"} !important; }
            .border-t-2 { border-top: 2px solid #111827 !important; }
            .border-b { border-bottom: ${isThermal ? "1px dashed #555" : "1px solid #d1d5db"} !important; }
            .border-b-2 { border-bottom: 2px solid #111827 !important; }
            .border-dashed { border-style: dashed !important; }
            .border-gray-100, .border-gray-200, .border-gray-300 { border-color: #d1d5db !important; }
            .border-gray-400 { border-color: #9ca3af !important; }
            .border-emerald-200 { border-color: #a7f3d0 !important; }
            .border-rose-200 { border-color: #fecdd3 !important; }
            .divide-y > * + * { border-top: 1px solid #e5e7eb !important; }
            table { width: 100% !important; border-collapse: collapse !important; }
            th, td { vertical-align: middle !important; }
            svg { display: block !important; }
          </style>
        </head>
        <body>${printableContent}</body>
      </html>
    `)
    doc.close()

    setTimeout(() => {
      frameWindow.focus()
      frameWindow.print()
      setTimeout(() => {
        iframe.remove()
      }, 1500)
    }, 300)
  }

  useEffect(() => {
    if (initialData) {
      setLocalSaleData(initialData)
    }
  }, [initialData])

  useEffect(() => {
    async function fetchReceiptIfMissing() {
      const token = appState.user?.token || localStorage.getItem("token")
      const targetId =
        receiptId || appState.tempReceiptId || appState.activeReceiptId

      if (
        initialData &&
        Array.isArray(initialData.items) &&
        initialData.items.length > 0
      ) {
        return
      }
      if (!targetId) return

      setIsFetching(true)
      try {
        const receiptRes = await Axios.post(
          `${appState.backendURL}/get-receipt-data`,
          {
            token,
            id: targetId,
          },
        )
        if (receiptRes?.data) {
          setLocalSaleData(receiptRes.data)
        }
      } catch (error) {
        console.error("Error retrieving invoice details:", error)
      } finally {
        setIsFetching(false)
      }
    }

    fetchReceiptIfMissing()
  }, [
    receiptId,
    initialData,
    appState.tempReceiptId,
    appState.activeReceiptId,
    appState.backendURL,
    appState.user?.token,
  ])

  const company = useMemo(
    () => ({
      name:
        companyConfig?.companyName ||
        appState.user?.storeName ||
        appState.user?.businessName ||
        "NexusPOS Store",
      address: companyConfig?.address || "Commercial Hub",
      phone: companyConfig?.phone || appState.user?.phone || "N/A",
      email: companyConfig?.email || appState.user?.email || "sales@store.pos",
      tin: companyConfig?.tin || "N/A",
      vatRate: companyConfig?.vatRate || 0,
      footer: companyConfig?.receiptFooter || "Thank you for your patronage!",
    }),
    [companyConfig, appState.user],
  )

  if (!isFetching && !localSaleData) return null

  if (isFetching) {
    return (
      <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
        <div className="bg-white w-full max-w-xs rounded-2xl shadow-xl p-8 flex flex-col items-center">
          <Loader2 size={32} className="animate-spin text-indigo-600 mb-3" />
          <p className="text-gray-500 font-bold uppercase tracking-wider text-[10px]">
            Generating Receipt...
          </p>
        </div>
      </div>
    )
  }

  const displayInvoiceId =
    localSaleData.invoiceId ||
    localSaleData.receiptNumber ||
    localSaleData.invoiceNumber ||
    `INV-${String(localSaleData._id || Date.now())
      .slice(-6)
      .toUpperCase()}`

  const grandTotal = parseFloat(
    localSaleData.total ?? localSaleData.totalAmount ?? 0,
  )
  const amountPaid = parseFloat(
    localSaleData.amountPaid ??
      localSaleData.paid ??
      localSaleData.payment?.amount ??
      grandTotal,
  )
  const balanceOwed = parseFloat(
    localSaleData.balanceToCredit ??
      localSaleData.balanceDue ??
      localSaleData.balanceOwed ??
      Math.max(0, grandTotal - amountPaid),
  )
  const rawSubtotal = grandTotal / (1 + (company.vatRate || 0) / 100)
  const calculatedTax = grandTotal - rawSubtotal

  const paymentMethodLabel =
    localSaleData.payment?.method ||
    localSaleData.payment?.type ||
    localSaleData.paymentMethod ||
    "Cash"

  const isPaidInFull = balanceOwed <= 0
  const formattedInvoiceDate = new Date(
    localSaleData.createdAt || Date.now(),
  ).toLocaleDateString("en-NG", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
  const formattedInvoiceTime = new Date(
    localSaleData.createdAt || Date.now(),
  ).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })

  return (
    <div
      onClick={() => appDispatch({ type: "closeReceipt" })}
      className="fixed inset-0 z-[250] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto"
    >
      <div
        onClick={e => e.stopPropagation()}
        className={`bg-white w-full transition-all rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[94dvh] sm:max-h-[92vh] border border-gray-200 ${
          layoutType === "standard" ? "max-w-3xl" : "max-w-sm"
        }`}
      >
        {/* --- DYNAMIC ACTION HEADER --- */}
        <div className="px-4 sm:px-5 py-3 border-b border-gray-100 flex justify-between items-center gap-2 bg-slate-50 select-none shrink-0">
          <div className="flex bg-gray-200/70 p-1 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => setLayoutType("thermal")}
              className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all ${
                layoutType === "thermal"
                  ? "bg-white text-indigo-600 shadow-sm"
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              <Receipt size={13} /> Thermal
            </button>
            <button
              type="button"
              onClick={() => setLayoutType("standard")}
              className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all ${
                layoutType === "standard"
                  ? "bg-white text-indigo-600 shadow-sm"
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              <FileText size={13} /> A4 Invoice
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1 px-3 py-1.5 text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition shadow-sm text-xs font-bold active:scale-95"
              title="Print or Save PDF"
            >
              <Printer size={14} />
              <span>Print / PDF</span>
            </button>
            <button
              type="button"
              onClick={() => appDispatch({ type: "closeReceipt" })}
              className="p-2 text-gray-500 hover:text-gray-800 bg-gray-200/60 hover:bg-gray-200 rounded-xl transition active:scale-95"
              title="Close"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* --- PRINTABLE CANVAS WRAPPER --- */}
        <div
          id="nexus-printable-area"
          className="flex-1 overflow-y-auto p-5 sm:p-6 scrollbar-thin bg-white"
        >
          {/* OPTION A: THERMAL 58MM / 80MM RECEIPT VIEW (UNCHANGED) */}
          {layoutType === "thermal" && (
            <div className="w-full mx-auto flex flex-col items-center text-gray-900 font-mono text-xs">
              <div className="text-center mb-4">
                <h2 className="text-sm font-bold uppercase tracking-tight">
                  {company.name}
                </h2>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  {company.address}
                </p>
                <p className="text-[10px] text-gray-500">
                  Tel: {company.phone}
                </p>
              </div>

              <div className="w-full border-t border-b border-dashed border-gray-300 py-2 mb-3 space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span>INVOICE:</span>
                  <span className="font-bold">{displayInvoiceId}</span>
                </div>
                <div className="flex justify-between">
                  <span>CUSTOMER:</span>
                  <span className="font-bold uppercase truncate max-w-[150px]">
                    {localSaleData.customerName || "Walk-in"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>STAFF:</span>
                  <span className="font-bold uppercase">
                    {localSaleData.staffName ||
                      localSaleData.cashierName ||
                      appState.user?.username ||
                      "Staff"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>DATE:</span>
                  <span>
                    {new Date(
                      localSaleData.createdAt || Date.now(),
                    ).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Items List */}
              <div className="w-full space-y-2 mb-4 text-[11px]">
                <div className="flex justify-between font-bold border-b border-gray-200 pb-1 text-[10px] text-gray-500 uppercase">
                  <span>Item</span>
                  <span>Total</span>
                </div>
                {localSaleData.items?.map((item, idx) => {
                  const quantity = parseFloat(
                    item.quantity ?? item.qty ?? item.unitsSold ?? 1,
                  )
                  const rate = parseFloat(
                    item.priceAtSale ?? item.price ?? item.sellingPrice ?? 0,
                  )
                  const lineSubtotal = parseFloat(
                    item.subtotal ?? rate * quantity,
                  )
                  const itemLabel =
                    item.name || item.productName || "Product Item"

                  return (
                    <div key={idx} className="space-y-0.5">
                      <div className="flex justify-between font-bold gap-2">
                        <span className="uppercase">{itemLabel}</span>
                        <span className="shrink-0">
                          {formatNaira(lineSubtotal)}
                        </span>
                      </div>
                      <div className="text-[10px] text-gray-500">
                        {quantity} x {formatNaira(rate)}
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Settlement Totals */}
              <div className="w-full border-t border-dashed border-gray-300 pt-2 space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>{formatNaira(rawSubtotal)}</span>
                </div>
                {company.vatRate > 0 && (
                  <div className="flex justify-between">
                    <span>VAT ({company.vatRate}%):</span>
                    <span>{formatNaira(calculatedTax)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold border-t border-gray-200 pt-1.5 mt-1">
                  <span>TOTAL:</span>
                  <span>{formatNaira(grandTotal)}</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span>PAID ({paymentMethodLabel}):</span>
                  <span>{formatNaira(amountPaid)}</span>
                </div>
                {balanceOwed > 0 && (
                  <div className="flex justify-between font-bold border-t border-dashed border-gray-200 pt-1">
                    <span>BALANCE DUE:</span>
                    <span>{formatNaira(balanceOwed)}</span>
                  </div>
                )}
              </div>

              {/* Footer Notice & QR */}
              <div className="mt-6 text-center space-y-3 flex flex-col items-center w-full">
                <p className="text-[10px] text-gray-600 uppercase tracking-tight text-center max-w-[220px]">
                  {company.footer}
                </p>
                <QRCodeSVG
                  value={`INV:${displayInvoiceId}|AMT:${grandTotal}`}
                  size={65}
                  level="M"
                />
              </div>
            </div>
          )}

          {/* OPTION B: STANDARD COMMERCIAL A4 INVOICE */}
          {layoutType === "standard" && (
            <div className="p-2 sm:p-4 text-gray-900 font-sans text-xs">
              {/* 1. Letterhead & Document Title */}
              <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-b-2 border-gray-900 pb-5 mb-5">
                <div>
                  <h1 className="text-xl font-black uppercase tracking-tight text-gray-900">
                    {company.name}
                  </h1>
                  <p className="text-gray-600 text-xs mt-1">
                    {company.address}
                  </p>
                  <p className="text-gray-600 text-xs mt-0.5">
                    Tel: {company.phone}
                    {company.email && company.email !== "sales@store.pos"
                      ? ` • ${company.email}`
                      : ""}
                  </p>
                  {company.tin && company.tin !== "N/A" && (
                    <p className="text-gray-500 text-[11px] mt-0.5">
                      TIN: {company.tin}
                    </p>
                  )}
                </div>

                <div className="sm:text-right">
                  <h2 className="text-2xl font-black uppercase tracking-widest text-gray-900">
                    INVOICE
                  </h2>
                  <p className="font-mono font-bold text-sm text-gray-800 mt-1">
                    #{displayInvoiceId}
                  </p>
                  <div className="mt-2">
                    <span
                      className={`inline-block px-2.5 py-1 rounded text-[10px] font-extrabold uppercase tracking-wider border ${
                        isPaidInFull
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-rose-50 text-rose-700 border-rose-200"
                      }`}
                    >
                      {isPaidInFull ? "PAID IN FULL" : "BALANCE DUE"}
                    </span>
                  </div>
                </div>
              </div>

              {/* 2. Bill To & Invoice Metadata Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <div className="bg-slate-50 border border-gray-200 rounded-lg p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                    Bill To
                  </p>
                  <p className="text-sm font-bold text-gray-900 uppercase">
                    {localSaleData.customerName || "Walk-in Customer"}
                  </p>
                  {localSaleData.customerPhone && (
                    <p className="text-xs text-gray-600 mt-0.5">
                      Tel: {localSaleData.customerPhone}
                    </p>
                  )}
                </div>

                <div className="bg-slate-50 border border-gray-200 rounded-lg p-3 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-gray-500 font-semibold">
                      Invoice Date:
                    </span>
                    <span className="font-bold text-gray-900">
                      {formattedInvoiceDate} ({formattedInvoiceTime})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 font-semibold">
                      Payment Method:
                    </span>
                    <span className="font-bold text-gray-900">
                      {paymentMethodLabel}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 font-semibold">
                      Issued By:
                    </span>
                    <span className="font-bold text-gray-900 uppercase">
                      {localSaleData.staffName ||
                        localSaleData.cashierName ||
                        appState.user?.username ||
                        "Staff"}
                    </span>
                  </div>
                </div>
              </div>

              {/* 3. Standard Itemized Table */}
              <div className="overflow-x-auto mb-6">
                <table className="w-full border-collapse border border-gray-300">
                  <thead>
                    <tr className="bg-slate-900 text-white text-[10px] font-bold uppercase tracking-wider">
                      <th className="py-2.5 px-3 text-center w-10 border border-gray-300">
                        #
                      </th>
                      <th className="py-2.5 px-3 text-left border border-gray-300">
                        Item Description
                      </th>
                      <th className="py-2.5 px-3 text-center w-14 border border-gray-300">
                        Qty
                      </th>
                      <th className="py-2.5 px-3 text-right w-24 border border-gray-300">
                        Unit Price
                      </th>
                      <th className="py-2.5 px-3 text-right w-28 border border-gray-300">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {localSaleData.items?.map((item, idx) => {
                      const quantity = parseFloat(
                        item.quantity ?? item.qty ?? item.unitsSold ?? 1,
                      )
                      const rate = parseFloat(
                        item.priceAtSale ??
                          item.price ??
                          item.sellingPrice ??
                          0,
                      )
                      const lineSubtotal = parseFloat(
                        item.subtotal ?? rate * quantity,
                      )
                      const itemLabel =
                        item.name || item.productName || "Product Item"

                      return (
                        <tr
                          key={idx}
                          className={idx % 2 === 1 ? "bg-gray-50" : "bg-white"}
                        >
                          <td className="py-2 px-3 text-center text-gray-600 border border-gray-300">
                            {idx + 1}
                          </td>
                          <td className="py-2 px-3 font-semibold text-gray-900 uppercase border border-gray-300">
                            {itemLabel}
                          </td>
                          <td className="py-2 px-3 text-center font-bold text-gray-900 border border-gray-300">
                            {quantity}
                          </td>
                          <td className="py-2 px-3 text-right text-gray-800 border border-gray-300">
                            {formatNaira(rate)}
                          </td>
                          <td className="py-2 px-3 text-right font-bold text-gray-900 border border-gray-300">
                            {formatNaira(lineSubtotal)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* 4. Totals Summary + Verification QR */}
              <div className="flex flex-col sm:flex-row justify-between items-start gap-6 pt-2">
                <div className="flex items-center gap-3">
                  <QRCodeSVG
                    value={`INV:${displayInvoiceId}|AMT:${grandTotal}`}
                    size={72}
                    level="M"
                  />
                  <div className="text-[10px] text-gray-500 space-y-0.5">
                    <p className="font-bold text-gray-700 uppercase">
                      Digital Verification
                    </p>
                    <p>Ref: {displayInvoiceId}</p>
                    <p>Goods sold in good condition.</p>
                  </div>
                </div>

                <div className="w-full sm:w-72 border border-gray-300 rounded-lg overflow-hidden">
                  <div className="p-3 space-y-1.5 bg-white">
                    <div className="flex justify-between text-gray-600">
                      <span>Subtotal:</span>
                      <span className="font-semibold text-gray-900">
                        {formatNaira(rawSubtotal)}
                      </span>
                    </div>
                    {company.vatRate > 0 && (
                      <div className="flex justify-between text-gray-600">
                        <span>VAT ({company.vatRate}%):</span>
                        <span className="font-semibold text-gray-900">
                          {formatNaira(calculatedTax)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm font-black text-gray-900 border-t-2 border-gray-900 pt-2 mt-1">
                      <span>GRAND TOTAL:</span>
                      <span>{formatNaira(grandTotal)}</span>
                    </div>
                    <div className="flex justify-between font-semibold text-emerald-700 pt-1">
                      <span>Amount Paid:</span>
                      <span>{formatNaira(amountPaid)}</span>
                    </div>
                    {balanceOwed > 0 && (
                      <div className="flex justify-between font-bold text-rose-700 border-t border-gray-200 pt-1">
                        <span>Balance Due:</span>
                        <span>{formatNaira(balanceOwed)}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* 5. Authorization Signatures & Footer */}
              <div className="grid grid-cols-2 gap-8 mt-12 pt-4">
                <div className="border-t border-gray-400 pt-1.5 text-center">
                  <p className="text-[10px] font-bold uppercase text-gray-600">
                    Customer Signature
                  </p>
                </div>
                <div className="border-t border-gray-400 pt-1.5 text-center">
                  <p className="text-[10px] font-bold uppercase text-gray-600">
                    Authorized Signatory ({company.name})
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-3 border-t border-gray-200 text-center">
                <p className="text-[11px] text-gray-500 italic">
                  {company.footer}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
