"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import {
  ArrowLeft, Printer, CheckCircle, Pencil, Truck,
  User, MapPin, Calendar, Package, Receipt, Download, Loader2, Check, AlertTriangle, Route, UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { StatusBadge } from "@/components/ui/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Money } from "@/components/ui/money";
import { cn } from "@/lib/utils";
import { formatCurrency, formatDate } from "@/lib/utils";
import { toast } from "sonner";

interface RequestDetail {
  id: number; status: string; truck_number: string; driver_name: string; route: string;
  vat_percentage: number; created_at: string; request_date?: string;
  customer_name: string; customer_location: string;
  is_export: boolean; charges_efd: boolean; efd_profit_per_carton: number;
  user_name: string;
  items: Array<{ product_name: string; quantity: number; unit_price: number; total_price: number; carton_weight: number }>;
  signatures: Array<{ signature_type: string; user_name: string; signed_at: string }>;
}

const sigTypeLabel: Record<string, string> = {
  prepared_by:   "Prepared By",
  requested_by:  "Requested By",
  authorised_by: "Authorised By",
  approved_by:   "Approved By",
};

const ALL_SIG_TYPES = ["prepared_by", "requested_by", "authorised_by", "approved_by"];

export default function ViewRequestPage() {
  const params  = useParams();
  const router  = useRouter();
  const { data: session } = useSession();
  const [request, setRequest]     = useState<RequestDetail | null>(null);
  const [error, setError]         = useState<string | null>(null);
  const [approving, setApproving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const docRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`/api/requests/${params.id}`)
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
        return data;
      })
      .then(setRequest)
      .catch((err) => setError(err.message || "Failed to load request"));
  }, [params.id]);

  const handleApprove = async () => {
    setApproving(true);
    try {
      const res = await fetch(`/api/requests/${params.id}/sign`, { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        toast.success("Request approved successfully");
        const updated = await fetch(`/api/requests/${params.id}`).then((r) => r.json());
        setRequest(updated);
      } else {
        toast.error(data.error || "Failed to approve");
      }
    } catch {
      toast.error("Network error — please try again");
    } finally {
      setApproving(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!docRef.current || !request) return;
    setDownloading(true);
    try {
      const html2canvas = (await import("html2canvas")).default;
      const { jsPDF } = await import("jspdf");

      const el = docRef.current;
      const parent = el.parentElement;

      // Temporarily show the hidden print element so html2canvas can capture it
      const originalDisplay = parent ? parent.style.display : "";
      const originalVisibility = parent ? parent.style.visibility : "";
      if (parent) {
        parent.classList.remove("hidden", "print-only");
        parent.style.display = "block";
        parent.style.visibility = "visible";
      }
      el.style.display = "block";
      el.style.visibility = "visible";

      const canvas = await html2canvas(el, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
      });

      // Restore hidden state
      if (parent) {
        parent.style.display = originalDisplay;
        parent.style.visibility = originalVisibility;
        parent.classList.add("hidden", "print-only");
      }
      el.style.display = "";
      el.style.visibility = "";

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 10;
      const imgW = pageW - margin * 2;
      const imgH = (canvas.height * imgW) / canvas.width;

      if (imgH <= pageH - margin * 2) {
        pdf.addImage(imgData, "PNG", margin, margin, imgW, imgH);
      } else {
        const sliceH = Math.floor((canvas.width * (pageH - margin * 2)) / imgW);
        let yOffset = 0;
        let page = 0;
        while (yOffset < canvas.height) {
          if (page > 0) pdf.addPage();
          const sliceCanvas = document.createElement("canvas");
          sliceCanvas.width = canvas.width;
          sliceCanvas.height = Math.min(sliceH, canvas.height - yOffset);
          const ctx = sliceCanvas.getContext("2d")!;
          ctx.drawImage(canvas, 0, -yOffset);
          const sliceData = sliceCanvas.toDataURL("image/png");
          const sliceImgH = (sliceCanvas.height * imgW) / canvas.width;
          pdf.addImage(sliceData, "PNG", margin, margin, imgW, sliceImgH);
          yOffset += sliceH;
          page++;
        }
      }

      pdf.save(`Request-${request.id}-${request.customer_name.replace(/\s+/g, "_")}.pdf`);
      toast.success("PDF downloaded");
    } catch (e) {
      console.error(e);
      toast.error("Failed to generate PDF");
    }
    setDownloading(false);
  };

  if (error) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Button variant="ghost" onClick={() => router.back()} className="-ml-2">
          <ArrowLeft className="h-4 w-4" />Back
        </Button>
        <Card>
          <EmptyState
            icon={AlertTriangle}
            title="Couldn't load this request"
            description={error}
            action={<Button variant="outline" onClick={() => window.location.reload()}>Try again</Button>}
          />
        </Card>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="mx-auto max-w-4xl space-y-4" role="status" aria-label="Loading request">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
        <Skeleton className="h-56 w-full rounded-xl" />
        <span className="sr-only">Loading…</span>
      </div>
    );
  }

  // Financial calculations
  // For local customers: prices are VAT-inclusive.
  // For export customers: prices are VAT-exclusive.
  const grossTotal = request.items.reduce((s, i) => s + Number(i.total_price), 0);
  const isExport   = request.is_export;
  const subtotal   = isExport ? grossTotal : grossTotal / 1.18;
  const vatAmount  = isExport ? 0 : subtotal * (request.vat_percentage / 100);
  const totalCartons = request.items.reduce((s, i) => s + i.quantity, 0);
  const efdCharge    = request.charges_efd
    ? totalCartons * request.efd_profit_per_carton
    : 0;
  const grandTotal   = grossTotal + efdCharge;
  const totalWeight  = request.items.reduce((s, i) => s + i.quantity * (i.carton_weight || 0), 0);

  const role = session?.user?.role;
  const canApprove = (role === "accountant" || role === "admin") && request.status === "pending";

  const sigMap = Object.fromEntries(request.signatures.map((s) => [s.signature_type, s]));
  const displayDate = request.request_date
    ? formatDate(request.request_date)
    : formatDate(request.created_at);

  const refNo = `${new Date(request.request_date || request.created_at).getFullYear()}${String(request.id).padStart(4, "0")}`;

  return (
    <>
      {/* ── SCREEN VIEW ── */}
      <div className="mx-auto max-w-4xl space-y-4 no-print sm:space-y-5">
        {/* Title */}
        <div className="flex items-start gap-2">
          <Button variant="ghost" size="icon" className="-ml-2 shrink-0" onClick={() => router.back()} aria-label="Back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">Request #{request.id}</h1>
              <StatusBadge status={request.status} size="md" />
            </div>
            <p className="mt-0.5 truncate text-sm text-muted-foreground">
              {request.customer_name} · {displayDate}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {canApprove && (
            <Button
              onClick={handleApprove}
              disabled={approving}
              className="bg-emerald-600 text-white hover:bg-emerald-700 sm:order-last sm:ml-auto"
              size="lg"
            >
              {approving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
              {approving ? "Approving…" : "Approve request"}
            </Button>
          )}
          <div className={cn("grid gap-2", session?.user?.role === "admin" ? "grid-cols-3" : "grid-cols-2", "sm:flex")}>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />Print
            </Button>
            <Button variant="outline" onClick={handleDownloadPdf} disabled={downloading}>
              {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {downloading ? "Working…" : "PDF"}
            </Button>
            {session?.user?.role === "admin" && (
              <Button variant="outline" asChild>
                <Link href={`/requests/${request.id}/edit`}>
                  <Pencil className="h-4 w-4" />Edit
                </Link>
              </Button>
            )}
          </div>
        </div>

        {/* Total hero */}
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-end justify-between gap-4 bg-gradient-to-br from-primary/[0.07] to-gold/[0.08] p-5">
            <div>
              <p className="text-sm text-muted-foreground">Grand total {isExport ? "" : "(incl. VAT)"}</p>
              <Money value={grandTotal} className="text-3xl font-semibold tracking-tight" />
            </div>
            <dl className="flex gap-6 text-sm">
              <div>
                <dt className="text-muted-foreground">Cartons</dt>
                <dd className="tabular font-semibold">{totalCartons.toLocaleString()}</dd>
              </div>
              {totalWeight > 0 && (
                <div>
                  <dt className="text-muted-foreground">Weight</dt>
                  <dd className="tabular font-semibold">{totalWeight.toLocaleString(undefined, { maximumFractionDigits: 1 })} kg</dd>
                </div>
              )}
              <div>
                <dt className="text-muted-foreground">Products</dt>
                <dd className="tabular font-semibold">{request.items.length}</dd>
              </div>
            </dl>
          </div>
        </Card>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Customer */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <User className="h-4 w-4" />Customer
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-lg font-semibold leading-tight">{request.customer_name}</p>
              {request.customer_location && (
                <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />{request.customer_location}
                </p>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                <span className={cn(
                  "rounded-full px-2.5 py-0.5 text-xs font-medium",
                  request.is_export
                    ? "bg-sky-500/10 text-sky-700 dark:text-sky-300"
                    : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                )}>
                  {request.is_export ? "Export · no VAT" : "Local · 18% VAT"}
                </span>
                {!!request.charges_efd && (
                  <span className="rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">EFD charges</span>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Delivery */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Truck className="h-4 w-4" />Delivery
              </CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                <div className="min-w-0">
                  <dt className="flex items-center gap-1 text-muted-foreground"><Truck className="h-3.5 w-3.5" />Truck</dt>
                  <dd className="break-words font-mono font-medium">{request.truck_number}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="flex items-center gap-1 text-muted-foreground"><UserRound className="h-3.5 w-3.5" />Driver</dt>
                  <dd className="break-words font-medium">{request.driver_name}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="flex items-center gap-1 text-muted-foreground"><Route className="h-3.5 w-3.5" />Route</dt>
                  <dd className="break-words font-medium">{request.route}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="flex items-center gap-1 text-muted-foreground"><Calendar className="h-3.5 w-3.5" />Date</dt>
                  <dd className="font-medium">{displayDate}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </div>

        {/* Items */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Package className="h-4 w-4" />Products
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {/* Phone: stacked lines */}
            <ul className="divide-y border-y md:hidden">
              {request.items.map((item, i) => (
                <li key={i} className="flex items-start justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="font-medium">{item.product_name}</p>
                    <p className="tabular text-xs text-muted-foreground">
                      {item.quantity.toLocaleString()} ctn × {formatCurrency(item.unit_price)}
                    </p>
                  </div>
                  <span className="tabular shrink-0 font-semibold">{formatCurrency(Number(item.total_price))}</span>
                </li>
              ))}
            </ul>
            {/* Desktop: table */}
            <table className="hidden w-full text-sm md:table">
              <thead>
                <tr className="border-y bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <th scope="col" className="px-5 py-2.5 text-left font-medium">#</th>
                  <th scope="col" className="px-5 py-2.5 text-left font-medium">Product</th>
                  <th scope="col" className="px-5 py-2.5 text-right font-medium">Cartons</th>
                  <th scope="col" className="px-5 py-2.5 text-right font-medium">Unit price</th>
                  <th scope="col" className="px-5 py-2.5 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {request.items.map((item, i) => (
                  <tr key={i}>
                    <td className="px-5 py-3 text-muted-foreground">{i + 1}</td>
                    <td className="px-5 py-3 font-medium">{item.product_name}</td>
                    <td className="tabular px-5 py-3 text-right">{item.quantity.toLocaleString()}</td>
                    <td className="tabular px-5 py-3 text-right">{formatCurrency(item.unit_price)}</td>
                    <td className="tabular px-5 py-3 text-right font-medium">{formatCurrency(Number(item.total_price))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="border-t p-5">
              <dl className="ml-auto max-w-sm space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Subtotal {isExport ? "" : "(excl. VAT)"}</dt>
                  <dd className="tabular">{formatCurrency(subtotal)}</dd>
                </div>
                {!request.is_export && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">VAT ({request.vat_percentage}%)</dt>
                    <dd className="tabular">{formatCurrency(vatAmount)}</dd>
                  </div>
                )}
                {!!request.charges_efd && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">
                      EFD charge <span className="text-xs">({formatCurrency(request.efd_profit_per_carton)} × {totalCartons.toLocaleString()} ctn)</span>
                    </dt>
                    <dd className="tabular">{formatCurrency(efdCharge)}</dd>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between gap-4 text-base font-semibold">
                  <dt>Grand total {isExport ? "" : "(incl. VAT)"}</dt>
                  <dd className="tabular text-primary">{formatCurrency(grandTotal)}</dd>
                </div>
              </dl>
            </div>
          </CardContent>
        </Card>

        {/* Approval chain */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Receipt className="h-4 w-4" />Approval chain
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="grid gap-3 sm:grid-cols-4">
              {ALL_SIG_TYPES.map((type) => {
                const sig = sigMap[type];
                return (
                  <li
                    key={type}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border p-3 sm:flex-col sm:items-start sm:gap-2",
                      sig ? "border-emerald-500/30 bg-emerald-500/[0.06]" : "border-dashed"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                        sig ? "bg-emerald-600 text-white" : "bg-muted text-muted-foreground"
                      )}
                      aria-hidden="true"
                    >
                      {sig ? <Check className="h-4 w-4" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">{sigTypeLabel[type]}</p>
                      {sig ? (
                        <>
                          <p className="truncate text-sm font-medium">{sig.user_name}</p>
                          <p className="text-xs text-muted-foreground">{formatDate(sig.signed_at)}</p>
                        </>
                      ) : (
                        <p className="text-sm text-muted-foreground">Not signed yet</p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </CardContent>
        </Card>
      </div>

            {/* ── PRINT / PDF DOCUMENT ── hidden on screen, shown when printing ── */}
      <div className="hidden print-only">
        <div
          ref={docRef}
          style={{
            fontFamily: "Arial, sans-serif",
            color: "#000",
            fontSize: "10pt",
            background: "#fff",
            padding: "16px 20px",
            maxWidth: "720px",
            margin: "0 auto",
            border: "1px solid #000",
          }}
        >
          {/* ── Company Header ── */}
          <div style={{ textAlign: "center", marginBottom: "6px" }}>
            <div style={{ fontSize: "15pt", fontWeight: "bold", letterSpacing: "0.5px" }}>
              EAST AFRICAN SPIRIT (T) LTD.
            </div>
            <div style={{ fontSize: "9pt", marginTop: "2px" }}>P.O.BOX 707 SHINYANGA</div>
          </div>

          <div style={{ borderBottom: "1px solid #000", marginBottom: "10px" }} />

          {/* ── Info Grid ── */}
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "9.5pt", marginBottom: "10px" }}>
            <tbody>
              <tr>
                <td style={{ width: "50%", padding: "2px 4px" }}>
                  <span style={{ fontWeight: "bold" }}>Customer: </span>{request.customer_name}
                </td>
                <td style={{ width: "50%", padding: "2px 4px", textAlign: "right" }}>
                  <span style={{ fontWeight: "bold" }}>Date: </span>{displayDate}
                </td>
              </tr>
              <tr>
                <td style={{ padding: "2px 4px" }}>
                  <span style={{ fontWeight: "bold" }}>Truck No: </span>{request.truck_number || "—"}
                </td>
                <td style={{ padding: "2px 4px", textAlign: "right" }}>
                  <span style={{ fontWeight: "bold" }}>Route: </span>{request.route || "—"}
                </td>
              </tr>
              <tr>
                <td style={{ padding: "2px 4px" }}>
                  <span style={{ fontWeight: "bold" }}>Driver: </span>{request.driver_name || "—"}
                </td>
                <td style={{ padding: "2px 4px", textAlign: "right" }}>
                  <span style={{ fontWeight: "bold" }}>Ref: </span>#{request.id}
                </td>
              </tr>
            </tbody>
          </table>

          {/* ── Document Title ── */}
          <div style={{ textAlign: "center", fontWeight: "bold", fontSize: "11pt", textDecoration: "underline", marginBottom: "10px", textTransform: "uppercase" }}>
            Request Note for Cartons
          </div>

          {/* ── Products Table (with embedded totals) ── */}
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "9.5pt", marginBottom: "10px" }}>
            <thead>
              <tr style={{ backgroundColor: "#f0f0f0" }}>
                <th style={{ border: "1px solid #000", padding: "4px 5px", textAlign: "center", width: "30px" }}>S/N</th>
                <th style={{ border: "1px solid #000", padding: "4px 5px", textAlign: "left" }}>Product Name</th>
                <th style={{ border: "1px solid #000", padding: "4px 5px", textAlign: "center", width: "50px" }}>Qty</th>
                <th style={{ border: "1px solid #000", padding: "4px 5px", textAlign: "right", width: "100px" }}>Price@</th>
                <th style={{ border: "1px solid #000", padding: "4px 5px", textAlign: "right", width: "110px" }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {request.items.map((item, i) => (
                <tr key={i}>
                  <td style={{ border: "1px solid #ccc", padding: "4px 5px", textAlign: "center" }}>{i + 1}</td>
                  <td style={{ border: "1px solid #ccc", padding: "4px 5px" }}>{item.product_name}</td>
                  <td style={{ border: "1px solid #ccc", padding: "4px 5px", textAlign: "center" }}>{item.quantity.toLocaleString()}</td>
                  <td style={{ border: "1px solid #ccc", padding: "4px 5px", textAlign: "right" }}>{Number(item.unit_price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  <td style={{ border: "1px solid #ccc", padding: "4px 5px", textAlign: "right" }}>{Number(item.total_price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                </tr>
              ))}
              {/* Empty rows */}
              {Array.from({ length: Math.max(1, 6 - request.items.length) }).map((_, i) => (
                <tr key={`empty-${i}`}>
                  <td style={{ border: "1px solid #ccc", padding: "4px 5px" }}>&nbsp;</td>
                  <td style={{ border: "1px solid #ccc", padding: "4px 5px" }}>&nbsp;</td>
                  <td style={{ border: "1px solid #ccc", padding: "4px 5px" }}>&nbsp;</td>
                  <td style={{ border: "1px solid #ccc", padding: "4px 5px" }}>&nbsp;</td>
                  <td style={{ border: "1px solid #ccc", padding: "4px 5px" }}>&nbsp;</td>
                </tr>
              ))}
              {/* Totals */}
              <tr>
                <td colSpan={2} style={{ border: "1px solid #ccc", padding: "4px 5px" }}>&nbsp;</td>
                <td colSpan={2} style={{ border: "1px solid #ccc", padding: "4px 5px", textAlign: "right", fontWeight: "bold", backgroundColor: "#f9f9f9" }}>
                  SUBTOTAL
                </td>
                <td style={{ border: "1px solid #ccc", padding: "4px 5px", textAlign: "right", fontWeight: "bold", backgroundColor: "#f9f9f9" }}>
                  {Math.round(subtotal).toLocaleString()}
                </td>
              </tr>
              {!request.is_export && (
                <tr>
                  <td colSpan={2} style={{ border: "1px solid #ccc", padding: "4px 5px" }}>&nbsp;</td>
                  <td colSpan={2} style={{ border: "1px solid #ccc", padding: "4px 5px", textAlign: "right", fontWeight: "bold", backgroundColor: "#f9f9f9" }}>
                    VAT ({request.vat_percentage}%)
                  </td>
                  <td style={{ border: "1px solid #ccc", padding: "4px 5px", textAlign: "right", fontWeight: "bold", backgroundColor: "#f9f9f9" }}>
                    {Math.round(vatAmount).toLocaleString()}
                  </td>
                </tr>
              )}
              {!!request.charges_efd && (
                <tr>
                  <td colSpan={2} style={{ border: "1px solid #ccc", padding: "4px 5px" }}>&nbsp;</td>
                  <td colSpan={2} style={{ border: "1px solid #ccc", padding: "4px 5px", textAlign: "right", fontWeight: "bold", backgroundColor: "#fffbea", fontSize: "8.5pt" }}>
                    EFD CHARGE<br/>({Math.round(request.efd_profit_per_carton).toLocaleString()}/ctn × {totalCartons.toLocaleString()} ctns)
                  </td>
                  <td style={{ border: "1px solid #ccc", padding: "4px 5px", textAlign: "right", fontWeight: "bold", backgroundColor: "#fffbea" }}>
                    {Math.round(efdCharge).toLocaleString()}
                  </td>
                </tr>
              )}
              <tr style={{ backgroundColor: "#f0f0f0" }}>
                <td colSpan={2} style={{ border: "1px solid #000", padding: "5px 5px" }}>&nbsp;</td>
                <td colSpan={2} style={{ border: "1px solid #000", padding: "5px 5px", textAlign: "right", fontWeight: "bold", fontSize: "10pt" }}>
                  GRAND TOTAL {request.is_export ? "" : "(Incl. EFD)"}
                </td>
                <td style={{ border: "1px solid #000", padding: "5px 5px", textAlign: "right", fontWeight: "bold", fontSize: "10pt" }}>
                  {Math.round(grandTotal).toLocaleString()}
                </td>
              </tr>
            </tbody>
          </table>

          {/* ── Weight Table ── */}
          {totalWeight > 0 && (
            <>
              <div style={{ textAlign: "center", fontSize: "9pt", fontWeight: "bold", marginBottom: "4px", textTransform: "uppercase", border: "1px solid #000", padding: "3px" }}>
                Cartons&apos; Total Weight (KGS)
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "9pt", marginBottom: "14px" }}>
                <thead>
                  <tr style={{ backgroundColor: "#f0f0f0" }}>
                    <th style={{ border: "1px solid #ccc", padding: "3px 6px", textAlign: "left" }}>Product</th>
                    <th style={{ border: "1px solid #ccc", padding: "3px 6px", textAlign: "center", width: "50px" }}>Qty</th>
                    <th style={{ border: "1px solid #ccc", padding: "3px 6px", textAlign: "center", width: "80px" }}>Wt/Ctn (kg)</th>
                    <th style={{ border: "1px solid #ccc", padding: "3px 6px", textAlign: "right", width: "90px" }}>Total (kg)</th>
                  </tr>
                </thead>
                <tbody>
                  {request.items.filter((i) => i.carton_weight > 0).map((item, i) => (
                    <tr key={i}>
                      <td style={{ border: "1px solid #ccc", padding: "3px 6px" }}>{item.product_name}</td>
                      <td style={{ border: "1px solid #ccc", padding: "3px 6px", textAlign: "center" }}>{item.quantity}</td>
                      <td style={{ border: "1px solid #ccc", padding: "3px 6px", textAlign: "center" }}>{item.carton_weight}</td>
                      <td style={{ border: "1px solid #ccc", padding: "3px 6px", textAlign: "right" }}>
                        {(item.quantity * item.carton_weight).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                  <tr style={{ backgroundColor: "#f0f0f0" }}>
                    <td colSpan={3} style={{ border: "1px solid #ccc", padding: "3px 6px", textAlign: "right", fontWeight: "bold" }}>
                      TOTAL WEIGHT:
                    </td>
                    <td style={{ border: "1px solid #ccc", padding: "3px 6px", textAlign: "right", fontWeight: "bold" }}>
                      {totalWeight.toFixed(2)} kg
                    </td>
                  </tr>
                </tbody>
              </table>
            </>
          )}

          {/* ── Signatures ── */}
          <div style={{ marginTop: "16px" }}>
            {ALL_SIG_TYPES.map((type) => {
              const sig = sigMap[type];
              return (
                <div key={type} style={{ marginBottom: "10px", display: "flex", alignItems: "baseline" }}>
                  <span style={{ fontSize: "9pt", fontWeight: "bold", width: "100px", flexShrink: 0 }}>
                    {sigTypeLabel[type]}:
                  </span>
                  <span style={{ flex: 1, borderBottom: "1px dotted #000", marginLeft: "4px", marginRight: "4px", minHeight: "14px" }} />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
