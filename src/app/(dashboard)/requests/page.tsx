"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import type { DateRange } from "react-day-picker";
import {
  Search, FilePlus, Pencil, Trash2, ChevronLeft, ChevronRight, FileText, CheckCircle,
  CalendarIcon, X, MoreVertical, Loader2, Truck, MapPin, ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { ListSkeleton, Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn, formatDate } from "@/lib/utils";
import { toast } from "sonner";

interface RequestRow {
  id: number; status: string; truck_number: string; driver_name: string;
  route: string; created_at: string; customer_name: string; customer_location: string;
  user_name: string;
}

const STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "dispatched", label: "Dispatched" },
  { value: "rejected", label: "Rejected" },
];

function fmtDate(d: Date) {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function toISO(d: Date) {
  return d.toISOString().slice(0, 10);
}

export default function RequestsPage() {
  const { data: session } = useSession();
  const [requests, setRequests]         = useState<RequestRow[]>([]);
  const [total, setTotal]               = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [page, setPage]                 = useState(1);
  const [totalPages, setTotalPages]     = useState(1);
  const [search, setSearch]             = useState("");
  const [searchInput, setSearchInput]   = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateRange, setDateRange]       = useState<DateRange | undefined>();
  const [calOpen, setCalOpen]           = useState(false);
  const [loading, setLoading]           = useState(true);
  const [deleteId, setDeleteId]         = useState<number | null>(null);
  const [approvingId, setApprovingId]   = useState<number | null>(null);

  const role       = session?.user?.role;
  const canApprove = role === "admin" || role === "accountant";

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page), limit: "10", search,
        ...(statusFilter !== "all" && { status: statusFilter }),
        ...(dateRange?.from && { from: toISO(dateRange.from) }),
        ...(dateRange?.to   && { to:   toISO(dateRange.to)   }),
      });
      const [res, pendingRes] = await Promise.all([
        fetch(`/api/requests?${params}`),
        fetch("/api/requests?limit=1&status=pending"),
      ]);
      const data        = await res.json();
      const pendingData = await pendingRes.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to load requests");
        setRequests([]); setTotal(0); setTotalPages(1);
        return;
      }
      setRequests(data.data || []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
      setPendingCount(pendingData.total || 0);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, dateRange]);

  useEffect(() => { fetchRequests(); }, [fetchRequests]);

  // Deep link from the dashboard, e.g. /requests?status=pending
  useEffect(() => {
    const st = new URLSearchParams(window.location.search).get("status");
    if (st && STATUS_FILTERS.some((f) => f.value === st)) setStatusFilter(st);
  }, []);

  // Wait for a pause in typing before searching
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch((prev) => {
        if (prev !== searchInput) setPage(1);
        return searchInput;
      });
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const clearDateRange = () => { setDateRange(undefined); setPage(1); };

  const handleApprove = async (id: number) => {
    setApprovingId(id);
    try {
      const res  = await fetch(`/api/requests/${id}/sign`, { method: "POST" });
      const data = await res.json();
      if (res.ok) { toast.success(`Request #${id} approved`); fetchRequests(); }
      else toast.error(data.error || "Failed to approve");
    } catch {
      toast.error("Network error — please try again");
    } finally {
      setApprovingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const res = await fetch(`/api/requests/${deleteId}`, { method: "DELETE" });
    if (res.ok) { toast.success("Request deleted"); fetchRequests(); }
    else toast.error("Failed to delete request");
    setDeleteId(null);
  };

  const dateLabel = dateRange?.from
    ? dateRange.to
      ? `${fmtDate(dateRange.from)} – ${fmtDate(dateRange.to)}`
      : fmtDate(dateRange.from)
    : null;

  const filtersActive = search || statusFilter !== "all" || dateLabel;

  const RowMenu = ({ r }: { r: RequestRow }) =>
    role === "admin" ? (
      // modal={false} so the delete dialog can take focus cleanly after the menu closes
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={`More actions for request #${r.id}`} className="relative z-10 shrink-0">
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem asChild className="min-h-[44px] sm:min-h-0">
            <Link href={`/requests/${r.id}/edit`}><Pencil className="mr-2 h-4 w-4" />Edit</Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="min-h-[44px] text-destructive focus:text-destructive sm:min-h-0"
            onSelect={() => setDeleteId(r.id)}
          >
            <Trash2 className="mr-2 h-4 w-4" />Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ) : null;

  const ApproveButton = ({ r, className }: { r: RequestRow; className?: string }) =>
    canApprove && r.status === "pending" ? (
      <Button
        size="sm"
        className={cn("relative z-10 bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500", className)}
        onClick={() => handleApprove(r.id)}
        disabled={approvingId === r.id}
      >
        {approvingId === r.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
        {approvingId === r.id ? "Approving…" : "Approve"}
      </Button>
    ) : null;

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PageHeader
        title="Requests"
        description={loading && !total ? "Loading…" : `${total.toLocaleString()} ${filtersActive ? "matching" : "total"} request${total === 1 ? "" : "s"}`}
        actions={
          <Button asChild className="hidden sm:inline-flex">
            <Link href="/requests/new">
              <FilePlus className="h-4 w-4" />
              New request
            </Link>
          </Button>
        }
      />

      {/* Pending banner */}
      {canApprove && pendingCount > 0 && statusFilter !== "pending" && (
        <button
          onClick={() => { setStatusFilter("pending"); setPage(1); }}
          className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-left transition-colors hover:bg-amber-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-500 text-white">
              <CheckCircle className="h-4 w-4" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-amber-900 dark:text-amber-200">
                {pendingCount} request{pendingCount !== 1 ? "s" : ""} awaiting approval
              </span>
              <span className="block text-xs text-amber-800/80 dark:text-amber-200/70">Tap to show only pending</span>
            </span>
          </span>
          <ArrowRight className="h-4 w-4 text-amber-800 dark:text-amber-200" />
        </button>
      )}

      {/* Filters */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              type="search"
              aria-label="Search requests"
              placeholder="Search customer, route or truck…"
              className="pl-9"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <Popover open={calOpen} onOpenChange={setCalOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn("justify-start text-left font-normal sm:w-auto", !dateLabel && "text-muted-foreground")}
              >
                <CalendarIcon className="h-4 w-4 shrink-0" />
                {dateLabel ?? "Any date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                mode="range"
                selected={dateRange}
                onSelect={(range) => {
                  setDateRange(range);
                  setPage(1);
                  if (range?.from && range?.to) setCalOpen(false);
                }}
                numberOfMonths={1}
                disabled={{ after: new Date() }}
                initialFocus
              />
              <div className="flex items-center justify-between gap-2 border-t p-3">
                <p className="text-xs text-muted-foreground">
                  {dateRange?.from && !dateRange?.to ? "Select end date" : "Select a date range"}
                </p>
                <Button variant="ghost" size="sm" onClick={() => { clearDateRange(); setCalOpen(false); }}>
                  Clear
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        </div>

        <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 scrollbar-none sm:mx-0 sm:px-0" role="radiogroup" aria-label="Filter by status">
          {STATUS_FILTERS.map((f) => {
            const active = statusFilter === f.value;
            return (
              <button
                key={f.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => { setStatusFilter(f.value); setPage(1); }}
                className={cn(
                  "inline-flex h-10 shrink-0 items-center rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9",
                  active ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground"
                )}
              >
                {f.label}
                {f.value === "pending" && pendingCount > 0 && (
                  <span className={cn("ml-1.5 rounded-full px-1.5 text-xs tabular", active ? "bg-primary-foreground/20" : "bg-amber-500/15 text-amber-700 dark:text-amber-300")}>
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
          {dateLabel && (
            <button
              type="button"
              onClick={clearDateRange}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-primary/30 bg-primary/5 px-3 text-sm text-primary sm:h-9"
              aria-label={`Clear date filter ${dateLabel}`}
            >
              <CalendarIcon className="h-3.5 w-3.5" />
              {dateLabel}
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <>
          <ListSkeleton rows={6} className="md:hidden" />
          <Card className="hidden space-y-3 p-4 md:block">
            {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-11 w-full" />)}
          </Card>
        </>
      ) : requests.length === 0 ? (
        <Card>
          <EmptyState
            icon={FileText}
            title={filtersActive ? "No requests match" : "No requests yet"}
            description={filtersActive ? "Try a different search, status or date." : "Create the first sales request to get started."}
            action={
              filtersActive ? (
                <Button variant="outline" onClick={() => { setSearchInput(""); setSearch(""); setStatusFilter("all"); clearDateRange(); }}>
                  Clear filters
                </Button>
              ) : (
                <Button asChild><Link href="/requests/new"><FilePlus className="h-4 w-4" />New request</Link></Button>
              )
            }
          />
        </Card>
      ) : (
        <>
          {/* Desktop table */}
          <Card className="hidden overflow-hidden md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th scope="col" className="px-4 py-3 font-medium">Request</th>
                  <th scope="col" className="px-4 py-3 font-medium">Customer</th>
                  <th scope="col" className="px-4 py-3 font-medium">Route</th>
                  <th scope="col" className="px-4 py-3 font-medium">Truck</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 font-medium">Date</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {requests.map((r) => (
                  <tr key={r.id} className="group relative transition-colors hover:bg-muted/40">
                    <td className="px-4 py-3">
                      <Link
                        href={`/requests/${r.id}`}
                        className="tabular font-semibold text-primary after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring"
                      >
                        #{r.id}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{r.customer_name}</p>
                      {r.customer_location && <p className="text-xs text-muted-foreground">{r.customer_location}</p>}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{r.route}</td>
                    <td className="px-4 py-3 font-mono text-xs">{r.truck_number}</td>
                    <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                    <td className="tabular px-4 py-3 text-xs text-muted-foreground">{formatDate(r.created_at)}</td>
                    <td className="px-4 py-2">
                      <div className="flex items-center justify-end gap-1">
                        <ApproveButton r={r} />
                        <RowMenu r={r} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          {/* Phone cards */}
          <ul className="space-y-3 md:hidden">
            {requests.map((r) => (
              <li key={r.id} className="relative rounded-xl border bg-card p-4 shadow-sm transition-colors active:bg-muted/40">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="tabular text-xs font-semibold text-primary">#{r.id}</span>
                      <StatusBadge status={r.status} />
                    </div>
                    <Link
                      href={`/requests/${r.id}`}
                      className="mt-1 block truncate text-[15px] font-semibold after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
                    >
                      {r.customer_name}
                    </Link>
                    <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      {r.route && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{r.route}</span>}
                      {r.truck_number && <span className="inline-flex items-center gap-1"><Truck className="h-3 w-3" />{r.truck_number}</span>}
                      <span className="tabular">{formatDate(r.created_at)}</span>
                    </div>
                  </div>
                  <RowMenu r={r} />
                </div>
                {canApprove && r.status === "pending" && (
                  <div className="mt-3 border-t pt-3">
                    <ApproveButton r={r} className="h-11 w-full" />
                  </div>
                )}
              </li>
            ))}
          </ul>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
              <p className="tabular text-sm text-muted-foreground">Page {page} of {totalPages}</p>
              <div className="flex gap-2">
                <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page">
                  <ChevronLeft className="h-4 w-4" /><span className="hidden sm:inline">Previous</span>
                </Button>
                <Button variant="outline" disabled={page >= totalPages} onClick={() => setPage(page + 1)} aria-label="Next page">
                  <span className="hidden sm:inline">Next</span><ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </nav>
          )}
        </>
      )}

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Request #{deleteId}?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. All items and signatures will also be deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
